# Independent base-entry cross-check; no dictionary snapshots are modified.
import concurrent.futures,urllib.request,unicodedata,json,sys
from pathlib import Path
sources={'sv':'sv','en':'en','no':'nb','da':'da','es':'es','fr':'fr','it':'it','de':'de','nl':'nl','ca':'ca','ro':'ro','tr':'tr','pl':'pl','cs':'cs','sk':'sk','sl':'sl','hr':'hr','hu':'hu','pt':'pt-PT','pt-BR':'pt','vi':'vi','el':'el','ru':'ru','uk':'uk','ko':'ko'}
revision='8cfea406b505e4d7df52d5a19bce525df98c54ab'
def compare(item):
 lang,source=item; url=f'https://raw.githubusercontent.com/wooorm/dictionaries/{revision}/dictionaries/{source}/index.dic'
 try:
  data=urllib.request.urlopen(url,timeout=35).read()
  try: text=data.decode('utf-8')
  except UnicodeDecodeError:
   return {'language':lang,'source':url,'status':'not-compared','reason':'Dictionary encoding requires language-specific decoding; no guessed decoding.'}
  stems=set(unicodedata.normalize('NFC',line.split('/')[0].split('\t')[0].strip()).upper() for line in text.splitlines()[1:])
  words=set(Path(f'src/lib/hunt/words/{lang}.txt').read_text().strip().splitlines())
  matched=words&stems
  return {'language':lang,'source':url,'status':'compared-base-entries-only','entries':len(words),'exactBaseMatches':len(matched),'notConfirmed':len(words-matched),'note':'No affix expansion: unmatched words are unverified, not misspellings. Matched names/profanity are not automatically suitable.'}
 except Exception as e: return {'language':lang,'source':url,'status':'unavailable','reason':str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: results=list(pool.map(compare,sources.items()))
Path(sys.argv[1] if len(sys.argv) > 1 else 'src/lib/hunt/spelling-review.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
print('Compared', len(results), 'language-specific base dictionaries; unmatched entries are not rejected.')
