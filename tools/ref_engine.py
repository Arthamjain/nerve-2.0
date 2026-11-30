"""Reference arithmetic for the Ojas engine.

Run:  python3 tools/ref_engine.py > packages/engine/test/vectors.json
The TypeScript engine must reproduce every `expect` in that file.
Tolerance: 1e-6 for raw values, exact for rounded and banded values.
Rounding rule everywhere: half away from zero (round_half_up below), never banker's rounding.
"""
import json, math
from statistics import NormalDist

PHI = NormalDist().cdf
E = {  # constants register, mirrored in PARAMS_ENGINE section 1
    "READY_W": [0.50, 0.20, 0.15, 0.10, 0.05], "READY_SHIFT": 0.2, "READY_GAIN": 0.9,
    "LOAD_MAX": 21, "LOAD_K": 110, "R_FLOOR": 0.30,
    "TRIMP": {"male": [0.64, 1.92], "female": [0.86, 1.67], "none": [0.75, 1.795]},
    "STRENGTH_K": 0.17, "GOMPERTZ": math.log(2) / 8,
}

def clamp(x, lo, hi): return max(lo, min(hi, x))
def rhu(x, step=1):
    # 1e-9 absorbs binary float error, so 314.99999999999994 / 10 still rounds to 32
    q = x / step
    return int(math.floor(abs(q) + 0.5 + 1e-9) * (1 if q >= 0 else -1)) * step
def median(v):
    s = sorted(v); n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2
def spread(v):
    m = median(v); return 1.4826 * median([abs(x - m) for x in v])
def percentile(v, p):  # linear interpolation between closest ranks (type 7)
    s = sorted(v); k = (len(s) - 1) * p; f = math.floor(k); c = min(f + 1, len(s) - 1)
    return s[f] + (s[c] - s[f]) * (k - f)

def hrmax(user, observed, age):
    f = 208 - 0.7 * age
    if user: return user
    return observed if observed and observed > f else f
def reserve(hr, rest, mx): return clamp((hr - rest) / (mx - rest), 0, 1) if mx > rest else 0.0
def zone(r):
    if r < 0.50: return 0
    return 1 if r < 0.60 else 2 if r < 0.70 else 3 if r < 0.80 else 4 if r < 0.90 else 5
def intensity(r):
    return "none" if r < 0.30 else "light" if r < 0.40 else "moderate" if r < 0.60 else "vigorous" if r < 0.90 else "near_max"
def trimp_min(r, sex):
    if r < E["R_FLOOR"]: return 0.0
    a, b = E["TRIMP"][sex]; return r * a * math.exp(b * r)
def load(trimp): return E["LOAD_MAX"] * (1 - math.exp(-trimp / E["LOAD_K"]))
def load_shown(trimp): return rhu(load(trimp) * 10) / 10
def load_band(shown): return "light" if shown < 10 else "moderate" if shown < 14 else "high" if shown < 18 else "max"
def strength_addon(effort, minutes, hr_trimp): return max(0.0, E["STRENGTH_K"] * effort * minutes - hr_trimp)

def z(today, med, spr, floor): return clamp((today - med) / max(spr, floor), -3, 3)
def z_sleep(perf): return clamp((perf - 0.85) / 0.12, -3, 1.25)
def z_rr(zv): return -max(0.0, zv)
def z_temp(dev): return max(-3.0, -max(0.0, (abs(dev) - 0.3) / 0.3))
def readiness(terms):  # terms: list of 5, None where a term is missing
    w = [wi for wi, t in zip(E["READY_W"], terms) if t is not None]
    Z = sum(wi * t for wi, t in zip(E["READY_W"], terms) if t is not None) / sum(w)
    raw = 100 * PHI(E["READY_SHIFT"] + E["READY_GAIN"] * Z)
    shown = int(clamp(rhu(raw), 1, 99))
    return Z, raw, shown, ("high" if shown >= 67 else "steady" if shown >= 34 else "low")
def confidence(nights): return "calibrating" if nights < 7 else "provisional" if nights < 14 else "trusted"

def load_target(history, band, balance):
    base = median(history[-28:]) if len(history) >= 10 else 10
    lo, hi = {"high": (1, 4), "steady": (-2, 1), "low": (-6, -2)}[band]
    lo, hi = base + lo, base + hi
    if balance is not None and balance > 1.5: lo, hi = lo - 2, hi - 2
    lo, hi = rhu(clamp(lo, 3, 19)), rhu(clamp(hi, 3, 19))
    if hi - lo < 2:  # the bracket is never narrower than 2
        if lo <= 3: hi = lo + 2
        else: lo = hi - 2
    return lo, hi
