import { describe, expect, it } from 'vitest';
import { sv } from './translations/sv';
import catalog from './translations/catalog.json';
import { languages, type Language } from './languages';

const dictionary = catalog as Record<string, Partial<Record<string, string>>>;

describe('country rank copy', () => {
  it('names the month in the Swedish comparison line', () => {
    expect(sv.betterThanMonth.replace('{pct}', '67')).toBe('Bättre än 67 % denna månad');
  });
  it('gives every app language a percent placeholder in the month line', () => {
    for (const language of Object.keys(languages) as Language[]) {
      const text = language === 'sv' ? sv.betterThanMonth : dictionary[language]?.['betterThanMonth'] ?? '';
      expect(text).toContain('{pct}');
    }
  });
  it('names the metric, the country and the missing-comparison case in every language', () => {
    for (const language of Object.keys(languages) as Language[]) {
      const row = language === 'sv' ? { countryMonth: sv.countryMonth, noComparison: sv.noComparison } : dictionary[language] ?? {};
      expect(row['countryMonth'] ?? '').toContain('{country}');
      expect((row['noComparison'] ?? '').trim().length).toBeGreaterThan(0);
    }
  });
});
