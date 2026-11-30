// FLOWS F2: a queued seal plays once, at most two per app open (FT-06).
import { useEffect } from 'react';
import { router } from 'expo-router';
import { nextCelebration } from '@nerve/store';
import { getDb } from '../data/app';
import { useUi } from '../state/ui';

let shown = 0;
export function useCelebrations(): void {
  const version = useUi((s) => s.version);
  useEffect(() => {
    if (shown >= 2) return;
    let live = true;
    void getDb().then(nextCelebration).then((id) => {
      if (!live || !id || shown >= 2) return;
      shown++;
      router.push(`/celebrate?id=${id}` as never);
    }).catch(() => {});
    return () => { live = false; };
  }, [version]);
}