def ewma(series, lam):
    v = series[0]
    for x in series[1:]: v = lam * x + (1 - lam) * v
    return v
def balance(trimps):
    if len(trimps) < 28: return None
    chronic = ewma(trimps, 0.069)
    return None if chronic <= 0 else ewma(trimps, 0.25) / chronic
def balance_class(b): return "well_below" if b < 0.6 else "below" if b < 0.8 else "steady" if b <= 1.3 else "above" if b <= 1.5 else "well_above"

def load_add(shown): return 0 if shown < 10 else 10 if shown < 14 else 20 if shown < 18 else 30
def sleep_need(base, nights, needs, load_shown_today, naps):
    debt = sum(max(0, n - a) for n, a in zip(needs, nights))
    need = base + min(0.25 * debt, 90) + load_add(load_shown_today) - min(naps, 60)
    return debt, rhu(clamp(need, base - 60, base + 120))
def sleep_score(asleep, need, onset_off, eff):
    perf = min(1.0, asleep / need)
    d = 50 * clamp((perf - 0.5) / 0.5, 0, 1)
    c = 30 * clamp(1 - (onset_off - 30) / 120, 0, 1)
    k = 20 * clamp((eff - 0.75) / 0.15, 0, 1)
    s = rhu(d + c + k)
    return d, c, k, s, ("poor" if s < 50 else "fair" if s < 70 else "good" if s < 85 else "great")
def stress(p): return 3 * clamp((p - 0.5) / 0.45, 0, 1)
def stress_level(s): return "low" if s < 1 else "medium" if s < 2 else "high"
def vitality(age, hazard_ratios):
    return age + clamp(0.5 * sum(math.log(h) / E["GOMPERTZ"] for h in hazard_ratios), -12, 12)
def walk_vo2(kg, age, male, minutes, hr):
    lpm = 6.9652 + 0.0091 * kg * 2.2046226 - 0.0257 * age + 0.5955 * male - 0.2240 * minutes - 0.0115 * hr
    return lpm, lpm * 1000 / kg
def event_plan(start, weeks=8):
    # integer arithmetic on the rounded value of the last build week
    out, build = [], start
    for w in range(1, weeks + 1):
        if w == weeks: out.append(rhu(build * 50 / 100))
        elif w == weeks - 1: out.append(rhu(build * 70 / 100))
        elif w % 4 == 0: out.append(rhu(build * 80 / 100))
        else: build = rhu(build * 108 / 100); out.append(build)
    return out
def dip(awake_mean, sleeping_hr): return 100 * (awake_mean - sleeping_hr) / awake_mean
def mid_sleep_gap_h(work_mid_min, free_mid_min): return abs(free_mid_min - work_mid_min) / 60
def sri(days):  # days: list of strings of 0/1, one char per epoch, equal length
    same = total = 0
    for a, b in zip(days, days[1:]):
        for x, y in zip(a, b): same += x == y; total += 1
    return -100 + 200 * same / total
def mulberry32(seed):
    a = seed & 0xFFFFFFFF
    def nxt():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = a
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return nxt
def mean(v): return sum(v) / len(v)
def permutation_p(a, b, seed, stat, shuffles=10000):
    # two-sided. Pool = a then b. Fisher-Yates with mulberry32, the pool is not reset between shuffles
    obs = abs(stat(a) - stat(b)); pool = list(a) + list(b); n = len(a); rnd = mulberry32(seed); hits = 0
    for _ in range(shuffles):
        for i in range(len(pool) - 1, 0, -1):
            j = int(rnd() * (i + 1)); pool[i], pool[j] = pool[j], pool[i]
        if abs(stat(pool[:n]) - stat(pool[n:])) >= obs - 1e-12: hits += 1
    return (hits + 1) / (shuffles + 1)
def experiment(before, during, kept_days, baseline_spread, seed):
    if len(before) < 10 or len(during) < 10: return {"verdict": "not_enough_days"}
    diff = median(during) - median(before); p = permutation_p(before, during, seed, median)
    clear = abs(diff) >= baseline_spread and p < 0.10 and kept_days * 10 >= len(during) * 7
    return {"median_before": median(before), "median_during": median(during), "difference": diff, "p": p, "verdict": "clear_change" if clear else "no_clear_change"}
