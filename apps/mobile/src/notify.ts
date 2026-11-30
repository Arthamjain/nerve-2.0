// One sender every notification passes through (T-049, COPY 5). N-01 Readiness ready and N-02 Bedtime
// are on by default. Each kind is sent once per date (NR-05); nothing is sent for a past day (NR-07);
// quiet mode sends nothing (NR-04).
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { guidance, minuteOfDay, type DaySummary } from '@nerve/engine';
import type { Db } from '@nerve/store';
import { t } from './i18n';
import * as F from './format';
import { useUi } from './state/ui';

let channelReady = false;
async function channel(): Promise<void> {
  if (channelReady || Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('daily', { name: t('settings.notifications'), importance: Notifications.AndroidImportance.DEFAULT });
  channelReady = true;
}

async function sentToday(db: Db, kind: string, date: string): Promise<boolean> {
  return (await db.all('SELECT 1 FROM notification_log WHERE kind = ? AND date = ?', [kind, date])).length > 0;
}
const log = (db: Db, kind: string, date: string) => db.run('INSERT INTO notification_log (kind, date, sent_utc) VALUES (?,?,?) ON CONFLICT DO NOTHING', [kind, date, Date.now()]);

export async function afterSync(db: Db, s: DaySummary | null, nowOff: number): Promise<void> {
  if (Platform.OS === 'web' || !s || !s.isToday || useUi.getState().quiet) return;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    await channel();
    const now = Date.now();
    // N-01: the first sync that produces a Readiness, within 4 hours of waking
    if (s.readiness.value !== null && s.sleep && now - s.sleep.end < 4 * 3_600_000 && !(await sentToday(db, 'ready', s.date))) {
      const g = guidance(s, { quiet: false, bigDay: false, travel: false, lowYesterday: false, bedtime: F.clockMin(s.tonight.bedMin) });
      await Notifications.scheduleNotificationAsync({
        content: { title: `${t('today.readiness')} ${s.readiness.value}, ${t(`band.${s.readiness.band}`)}.`, body: t(g.key, g.values as Record<string, string | number>) },
        trigger: Platform.OS === 'android' ? { channelId: 'daily' } as never : null,
      });
      await log(db, 'ready', s.date);
    }
    // N-02: 30 minutes before tonight's planned bedtime; rescheduled on every sync as the plan moves
    const ids = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of ids) if (n.content.data?.kind === 'bed') await Notifications.cancelScheduledNotificationAsync(n.identifier);
    const remindAt = s.tonight.bedMin - 30 - minuteOfDay(now, nowOff);
    if (remindAt > 1) {
      await Notifications.scheduleNotificationAsync({
        content: { title: t('one.sleep', { bedtime: F.clockMin(s.tonight.bedMin) }), body: t('tonight.need', { x: F.duration(s.tonight.need) }), data: { kind: 'bed' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.round(remindAt * 60), channelId: 'daily' } as never,
      });
    }
  } catch (e) {
    console.warn('notification failed', e);
  }
}
