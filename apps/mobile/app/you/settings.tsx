// Settings (SC-29): profile, appearance, data and sync, export and delete. Every change saves at once.
import { useEffect, useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { router } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { ENGINE_VERSION } from '@nerve/engine';
import { getProfile, setSetting, DEFAULT_PROFILE, type ProfileSettings } from '@nerve/store';
import { space as S } from '@nerve/tokens';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { getDb, nowOffset, recomputeFrom, saveUi } from '../../src/data/app';
import { useUi } from '../../src/state/ui';
import { clearHealthData, deleteEverything, firstBackfill, hc, syncNow } from '../../src/sync';
import { Button, Card, Chip, DetailHeader, Field, Gap, Row, Screen, SectionLabel, Switch, T } from '../../src/components/ui';
import { Bar } from '../../src/components/charts';
import { useTheme } from '../../src/theme';

export default function Settings() {
  const { c } = useTheme();
  const ui = useUi();
  const [p, setP] = useState<ProfileSettings>(DEFAULT_PROFILE);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => { void getDb().then(getProfile).then(setP); }, []);

  const saveProfile = async () => {
    await setSetting(await getDb(), 'profile', p);
    setEditing(false);
    setMsg(t('settings.saved'));
    await recomputeFrom(null, { silent: true }); // EC-20: everything recomputes; seals stay
  };

  const connectReal = async () => {
    setMsg(null);
    const st = await hc.status();
    if (st !== 'ready') { setMsg(Platform.OS === 'web' ? t('onb.connect.web') : st === 'needs_update' ? t('onb.connect.update') : t('onb.connect.missing')); return; }
    const g = await hc.requestAll();
    if (g.size === 0) { setMsg(t('onb.connect.denied')); return; }
    if (ui.source === 'demo') await clearHealthData(); // EC-35
    await saveUi('source', 'healthconnect');
    setProgress(0);
    await firstBackfill((d, tot) => setProgress(d / Math.max(1, tot)));
    setProgress(null);
  };

  const exportAll = async () => {
    try {
      const db = await getDb();
      const rows = await db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'");
      const out: Record<string, unknown[]> = {};
      for (const r of rows) out[r.name] = await db.all(`SELECT * FROM ${r.name}`);
      const text = JSON.stringify({ app: 'nerve-2', engine: ENGINE_VERSION, exported: Date.now(), tables: out });
      if (Platform.OS === 'web') { setMsg(t('settings.export.done')); return; }
      const path = `${FileSystem.cacheDirectory}nerve-export.json`;
      await FileSystem.writeAsStringAsync(path, text);
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(path, { mimeType: 'application/json' });
      else await Share.share({ message: path });
      setMsg(t('settings.export.done'));
    } catch {
      setMsg(t('error.action'));
    }
  };

  const profileValue = (v: number | null) => (v ? String(v) : t('settings.notset'));
  return (
    <Screen header={<DetailHeader title={t('settings.title')} />}>
      {msg ? <Card style={{ marginBottom: S[2] }}><T role="label">{msg}</T></Card> : null}
      <SectionLabel right={<Button kind="text" label={editing ? t('goals.save') : t('settings.edit')} onPress={() => (editing ? void saveProfile() : setEditing(true))} />}>{t('settings.profile')}</SectionLabel>
      {editing ? (
        <Card style={{ gap: S[3] }}>
          <Field label={t('onb.birth.year')} keyboardType="number-pad" maxLength={4} value={p.birth?.slice(0, 4) ?? ''} onChangeText={(v) => setP({ ...p, birth: /^\d{4}$/.test(v) ? `${v}-07-01` : p.birth })} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S[2] }}>
            {(['female', 'male', 'none'] as const).map((x) => <Chip key={x} label={t(`settings.sex.${x}`)} selected={p.sex === x} onPress={() => setP({ ...p, sex: x })} />)}
          </View>
          <Field label={t('settings.height')} keyboardType="number-pad" value={p.heightCm ? String(p.heightCm) : ''} onChangeText={(v) => setP({ ...p, heightCm: Number(v) || null })} />
          <Field label={t('settings.weight')} keyboardType="decimal-pad" value={p.weightKg ? String(p.weightKg) : ''} onChangeText={(v) => setP({ ...p, weightKg: Number(v) || null })} />
          <Field label={t('settings.maxhr')} keyboardType="number-pad" placeholder={t('settings.maxhr.auto')} value={p.maxHrUser ? String(p.maxHrUser) : ''} onChangeText={(v) => setP({ ...p, maxHrUser: Number(v) || null })} />
          <Field label={t('settings.sleepbase')} keyboardType="number-pad" placeholder="465" value={p.sleepBaseUser ? String(p.sleepBaseUser) : ''} onChangeText={(v) => setP({ ...p, sleepBaseUser: Number(v) || null })} />
        </Card>
      ) : (
        <Card style={{ paddingVertical: S[1] }}>
          <Row title={t('settings.birth')} value={p.birth ? p.birth.slice(0, 4) : t('settings.notset')} />
          <Row title={t('settings.sex')} value={t(`settings.sex.${p.sex}`)} />
          <Row title={t('settings.height')} value={profileValue(p.heightCm)} />
          <Row title={t('settings.weight')} value={profileValue(p.weightKg)} />
          <Row title={t('settings.maxhr')} value={p.maxHrUser ? String(p.maxHrUser) : t('settings.maxhr.auto')} last />
        </Card>
      )}

      <SectionLabel>{t('settings.appearance')}</SectionLabel>
      <Card style={{ paddingVertical: S[1] }}>
        <Row title={t('settings.theme')} right={<View style={{ flexDirection: 'row', gap: S[2] }}>
          <Chip label={t('settings.theme.dark')} selected={ui.theme === 'dark'} onPress={() => void saveUi('theme', 'dark')} />
          <Chip label={t('settings.theme.light')} selected={ui.theme === 'light'} onPress={() => void saveUi('theme', 'light')} />
        </View>} />
        <Row title={t('settings.haptics')} right={<Switch label={t('settings.haptics')} value={ui.haptics} onChange={(v) => void saveUi('haptics', v)} />} />
        <Row title={t('settings.quiet')} detail={t('settings.quiet.body')} right={<Switch label={t('settings.quiet')} value={ui.quiet} onChange={(v) => void saveUi('quiet', v)} />} last />
      </Card>

      <SectionLabel>{t('settings.data')}</SectionLabel>
      <Card style={{ paddingVertical: S[1] }}>
        <Row title={t('settings.source')} value={ui.source === 'demo' ? t('settings.source.demo') : t('settings.source.hc')} />
        <Row title={t('settings.syncnow')} detail={ui.lastSync ? t('settings.lastsync', { time: F.clock(ui.lastSync, nowOffset()) }) : t('settings.never')} onPress={() => void syncNow()} />
        {ui.source === 'healthconnect' ? <Row title={t('settings.hc.open')} onPress={() => hc.openSettings()} /> : null}
        {ui.source === 'healthconnect' ? <Row title={t('settings.backfill')} onPress={() => { setProgress(0); void firstBackfill((d, tot) => setProgress(d / Math.max(1, tot))).finally(() => setProgress(null)); }} /> : null}
        <Row title={t('settings.heartswitch')} detail={t('settings.heartswitch.body')} right={<Switch label={t('settings.heartswitch')} value={ui.heartSwitch} onChange={(v) => { void saveUi('heartSwitch', v).then(async () => { await setSetting(await getDb(), 'heartSwitch', v); await recomputeFrom(null, { silent: true }); }); }} />} last />
      </Card>
      {progress !== null ? <View style={{ marginTop: S[3] }}><Bar share={progress} color={c['text.high']} /></View> : null}
      {ui.source !== 'healthconnect' ? <Button kind="primary" label={ui.source === 'demo' ? t('settings.demo.leave') : t('settings.connect')} onPress={() => void connectReal()} style={{ marginTop: S[3] }} /> : null}
      <Gap n={3} />
      <T role="label" color="text.low">{t('settings.privacy')}</T>

      <SectionLabel>{t('settings.export')}</SectionLabel>
      <Button label={t('settings.export')} onPress={() => void exportAll()} />
      <Gap n={3} />
      {confirm ? (
        <Card style={{ gap: S[3] }}>
          <T role="heading">{t('settings.delete')}</T>
          <T role="body" color="text.mid">{t('settings.delete.body')}</T>
          <View style={{ flexDirection: 'row', gap: S[3] }}>
            <Button flex label={t('settings.cancel')} onPress={() => setConfirm(false)} />
            <Button flex kind="primary" label={t('settings.delete.confirm')} onPress={() => { void deleteEverything().then(() => router.replace('/onboarding' as never)); }} />
          </View>
        </Card>
      ) : <Button label={t('settings.delete')} onPress={() => setConfirm(true)} />}
      <Gap n={5} />
      <T role="micro" color="text.low" center>{`${t('app.name')} · ${t('settings.version', { v: '2.0.0', e: ENGINE_VERSION })}`}</T>
      <T role="micro" color="text.low" center>{t('safety.wellness')}</T>
    </Screen>
  );
}
