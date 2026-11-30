// Theme from horizon.json (T-002): dark is true black and the default; light is a setting.
import { createContext, useContext, type ReactNode } from 'react';
import { palettes, typeRoles, fonts, type Palette, type TypeRole } from '@nerve/tokens';
import { useUi } from './state/ui';

export interface Theme { dark: boolean; c: Palette }
const Ctx = createContext<Theme>({ dark: true, c: palettes.dark });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useUi((s) => s.theme);
  const value: Theme = theme === 'light' ? { dark: false, c: palettes.light } : { dark: true, c: palettes.dark };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);

/** Font file names as loaded by expo-font. */
export const FONT_FILES = {
  [fonts.display]: require('../assets/fonts/Khand-SemiBold.ttf'),
  [fonts.text]: require('../assets/fonts/Hind-Regular.ttf'),
  [fonts.textMedium]: require('../assets/fonts/Hind-Medium.ttf'),
  [fonts.textSemiBold]: require('../assets/fonts/Hind-SemiBold.ttf'),
};

export function roleStyle(role: TypeRole) {
  const r = typeRoles[role];
  const family = fonts[r.font as keyof typeof fonts] as string;
  return { fontFamily: family, fontSize: r.size, lineHeight: r.line };
}
