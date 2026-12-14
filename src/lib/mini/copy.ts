import type { Language } from '@/lib/i18n/languages';
import type { MiniCopy } from './catalog';
import translations from './copy.json';

// UI copy never loads or selects a puzzle; unsupported UI locales use English.
export function miniCopy(language: Language): MiniCopy {
 const copy: Partial<Record<Language, MiniCopy>> = translations;
 return copy[language] ?? translations.en;
}
