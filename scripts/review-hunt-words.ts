import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { huntLanguages } from '../src/lib/hunt/languages';
import { huntLetters } from '../src/lib/hunt/graphemes';
import { allowedHuntWord } from '../src/lib/hunt/word-policy';

// Run with bun scripts/review-hunt-words.ts; this never modifies dictionary snapshots.
const languages = huntLanguages.map(language => {
  const raw = readFileSync(`src/lib/hunt/words/${language}.txt`, 'utf8');
  const entries = raw.trim().split('\n');
  const words = [...new Set(entries)];
  const excluded = words.filter(word => !allowedHuntWord(word, language));
  return {
    language, entries: entries.length, unique: words.length,
    playable: words.length - excluded.length, excluded: excluded.length,
    duplicates: entries.length - words.length,
    nonNFC: words.filter(word => word !== word.normalize('NFC')).length,
    malformed: words.filter(word => !/^\p{L}[\p{L}\p{M}]*$/u.test(word)).length,
    invalidLength: words.filter(word => {
      const length = huntLetters(word).length;
      return length < 3 || length > 9;
    }).length,
    sha256: createHash('sha256').update(raw).digest('hex'),
  };
});
const report = {
  method: 'Whole-snapshot structural audit plus exact language-scoped safety exclusions. Not a spelling dictionary or independent native-speaker certification.',
  totalEntries: languages.reduce((total, row) => total + row.entries, 0),
  totalPlayable: languages.reduce((total, row) => total + row.playable, 0),
  languages,
};
writeFileSync('src/lib/hunt/word-review.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));