def insight(yes, no, seed):
    if len(yes) < 5 or len(no) < 5: return {"show": False, "reason": "too_few_days"}
    gap = mean(yes) - mean(no); p = permutation_p(yes, no, seed, mean)
    return {"gap": gap, "gap_shown": rhu(gap), "p": p, "show": abs(gap) >= 3 and p < 0.10}

def day_score(burn, bt, zone_m, zt, hours, ht, perf):
    return 0.25 * (min(1, burn / bt) + min(1, zone_m / zt) + min(1, hours / ht) + min(1, perf))
def burn_proposal(last9, current):
    p = percentile(last9, 0.60)
    return rhu(p), max(200, rhu(clamp(p, current * 90 / 100, current * 110 / 100), 10))
def trend(recent_mean, long_mean):
    ch = (recent_mean - long_mean) / long_mean
    return ch, ("steady" if abs(ch) <= 0.03 else "up" if ch > 0 else "down")

# ---- Version 5: parity pack (Spec Section 17). Cases carry "phase": "5B". ----
def bmr(kg, cm, age, sex):  # Mifflin-St Jeor
    return 10 * kg + 6.25 * cm - 5 * age + {"male": 5, "female": -161, "none": -78}[sex]
def energy_floor(kg, cm, age, sex): return rhu(bmr(kg, cm, age, sex), 10)
def energy_goal_default(total_kcal_days, kg, cm, age, sex):
    if len(total_kcal_days) >= 7: return max(energy_floor(kg, cm, age, sex), rhu(median(total_kcal_days[-14:]), 50))
    return rhu(bmr(kg, cm, age, sex) * 14 / 10, 50)
def macro_kcal(protein_g, carb_g, fat_g): return 4 * protein_g + 4 * carb_g + 9 * fat_g
def portion(per100, grams): return per100 * grams / 100
def nutrition_score(kcal, goal_kcal, protein, goal_protein, fibre, goal_fibre, plants, goal_plants, sat_fat, sodium, entries, floor, hide_energy=False, day_open=False):
    if entries < 2 or kcal * 2 < floor: return None
    e = 25 * clamp(1 - max(0.0, abs(kcal - goal_kcal) / goal_kcal - 0.10) / 0.30, 0, 1)
    if day_open and kcal <= goal_kcal * 110 / 100: e = 25.0  # a day still running is not marked down for what has not been eaten yet
    pr = 20 * clamp(protein / goal_protein, 0, 1)
    fi = 15 * clamp(fibre / goal_fibre, 0, 1)
    pl = 15 * clamp(plants / goal_plants, 0, 1)
    sat_limit = goal_kcal * 10 / 100 / 9
    lim = lambda v, limit: 12.5 * clamp(1 - max(0.0, v / limit - 1) / 0.5, 0, 1)
    sf, so = lim(sat_fat, sat_limit), lim(sodium, 2000)
    return {"energy": e, "protein": pr, "fibre": fi, "plants": pl, "sat_fat": sf, "sodium": so, "sat_fat_limit_g": sat_limit, "score": rhu((pr + fi + pl + sf + so) * 100 / 75) if hide_energy else rhu(e + pr + fi + pl + sf + so)}
def energy_start(readiness, perf):
    if perf is None: return None
    if readiness is None: return int(clamp(rhu(85 * min(1.0, perf)), 5, 100))
    return int(clamp(rhu(0.6 * readiness + 40 * min(1.0, perf)), 5, 100))
def energy_now(start, awake_min, trimp, stress_min_by_level, nap_min, breathe_min):
    drain = 0.035 * awake_min + 0.25 * trimp + 0.015 * sum(level * m for level, m in stress_min_by_level)
    gain = 0.12 * min(nap_min, 90) + 0.10 * breathe_min
    return clamp(start - drain + gain, 5, 100)
def plates(target, bar, available, sides=2):
    per_side = (target - bar) / sides; out = []
    if per_side < 0: return {"per_side": [], "reached": bar}
    for pl in sorted(available, reverse=True):
        while per_side - pl >= -1e-9: out.append(pl); per_side -= pl
    return {"per_side": out, "reached": bar + sides * sum(out)}
def effective_sets(sets_primary, sets_secondary): return sets_primary + 0.5 * sets_secondary
def fatigue_after(prev_fatigue, hours_since, new_effective_sets):
    return clamp(prev_fatigue * 0.5 ** (hours_since / 24) + min(1.0, new_effective_sets / 10), 0, 2)
