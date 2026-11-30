// Onboarding (SC-01, FLOWS A1 to A3): welcome, about you, connect the Air through Health Connect,
// notifications, then the history read with numbers appearing as they land. Demo from any step.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { ageOn } from '@nerve/engine';
import { setSetting, DEFAULT_PROFILE, type ProfileSettings } from '@nerve/store';
import { space as S } from '@nerve/tokens';
import { t } from '../src/i18n';
import { getDb, saveUi, todayStr } from '../src/data/app';
import { firstBackfill, hc, loadDemo } from '../src/sync';
import { Bar } from '../src/components/charts';
import { Button, Chip, Field, Gap, Screen, T } from '../src/components/ui';
import { useTheme } from '../src/theme';

type Step = 'welcome' | 'profile' | 'connect' | 'notify' | 'reading';
const ORDER: Step[] = ['welcome', 'profile', 'connect', 'notify', 'reading'];

export default function Onboarding() {
  const { c } = useTheme();
  const [step, setStep] = useState<Step>('welcome');
  const [p, setP] = useState<ProfileSettings>(DEFAULT_PROFILE);
  const [year, setYear] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number; label: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const n = ORDER.indexOf(step) + 1;

  const birth = /^\d{4}$/.test(year) ? `${year}-07-01` : null;
  const age = birth ? ageOn(birth, todayStr()) : null;
  const tooYoung = age !== null && age < 13;

  const saveProfile = async () => {
    await setSetting(await getDb(), 'profile', { ...p, birth });
  };

  const demo = async () => {
    setBusy(true);
    setStep('reading');
    try {
      await loadDemo((done, total) => setProgress({ done, total, label: 'demo' }));
      await saveUi('onboarded', true);
    } catch (e) {
      console.warn('demo failed', e);
      setMsg(t('error.action'));
      setBusy(false);
    }
  };

  const connect = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const st = await hc.status();
      if (st === 'unavailable') { setMsg(Platform.OS === 'web' ? t('onb.connect.web') : t('onb.connect.missing')); return; }
      if (st === 'needs_update') { setMsg(t('onb.connect.update')); return; }
      const g = await hc.requestAll();
      if (g.size === 0) { setMsg(t('onb.connect.denied')); return; }
      await saveUi('source', 'healthconnect');
      setStep('notify');
    } catch (e) {
      console.warn('connect failed', e);
      setMsg(t('onb.connect.denied'));
    } finally {
      setBusy(false);
    }
  };

  const read = async () => {
    setStep('reading');
    setBusy(true);
    try {
      await firstBackfill((done, total, label) => setProgress({ done, total, label }));
      await saveUi('onboarded', true);
    } catch (e) {
      console.warn('backfill failed', e);
      setMsg(t('error.action'));
      setBusy(false);
    }
  };

  const footer = (primary: { label: string; onPress: () => void; disabled?: boolean }, demoToo = true) => (
    <View style={{ gap: S[2], marginTop: S[6] }}>
      <Button kind="primary" label={primary.label} onPress={primary.onPress} disabled={primary.disabled || busy} />
      {demoToo ? <Button kind="text" label={t('onb.demo')} onPress={() => void demo()} disabled={busy} /> : null}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.ground }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen tabs={false}>
        <Gap n={6} />
        <T role="label" color="text.low">{t('onb.step', { n, total: ORDER.length })}</T>
        <Gap n={3} />
        {step === 'welcome' ? (
          <View>
            <T role="title">{t('onb.welcome.title')}</T>
            <Gap n={3} />
            <T role="body" color="text.mid">{t('onb.welcome.body')}</T>
            {footer({ label: t('onb.continue'), onPress: () => setStep('profile') })}
          </View>
        ) : null}
        {step === 'profile' ? (
          <View style={{ gap: S[4] }}>
            <T role="title">{t('onb.profile.title')}</T>
            <T role="body" color="text.mid">{t('onb.profile.why')}</T>
            <Field label={t('onb.birth.year')} keyboardType="number-pad" maxLength={4} value={year} onChangeText={setYear} />
            {tooYoung ? <T role="body" color="text.high">{t('onb.age.min')}</T> : null}
            <View style={{ gap: S[1] }}>
              <T role="label" color="text.mid">{t('settings.sex')}</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S[2] }}>
                {(['female', 'male', 'none'] as const).map((x) => <Chip key={x} label={t(`settings.sex.${x}`)} selected={p.sex === x} onPress={() => setP({ ...p, sex: x })} />)}
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: S[3] }}>
              <View style={{ flex: 1 }}><Field label={t('settings.height')} keyboardType="number-pad" maxLength={3} value={p.heightCm ? String(p.heightCm) : ''} onChangeText={(v) => setP({ ...p, heightCm: Number(v) || null })} /></View>
              <View style={{ flex: 1 }}><Field label={t('settings.weight')} keyboardType="decimal-pad" maxLength={5} value={p.weightKg ? String(p.weightKg) : ''} onChangeText={(v) => setP({ ...p, weightKg: Number(v) || null })} /></View>
            </View>
            <Field label={t('onb.reason.title')} placeholder={t('onb.reason.placeholder')} value={p.reason} maxLength={80} onChangeText={(v) => setP({ ...p, reason: v })} />
            {footer({ label: t('onb.continue'), disabled: !birth || tooYoung, onPress: () => { void saveProfile().then(() => setStep('connect')); } })}
          </View>
        ) : null}
        {step === 'connect' ? (
          <View style={{ gap: S[3] }}>
            <T role="title">{t('onb.connect.title')}</T>
            <T role="body" color="text.mid">{t('onb.connect.body')}</T>
            <T role="body">{t('onb.connect.steps')}</T>
            {msg ? <T role="body" color="text.high">{msg}</T> : null}
            {footer({ label: t('onb.connect.button'), onPress: () => void connect() })}
          </View>
        ) : null}
        {step === 'notify' ? (
          <View style={{ gap: S[3] }}>
            <T role="title">{t('onb.notify.title')}</T>
            <T role="body" color="text.mid">{t('onb.notify.body')}</T>
            {footer({ label: t('onb.notify.allow'), onPress: () => { void Notifications.requestPermissionsAsync().catch(() => null).finally(() => void read()); } }, false)}
            <Button kind="text" label={t('onb.skip')} onPress={() => void read()} />
          </View>
        ) : null}
        {step === 'reading' ? (
          <View style={{ gap: S[3] }}>
            <T role="title">{t('onb.backfill.title')}</T>
            <T role="body" color="text.mid">
              {progress?.label === 'demo' || progress?.label === 'score' ? t('onb.demo.loading', { done: progress.done, total: progress.total })
                : progress && /^\d{4}-/.test(progress.label) ? t('onb.backfill.scoring', { date: progress.label })
                  : t('onb.backfill', { done: progress?.done ?? 0, total: progress?.total ?? 26 })}
            </T>
            <Bar share={progress ? progress.done / Math.max(1, progress.total) : 0} color={c['text.high']} />
            {msg ? <T role="body">{msg}</T> : null}
          </View>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}
