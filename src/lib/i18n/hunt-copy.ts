import type { Language } from './languages';
import catalog from './translations/hunt.json';

export type HuntCopy = { [Key in keyof typeof catalog.en]: string };
// Every UI locale must provide every key; no silent English fallback for Ordjakt.
const translations: Record<Language, HuntCopy> = catalog;
export const huntCopy = (language: Language): HuntCopy => translations[language];