def freshness(fatigue):
    v = rhu(100 * (1 - clamp(fatigue, 0, 1)))
    return v, ("fresh" if v >= 80 else "recovering" if v >= 40 else "worked")
def interval_total(warm_s, work_s, rest_s, repeats, cool_s): return warm_s + repeats * work_s + (repeats - 1) * rest_s + cool_s
def pacer(goal_m, goal_s, done_m, elapsed_s):
    pace = goal_s / (goal_m / 1000)
    ahead = done_m / 1000 * pace - elapsed_s
    projected = elapsed_s + (goal_m - done_m) / 1000 * (elapsed_s / (done_m / 1000)) if done_m > 0 else None
    return {"pace_s_per_km": pace, "ahead_s": rhu(ahead), "projected_s": rhu(projected) if projected is not None else None}
def route_gap(past, done_m, elapsed_s):  # past: list of [t_s, metres], increasing
    for (t0, d0), (t1, d1) in zip(past, past[1:]):
        if t0 <= elapsed_s <= t1: return rhu(done_m - (d0 + (d1 - d0) * (elapsed_s - t0) / (t1 - t0)))
    return rhu(done_m - past[-1][1])
def mmol(mgdl): return rhu(mgdl / 18.016 * 10) / 10
def zone_by_method(hr, method, rest, mx, lthr=None, edges=None):
    if method == "reserve": return zone(reserve(hr, rest, mx))
    if method == "max": return zone(hr / mx)
    if method == "threshold":
        f = hr / lthr
        return 0 if f < 0.70 else 1 if f < 0.85 else 2 if f < 0.90 else 3 if f < 0.95 else 4 if f < 1.00 else 5
    return sum(1 for e in edges if hr >= e)

V = {"engine_version": "1.1.0", "tolerance": 1e-6, "rounding": "half away from zero", "constants": E, "cases": []}
def case(fn, name, inp, expect): V["cases"].append({"fn": fn, "name": name, "in": inp, "expect": expect})

for u, o, a in [(None, None, 20), (None, 199, 20), (None, 180, 20), (188, 199, 20), (None, None, 65)]:
    case("hrmax", f"user {u} observed {o} age {a}", {"user": u, "observed": o, "age": a}, hrmax(u, o, a))
for hr, rest, mx in [(56, 56, 194), (125, 56, 194), (194, 56, 194), (40, 56, 194), (210, 56, 194), (97.4, 56, 194)]:
    r = reserve(hr, rest, mx)
    case("reserve", f"hr {hr}", {"hr": hr, "rest": rest, "max": mx}, {"r": r, "zone": zone(r), "intensity": intensity(r)})
for r in [0.2999, 0.30, 0.3999, 0.40, 0.4999, 0.50, 0.5999, 0.60, 0.70, 0.80, 0.8999, 0.90, 1.0]:
    case("classify", f"r {r}", {"r": r}, {"zone": zone(r), "intensity": intensity(r)})
for sex in ["male", "female", "none"]:
    for r in [0.29, 0.30, 0.35, 0.50, 0.70, 0.75, 0.80, 0.85, 1.0]:
        case("trimp_min", f"{sex} r {r}", {"r": r, "sex": sex}, trimp_min(r, sex))
days = {"walk 90 min at 0.35": [(90, 0.35)], "run 60 min at 0.70": [(60, 0.70)],
        "walk 90 at 0.35 plus run 45 at 0.75": [(90, 0.35), (45, 0.75)],
        "120 min at 0.80": [(120, 0.80)], "210 min at 0.85": [(210, 0.85)], "nothing": [], "all below floor": [(600, 0.29)]}
for name, blocks in days.items():
    t = sum(m * trimp_min(r, "male") for m, r in blocks)
    case("load_day", name, {"sex": "male", "blocks": blocks}, {"trimp": t, "load": load(t), "shown": load_shown(t), "band": load_band(load_shown(t))})
for t in [0, 71.0, 71.5, 120.0, 121.5, 213.5, 215.0, 5000]:
    case("load", f"trimp {t}", {"trimp": t}, {"load": load(t), "shown": load_shown(t), "band": load_band(load_shown(t))})
case("strength_addon", "effort 8 for 60 min with HR TRIMP 20", {"effort": 8, "minutes": 60, "hr_trimp": 20}, strength_addon(8, 60, 20))
case("strength_addon", "HR already higher", {"effort": 3, "minutes": 30, "hr_trimp": 40}, strength_addon(3, 30, 40))

