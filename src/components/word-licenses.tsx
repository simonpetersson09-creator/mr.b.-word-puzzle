import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import copyright from '@/lib/ord/words/COPYRIGHT?raw';
import lgpl from '@/lib/ord/words/LGPL-3.0.txt?raw';
import gpl from '@/lib/ord/words/GPL-3.0.txt?raw';
import cc from '@/lib/ord/words/CC-BY-SA-4.0.txt?raw';
import apache from '@/lib/ord/words/WORDFREQ-LICENSE.txt?raw';
import notice from '@/lib/ord/words/WORDFREQ-NOTICE.md?raw';
import sources from '@/lib/ord/words/README.md?raw';
import huntSources from '@/lib/hunt/README.md?raw';
import miniSources from '@/lib/mini/README.md?raw';
import huntExpansion from '@/lib/hunt/words-expansion-v1.json';
import huntLanguageReview from '@/lib/hunt/language-review.json';
import tamilFontLicense from '@/lib/hunt/NOTO-TAMIL-OFL.txt?raw';
import guesses from '@/lib/ord/words/guesses.json';
import inflections from '@/lib/ord/words/inflections.json';
import packs from '@/lib/ord/words/packs.json';
import koreanV3 from '@/lib/ord/words/schedule-korean-v3.json';
import { answers } from '@/lib/ord/words/answers';
import { useTranslation } from '@/lib/i18n';

const documents: Record<string, string> = { 'Sources & attribution': sources + '\n\n' + huntSources + '\n\n' + miniSources + '\n\n' + copyright, 'LGPL-3.0': lgpl, 'GPL-3.0': gpl, 'CC BY-SA 4.0': cc, 'Apache 2.0': apache, 'wordfreq attribution': notice, 'Noto Sans Tamil (OFL)': tamilFontLicense };
const huntLoaders = import.meta.glob('../lib/hunt/words/*.txt', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;
const huntApprovalLoaders = import.meta.glob('../lib/hunt/language-approvals/*.txt', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;
const miniLoaders = import.meta.glob('../lib/mini/catalogs-v2/*.json', { import: 'default' }) as Record<string, () => Promise<unknown>>;
const miniExpansionLoaders = import.meta.glob('../lib/mini/expansions/*.json', {import:'default'}) as Record<string,()=>Promise<unknown>>;
export function WordLicenses() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState('Sources & attribution');
  async function download() {
    const huntWords = Object.fromEntries(await Promise.all(Object.entries(huntLoaders).map(async ([path, load]) => [path.split('/').pop()?.replace('.txt', '') ?? path, await load()])));
    const huntLanguageApprovals = Object.fromEntries(await Promise.all(Object.entries(huntApprovalLoaders).map(async ([path, load]) => [path.split('/').pop()?.replace('.txt', '') ?? path, await load()])));
    const miniCrosswords = Object.fromEntries(await Promise.all(Object.entries(miniLoaders).map(async ([path, load]) => [path.split('/').pop()?.replace('.json', '') ?? path, await load()])));
    const miniCrosswordExpansions = Object.fromEntries(await Promise.all(Object.entries(miniExpansionLoaders).map(async ([path,load])=>[path.split('/').pop()?.replace('.json','') ?? path,await load()])));
    const blob = new Blob([JSON.stringify({ documents, guesses, inflections, answers, packs, koreanV3, huntWords, huntExpansion, huntLanguageApprovals, huntLanguageReview, miniCrosswords, miniCrosswordExpansions })], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'mr-b-word-puzzle-wordlists-licenses.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="mt-5 space-y-4">
    <Select value={selected} onValueChange={setSelected}><SelectTrigger aria-label={t('dictionary')}><SelectValue /></SelectTrigger><SelectContent>{Object.keys(documents).map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent></Select>
    <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">{documents[selected]}</pre>
    <Button variant="secondary" onClick={download} aria-label={t('dictionary')} title={t('dictionary')}><Download /></Button>
  </section>;
}