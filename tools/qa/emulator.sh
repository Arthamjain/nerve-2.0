#!/usr/bin/env bash
# Runs inside the emulator job: install the release APK, open it, load the demo, visit every screen by
# deep link, cycle the app through background and process death, tap at random, and keep the crash log.
set -u
APK="$1"
OUT="${2:-qa-out}"
PKG=com.arthamjain.nerve2
mkdir -p "$OUT/screens"
S="$OUT/summary.txt"
: > "$S"
log() { echo "$*" | tee -a "$S"; }
mark() { adb shell log -t NERVEQA "phase $1" >/dev/null 2>&1; log "== $1"; }
shot() { adb exec-out screencap -p > "$OUT/screens/$1.png"; }
alive() { adb shell pidof $PKG >/dev/null 2>&1 && echo "alive" || echo "NOT RUNNING"; }
dump() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb shell cat /sdcard/ui.xml 2>/dev/null; }
# tap the centre of the first node whose text or content-desc matches
tap_text() {
  local b
  b=$(dump | tr '>' '\n' | grep -E "(text|content-desc)=\"$1" | head -1 | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | grep -oE '[0-9]+' | tr '\n' ' ')
  if [ -z "$b" ]; then log "not found: $1"; return 1; fi
  set -- $b
  adb shell input tap $(( ($1 + $3) / 2 )) $(( ($2 + $4) / 2 ))
}

adb wait-for-device
until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = "1" ]; do sleep 2; done
{ adb shell getprop ro.build.version.release; adb shell getprop ro.product.cpu.abilist; } > "$OUT/android-version.txt"
adb logcat -c
adb logcat -v threadtime > "$OUT/logcat-full.txt" 2>&1 &
LOGCAT=$!

mark install
adb install -r -g "$APK" 2>&1 | tail -1 | tee -a "$S"
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS 2>/dev/null || true

mark cold-start
for i in 1 2; do
  adb shell am force-stop $PKG
  log "cold start $i: $(adb shell am start -W -n $PKG/.MainActivity 2>&1 | grep -E 'TotalTime|Status' | tr '\n' ' ')"
done
sleep 6; shot 01-welcome
log "after start: $(alive)"

mark demo
tap_text "Try the demo" && log "tapped demo"
for i in $(seq 1 60); do
  sleep 5
  if dump | grep -q 'My metrics'; then log "Today shown after $((i * 5)) s"; break; fi
done
shot 02-today
adb shell input swipe 540 1700 540 700 400; sleep 2; shot 03-today-scrolled
log "after demo: $(alive)"

mark screens
for route in body/readiness body/sleep body/energy body/vitals body/stress body/fitness move/load move/goals move/balance move/session you/seals you/trends you/journal you/year you/settings today/edit body move you; do
  name=${route//\//-}
  t=$(adb shell am start -W -a android.intent.action.VIEW -d "nerve2://$route" $PKG 2>/dev/null | grep -E 'TotalTime' | tr -d '\r')
  sleep 3; shot "s-$name"
  adb shell input swipe 540 1600 540 700 300; sleep 1; shot "s-$name-2"
  log "$route | $t | $(alive)"
done

mark lifecycle
for i in 1 2 3; do adb shell input keyevent KEYCODE_HOME; sleep 2; adb shell am start -n $PKG/.MainActivity >/dev/null 2>&1; sleep 2; done
log "after background cycles: $(alive)"
adb shell input keyevent KEYCODE_HOME; sleep 1; adb shell am kill $PKG; sleep 2
adb shell am start -n $PKG/.MainActivity >/dev/null 2>&1; sleep 8; shot 04-after-process-death
if dump | grep -q 'Try the demo'; then log "process death: onboarding state LOST"; else log "process death: state kept, $(alive)"; fi

mark monkey
adb shell monkey -p $PKG --pct-syskeys 0 --pct-appswitch 2 --throttle 150 -s 42 -v "${MONKEY_EVENTS:-2000}" > "$OUT/monkey.txt" 2>&1
grep -E "Monkey finished|crashed|ANR|Events injected" "$OUT/monkey.txt" | head -3 | tee -a "$S"
shot 05-after-monkey
log "after monkey: $(alive)"

kill $LOGCAT 2>/dev/null; sleep 1
grep -A40 -E "FATAL EXCEPTION|Fatal signal|ANR in" "$OUT/logcat-full.txt" | head -400 > "$OUT/crash.txt" || true
grep -E "ReactNativeJS" "$OUT/logcat-full.txt" | grep -E "Error|error|Warning|warn|TypeError|ReferenceError|Unhandled" | head -200 > "$OUT/js-errors.txt" || true
log "fatal crashes: $(grep -c 'FATAL EXCEPTION\|Fatal signal' "$OUT/logcat-full.txt")"
log "js errors: $(wc -l < "$OUT/js-errors.txt" | tr -d ' ')"