rough = [z(math.log(38), math.log(48), 0.18, 0.10), -z(60, 56, 2.5, 2.0), z_sleep(0.78), z_rr(z(15.1, 14.8, 0.6, 0.5)), z_temp(0.0)]
good = [z(math.log(55), math.log(48), 0.18, 0.10), -z(54, 56, 2.5, 2.0), z_sleep(0.97), z_rr(0.0), z_temp(0.0)]
sets = {"baseline day": [0, 0, 0, 0, 0], "rough night": rough, "good night": good,
        "no temperature": rough[:4] + [None], "hrv and rhr only": [good[0], good[1], None, None, None],
        "floor of the scale": [-3, -3, -3, -3, -3], "top of the scale": [3, 3, 1.25, 0, 0],
        "fever night": [0, 0, 0, 0, z_temp(1.1)]}
for name, terms in sets.items():
    Z, raw, shown, band = readiness(terms)
    case("readiness", name, {"terms": terms}, {"Z": Z, "raw": raw, "shown": shown, "band": band})
for raw_target in [33.4, 33.5, 66.4, 66.5]:
    shown = int(clamp(rhu(raw_target), 1, 99))
    case("readiness_band", f"raw {raw_target}", {"raw": raw_target}, {"shown": shown, "band": "high" if shown >= 67 else "steady" if shown >= 34 else "low"})
for n in [0, 6, 7, 13, 14, 30]: case("confidence", f"{n} nights", {"nights": n}, confidence(n))
for v, m, s, f in [(40, 48, 0.0, 2.0), (70, 56, 2.5, 2.0), (56, 56, 0, 2.0)]:
    case("z", f"value {v}", {"today": v, "median": m, "spread": s, "floor": f}, z(v, m, s, f))
case("baseline", "ten nights of resting HR", {"values": [56, 57, 55, 58, 56, 54, 61, 56, 57, 55]},
     {"median": median([56, 57, 55, 58, 56, 54, 61, 56, 57, 55]), "spread": spread([56, 57, 55, 58, 56, 54, 61, 56, 57, 55])})

h28 = [11.2, 9.8, 12.5, 6.3, 14.1, 10.9, 8.7] * 4
for band, bal, hist in [("high", 1.0, h28), ("steady", 1.0, h28), ("low", 1.0, h28), ("high", 1.6, h28), ("low", None, [4.0] * 28),
                        ("high", None, [18.5] * 28), ("steady", None, [12.0] * 9)]:
    lo, hi = load_target(hist, band, bal)
    case("load_target", f"{band}, balance {bal}, {len(hist)} days of {hist[0]}", {"history": hist, "band": band, "balance": bal}, {"low": lo, "high": hi})
for name, s in {"28 equal days": [80.0] * 28, "27 days": [80.0] * 27, "last week doubled": [60.0] * 21 + [120.0] * 7,
                "week off": [90.0] * 21 + [0.0] * 7, "all rest": [0.0] * 28}.items():
    b = balance(s)
    case("balance", name, {"trimp": s}, {"ratio": b, "class": balance_class(b) if b is not None else None})

n7 = [400, 430, 465, 380, 450, 470, 420]
for name, base, nights, ld, naps in [("spec example", 465, n7, 14.6, 0), ("with a 40 min nap", 465, n7, 14.6, 40),
                                     ("deep debt hits the cap", 465, [240] * 7, 19.4, 0), ("rested with a long nap", 465, [480] * 7, 3.0, 90),
                                     ("age 65 base", 450, [450] * 7, 9.9, 0)]:
    debt, need = sleep_need(base, nights, [base] * 7, ld, naps)
    case("sleep_need", name, {"base": base, "asleep_7": nights, "need_7": [base] * 7, "load_shown": ld, "nap_min": naps}, {"debt": debt, "need": need})
for name, a, nd, off, eff in [("spec example", 420, 480, 45, 0.87), ("perfect", 480, 480, 10, 0.93), ("short and late", 250, 480, 160, 0.70),
                              ("edge 30 min off", 432, 480, 30, 0.90), ("edge 150 min off", 432, 480, 150, 0.90)]:
    d, c, k, s, lab = sleep_score(a, nd, off, eff)
    case("sleep_score", name, {"asleep": a, "need": nd, "onset_off_min": off, "efficiency": eff}, {"duration": d, "consistency": c, "continuity": k, "score": s, "label": lab})
