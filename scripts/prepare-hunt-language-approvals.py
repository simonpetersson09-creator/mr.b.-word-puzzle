"""Reproduce language approvals from independently downloaded lexical sources.

Inputs: local Hunspell .aff/.dic pairs and JMdict XML gzip, with the layouts and
SHA-256 hashes in src/lib/hunt/language-review.json. Hunspell 1.7.2 is required.
Output must be a staging directory: inspect it before updating frozen approvals.
No words are added: every output word comes from the existing CC BY-SA corpus.
"""
import argparse
import gzip
import hashlib
import json
import shutil
import subprocess
import unicodedata
import xml.etree.ElementTree as ET
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--sources', type=Path, required=True)
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--hunspell', default='hunspell')
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent
args.output.mkdir(parents=True, exist_ok=True)
if args.output.resolve().is_relative_to(root):
    raise SystemExit('Stage approvals outside the project; frozen snapshots are never overwritten.')
report = json.loads((root / 'src/lib/hunt/language-review.json').read_text())
for item in report:
    language = item['language']
    words = (root / f'src/lib/hunt/words/{language}.txt').read_text().splitlines()
    for relative, expected in item['sourceHashes'].items():
        if hashlib.sha256((args.sources / relative).read_bytes()).hexdigest() != expected:
            raise SystemExit(f'Source hash mismatch: {relative}')
    if language == 'ja':
        terms = set()
        with gzip.open(args.sources / 'JMdict_e.gz', 'rb') as source:
            for _, element in ET.iterparse(source, events=['end']):
                if element.tag in ['keb', 'reb'] and element.text:
                    terms.add(unicodedata.normalize('NFC', element.text))
                if element.tag == 'entry':
                    element.clear()
        approved = [word for word in words if word in terms]
    else:
        base = args.sources / item['dictionaryBase']
        # The original Malay source incorrectly comments out its entry count.
        # Repair only a staging copy, never the downloaded source or frozen data.
        if language == 'ms':
            folder = args.output / '_ms-source'
            folder.mkdir(exist_ok=True)
            shutil.copyfile(base.with_suffix('.aff'), folder / 'index.aff')
            text = base.with_suffix('.dic').read_text().splitlines()
            text[0] = text[0].lstrip('#')
            (folder / 'index.dic').write_text('\n'.join(text) + '\n')
            base = folder / 'index'
        def accepts(forms):
            result = subprocess.run([args.hunspell, '-d', str(base), '-i', 'UTF-8', '-l'],
                input='\n'.join(forms) + '\n', capture_output=True, text=True, check=True)
            rejected = set(result.stdout.splitlines())
            return {word for word, form in zip(words, forms) if form not in rejected}
        approved_set = accepts([unicodedata.normalize('NFC', word.lower()) for word in words])
        if language == 'de':
            approved_set |= accepts([word.lower().capitalize() for word in words])
        approved = [word for word in words if word in approved_set]
    text = '\n'.join(approved) + '\n'
    if hashlib.sha256(text.encode()).hexdigest() != item['sha256']:
        raise SystemExit(f'Approval mismatch: {language}')
    (args.output / f'{language}.txt').write_text(text)
    print(language, len(approved))
