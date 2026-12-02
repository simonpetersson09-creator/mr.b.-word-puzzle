import { expect, it } from 'vitest';
import { languages, type Language } from './languages';
import { monthlyFeatureCopy } from './monthly-feature-copy';

it('provides month navigation and friend-empty copy for every app language', () => {
  for (const language of Object.keys(languages) as Language[]) {
    expect(monthlyFeatureCopy[language]).toHaveLength(3);
    expect(monthlyFeatureCopy[language].every(text => text.trim().length > 0)).toBe(true);
  }
});