for p in [0.2, 0.5, 0.65, 0.8, 0.95, 1.0]: case("stress", f"p {p}", {"p": p}, {"score": stress(p), "level": stress_level(stress(p))})
case("vitality", "one MET fitter", {"age": 30, "hazard_ratios": [0.87]}, vitality(30, [0.87]))
case("vitality", "RHR 10 higher and short sleep", {"age": 30, "hazard_ratios": [1.09, 1.12]}, vitality(30, [1.09, 1.12]))
case("vitality", "capped", {"age": 30, "hazard_ratios": [3.0, 3.0, 3.0]}, vitality(30, [3.0, 3.0, 3.0]))
case("vo2_fallback", "max 194, rest 56", {"hrmax": 194, "hrrest": 56}, 15.3 * 194 / 56)
for kg, age, male, mins, hr in [(70, 20, 1, 14.5, 140), (60, 30, 0, 15.5, 150)]:
    lpm, rel = walk_vo2(kg, age, male, mins, hr)
    case("walk_test", f"{kg} kg age {age}", {"kg": kg, "age": age, "male": male, "minutes": mins, "finish_hr": hr}, {"l_per_min": lpm, "ml_kg_min": rel, "shown": rhu(rel * 10) / 10})
case("week_minutes", "96 moderate and 34 vigorous", {"moderate": 96, "vigorous": 34}, 96 + 2 * 34)
case("one_rep_max", "60 kg for 8", {"kg": 60, "reps": 8}, rhu(60 * (1 + 8 / 30)))
case("event_plan", "400 week minutes, 8 weeks", {"start": 400, "weeks": 8}, event_plan(400))
case("comeback", "usual 450", {"usual": 450}, {"week1": rhu(450 * 70 / 100, 10), "week2": rhu(450 * 85 / 100, 10)})
case("day_score", "three met, sleep 0.88", {"burn": 540, "burn_target": 520, "zone": 31, "zone_target": 30, "hours": 12, "hours_target": 12, "sleep_perf": 0.88}, day_score(540, 520, 31, 30, 12, 12, 0.88))
case("day_score", "half day", {"burn": 260, "burn_target": 520, "zone": 15, "zone_target": 30, "hours": 6, "hours_target": 12, "sleep_perf": 0.5}, day_score(260, 520, 15, 30, 6, 12, 0.5))
b9 = [380, 420, 455, 390, 510, 470, 430, 495, 520]
p60, prop = burn_proposal(b9, 450)
case("burn_proposal", "spec example", {"last9": b9, "current": 450}, {"p60": p60, "proposal": prop})
p60, prop = burn_proposal([900] * 9, 450)
case("burn_proposal", "limited to 10 percent", {"last9": [900] * 9, "current": 450}, {"p60": p60, "proposal": prop})
for a, b in [(103, 100), (102.9, 100), (96, 100), (97, 100)]:
    ch, d = trend(a, b); case("trend", f"{a} against {b}", {"recent": a, "long": b}, {"change": ch, "direction": d})
for v, st in [(0.5, 1), (1.5, 1), (2.5, 1), (-0.5, 1), (315, 10), (382.5, 10), (466.56, 1)]:
    case("round", f"{v} to {st}", {"value": v, "step": st}, rhu(v, st))
