"""Generate only new Ordjakt language snapshots. Existing schedule dictionaries are never overwritten.
Requires Python wordfreq==3.1.1 and regex; data is CC BY-SA 4.0.
"""
from pathlib import Path
import hashlib
import json
import unicodedata
import regex
from wordfreq import top_n_list

ROOT = Path(__file__).resolve().parent.parent
TARGET = ROOT / 'src/lib/hunt/words'
LANGUAGES = list(json.loads((ROOT / 'src/lib/ord/words/packs.json').read_text()))
SCRIPT = {'el': 'Greek', 'ru': 'Cyrillic', 'uk': 'Cyrillic', 'ko': 'Hangul', 'hi': 'Devanagari', 'bn': 'Bengali', 'ta': 'Tamil'}
SOURCE = {'no': 'nb', 'hr': 'sh', 'pt-BR': 'pt'}
manifest = {'source': 'wordfreq', 'version': '3.1.1', 'license': 'CC-BY-SA-4.0', 'method': 'First 100000 frequency entries; NFC uppercase; 3–9 Unicode grapheme clusters; language-script letters and marks only; each grapheme starts with a letter; unique, sorted.', 'languages': {}}
for language in LANGUAGES:
    path = TARGET / f'{language}.txt'
    if path.exists():
        continue
    source = SOURCE.get(language, language)
    words = set()
    script = SCRIPT.get(language, 'Latin')
    if language == 'ja':
        valid = regex.compile(r'^[\p{Hiragana}\p{Katakana}\p{Han}ー々\p{M}]+$')
    else:
        valid = regex.compile(r'^[\p{' + script + r'}\p{M}]+$')
    for raw in top_n_list(source, 100000):
        raw = unicodedata.normalize('NFC', raw)
        if not valid.fullmatch(raw):
            continue
        word = (raw.replace('i', 'İ').replace('ı', 'I') if language == 'tr' else raw).upper()
        word = unicodedata.normalize('NFC', word)
        letters = regex.findall(r'\X', word)
        if any(unicodedata.category(c)[0] not in ['L', 'M'] for c in word):
            continue
        if any(not unicodedata.category(letter[0]).startswith('L') for letter in letters):
            continue
        if 3 <= len(letters) <= 9:
            words.add(word)
    text = '\n'.join(sorted(words)) + '\n'
    path.write_text(text)
    manifest['languages'][language] = {'corpus': source, 'count': len(words), 'sha256': hashlib.sha256(text.encode()).hexdigest()}
    print(language, len(words))
if manifest['languages']:
    destination = ROOT / 'src/lib/hunt/words-expansion-v1.json'
    if destination.exists():
        raise SystemExit('Existing provenance snapshot must not be overwritten')
    destination.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
