// t(key, values): every string the user reads comes through here (COPY section 4).
import { getLocales } from 'expo-localization';
import en from './en.json';
import hi from './hi.json';

type Tree = { [k: string]: string | Tree };
const flat = (o: Tree, p = '', out: Record<string, string> = {}) => {
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'string') out[p + k] = v;
    else flat(v, `${p}${k}.`, out);
  }
  return out;
};
const tables = { en: flat(en as Tree), hi: flat(hi as Tree) };
export type Lang = keyof typeof tables;

let lang: Lang = (() => {
  try {
    return getLocales()[0]?.languageCode === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
})();

export const setLang = (l: Lang) => { lang = l; };
export const getLang = () => lang;

export function t(key: string, values: Record<string, string | number> = {}): string {
  const s = tables[lang][key] ?? tables.en[key] ?? key;
  return s.replace(/\{([a-z0-9_]+)\}/gi, (m, k: string) => (k in values ? String(values[k]) : m));
}

/** NF-20: plurals through the table, never by adding "s". */
export function tn(key: string, n: number, values: Record<string, string | number> = {}): string {
  return t(`${key}.${n === 1 ? 'one' : 'other'}`, { n, ...values });
}

export const has = (key: string) => key in tables.en;