case("dip", "72 awake, 55 asleep", {"awake_mean": 72, "sleeping_hr": 55}, {"percent": dip(72, 55), "shown": rhu(dip(72, 55) * 10) / 10})
case("social_jet_lag", "03:10 against 04:40", {"work_mid_min": 190, "free_mid_min": 280}, mid_sleep_gap_h(190, 280))
reg = "1" * 8 + "0" * 16
case("sri", "seven identical days, hourly epochs", {"days": [reg] * 7}, sri([reg] * 7))
case("sri", "one day shifted by two hours", {"days": [reg] * 3 + ["0" * 2 + "1" * 8 + "0" * 14] + [reg] * 3}, sri([reg] * 3 + ["0" * 2 + "1" * 8 + "0" * 14] + [reg] * 3))
g = mulberry32(42); case("mulberry32", "seed 42, first five", {"seed": 42}, [g() for _ in range(5)])
bef = [68, 72, 70, 71, 66, 74, 69, 73, 70, 67, 72, 71, 70, 75]
dur = [76, 78, 74, 77, 75, 79, 76, 73, 77, 76, 80, 75, 76, 78]
same = [70, 71, 68, 73, 69, 72, 70, 74, 67, 71, 70, 72, 69, 71]
case("experiment", "sleep score 70.5 to 76, all 14 kept", {"before": bef, "during": dur, "kept_days": 14, "baseline_spread": spread(bef), "seed": 20261115}, experiment(bef, dur, 14, spread(bef), 20261115))
case("experiment", "no clear change", {"before": bef, "during": same, "kept_days": 13, "baseline_spread": spread(bef), "seed": 20261115}, experiment(bef, same, 13, spread(bef), 20261115))
case("experiment", "kept on 9 of 14 days", {"before": bef, "during": dur, "kept_days": 9, "baseline_spread": spread(bef), "seed": 20261115}, experiment(bef, dur, 9, spread(bef), 20261115))
case("experiment", "nine valid days", {"before": bef, "during": dur[:9], "kept_days": 9, "baseline_spread": spread(bef), "seed": 20261115}, experiment(bef, dur[:9], 9, spread(bef), 20261115))
yes = [52, 48, 55, 50, 47, 53]; no = [61, 58, 64, 60, 57, 63, 59, 62]
case("insight", "alcohol days against other days", {"yes": yes, "no": no, "seed": 20261129}, insight(yes, no, 20261129))
case("insight", "four yes days", {"yes": yes[:4], "no": no, "seed": 20261129}, insight(yes[:4], no, 20261129))
case("insight", "small gap", {"yes": [60, 58, 62, 59, 61], "no": [61, 59, 60, 62, 60], "seed": 20261129}, insight([60, 58, 62, 59, 61], [61, 59, 60, 62, 60], 20261129))
def case5(fn, name, inp, expect): V["cases"].append({"fn": fn, "name": name, "phase": "5B", "in": inp, "expect": expect})
for kg, cm, age, sex in [(62, 166, 31, "female"), (78, 178, 34, "male"), (70, 170, 40, "none")]:
    case5("bmr", f"{sex} {kg} kg", {"kg": kg, "cm": cm, "age": age, "sex": sex}, {"bmr": bmr(kg, cm, age, sex), "floor": energy_floor(kg, cm, age, sex)})
tk = [2010, 2140, 1985, 2260, 2075, 2190, 2030, 2120, 2305, 1990, 2080, 2150, 2210, 2060]
case5("energy_goal_default", "14 days of total energy", {"total_kcal_days": tk, "kg": 62, "cm": 166, "age": 31, "sex": "female"}, energy_goal_default(tk, 62, 166, 31, "female"))
case5("energy_goal_default", "no history", {"total_kcal_days": [], "kg": 62, "cm": 166, "age": 31, "sex": "female"}, energy_goal_default([], 62, 166, 31, "female"))
case5("macro_kcal", "92 g protein, 240 g carbohydrate, 68 g fat", {"protein_g": 92, "carb_g": 240, "fat_g": 68}, macro_kcal(92, 240, 68))
case5("portion", "8.9 g per 100 g, 180 g eaten", {"per100": 8.9, "grams": 180}, portion(8.9, 180))
ns = [("on goal", 2080, 2100, 92, 90, 27, 25, 420, 400, 20, 1800, 5), ("under on protein and fibre", 2050, 2100, 45, 90, 10, 25, 100, 400, 18, 1900, 4),
      ("over on energy and limits", 2900, 2100, 95, 90, 26, 25, 400, 400, 35, 3000, 6), ("one entry only", 600, 2100, 20, 90, 5, 25, 0, 400, 5, 400, 1),
      ("logged under half the floor", 600, 2100, 30, 90, 8, 25, 100, 400, 6, 500, 3)]
for name, k, gk, pr, gp, fi, gf, pl, gpl, sf, so, n in ns:
    case5("nutrition_score", name, {"kcal": k, "goal_kcal": gk, "protein_g": pr, "goal_protein_g": gp, "fibre_g": fi, "goal_fibre_g": gf, "plants_g": pl, "goal_plants_g": gpl,
          "sat_fat_g": sf, "sodium_mg": so, "entries": n, "floor": 1340}, nutrition_score(k, gk, pr, gp, fi, gf, pl, gpl, sf, so, n, 1340))
case5("nutrition_score", "energy hidden, under on protein and fibre", {"kcal": 2050, "goal_kcal": 2100, "protein_g": 45, "goal_protein_g": 90, "fibre_g": 10, "goal_fibre_g": 25, "plants_g": 100, "goal_plants_g": 400,
      "sat_fat_g": 18, "sodium_mg": 1900, "entries": 4, "floor": 1340, "hide_energy": True}, nutrition_score(2050, 2100, 45, 90, 10, 25, 100, 400, 18, 1900, 4, 1340, True))
