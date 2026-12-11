import type { Language } from '@/lib/i18n/languages';

/** The same playable language set as Word Puzzle; UI-only locales are not included. */
export const huntLanguages = ['sv', 'en', 'no', 'da', 'fi', 'es', 'fr', 'it', 'de', 'nl', 'ca', 'ro', 'tr', 'pl', 'cs', 'sk', 'sl', 'hr', 'hu', 'pt', 'pt-BR', 'id', 'ms', 'vi', 'el', 'ru', 'uk', 'ja', 'ko', 'hi', 'bn', 'ta'] as const satisfies readonly Language[];
export const huntSupported = (language: Language) => (huntLanguages as readonly string[]).includes(language);
export const legacyHuntLanguage = (language: Language) => ['sv', 'en', 'no', 'da', 'fi', 'de', 'fr', 'es', 'nl', 'it', 'pt'].includes(language);