case5("nutrition_score", "day still open at 1:15 pm", {"kcal": 1185, "goal_kcal": 2100, "protein_g": 68, "goal_protein_g": 90, "fibre_g": 15, "goal_fibre_g": 25, "plants_g": 220, "goal_plants_g": 400,
      "sat_fat_g": 12, "sodium_mg": 1600, "entries": 5, "floor": 1340, "day_open": True}, nutrition_score(1185, 2100, 68, 90, 15, 25, 220, 400, 12, 1600, 5, 1340, False, True))
case5("net_energy", "2,080 eaten, 2,240 used", {"intake": 2080, "used": 2240}, 2080 - 2240)
for r, pf in [(76, 0.875), (28, 0.60), (None, 0.90), (95, 1.2), (76, None), (1, 0.05)]:
    case5("energy_start", f"readiness {r}, performance {pf}", {"readiness": r, "sleep_performance": pf}, energy_start(r, pf))
es = [("sample day at 1:15 pm", 81, 395, 54.4, [[2, 40]], 0, 0), ("long hard day", 81, 960, 213.5, [[3, 120], [2, 200]], 0, 0), ("nap and breathing", 60, 480, 20, [[1, 60]], 30, 10), ("nap capped at 90", 40, 300, 0, [], 150, 0)]
for name, st, aw, tr, sm, nap, br in es:
    v = energy_now(st, aw, tr, sm, nap, br)
    case5("energy_now", name, {"start": st, "awake_min": aw, "trimp": tr, "stress_min_by_level": sm, "nap_min": nap, "breathe_min": br}, {"value": v, "shown": rhu(v)})
std = [25, 20, 15, 10, 5, 2.5, 1.25]
for t, bar in [(100, 20), (82.5, 20), (61, 20), (20, 20), (15, 20), (142.5, 20)]:
    case5("plates", f"{t} kg on a {bar} kg bar", {"target": t, "bar": bar, "available": std, "sides": 2}, plates(t, bar, std))
case5("plates", "one-sided machine, 47.5 kg", {"target": 47.5, "bar": 0, "available": std, "sides": 1}, plates(47.5, 0, std, 1))
case5("effective_sets", "6 primary and 4 secondary", {"primary": 6, "secondary": 4}, effective_sets(6, 4))
for prev, h, new in [(0, 0, 6), (0.6, 24, 0), (0.6, 48, 0), (0.6, 24, 8), (0.9, 6, 12)]:
    f = fatigue_after(prev, h, new); fr = freshness(f)
    case5("muscle_freshness", f"fatigue {prev}, {h} h later, {new} new sets", {"prev_fatigue": prev, "hours_since": h, "new_effective_sets": new}, {"fatigue": f, "freshness": fr[0], "label": fr[1]})
case5("interval_total", "10 min warm-up, 6 by 3 min with 90 s rests, 5 min cool-down", {"warm_s": 600, "work_s": 180, "rest_s": 90, "repeats": 6, "cool_s": 300}, interval_total(600, 180, 90, 6, 300))
for done, el in [(2000, 700), (2000, 760), (0, 0), (4990, 1795)]:
    case5("pacer", f"5 km in 30 min, {done} m at {el} s", {"goal_m": 5000, "goal_s": 1800, "done_m": done, "elapsed_s": el}, pacer(5000, 1800, done, el))
past = [[0, 0], [300, 820], [600, 1650], [900, 2500], [1200, 3320]]
for done, el in [(1300, 450), (1200, 450), (3400, 1300)]:
    case5("route_gap", f"{done} m at {el} s", {"past": past, "done_m": done, "elapsed_s": el}, route_gap(past, done, el))
for mg in [99, 140, 180, 70]: case5("mmol", f"{mg} mg/dL", {"mgdl": mg}, mmol(mg))
for hr, method in [(150, "reserve"), (150, "max"), (150, "threshold"), (150, "custom"), (95, "max"), (171, "threshold")]:
    case5("zone_by_method", f"{hr} bpm by {method}", {"hr": hr, "method": method, "rest": 56, "max": 186, "lthr": 168, "edges": [112, 130, 146, 160, 172]}, zone_by_method(hr, method, 56, 186, 168, [112, 130, 146, 160, 172]))
print(json.dumps(V, indent=1))
