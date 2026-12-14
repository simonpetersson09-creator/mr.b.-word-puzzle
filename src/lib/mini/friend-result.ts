import type { Friend } from '@/lib/friends';
import type { Language } from '@/lib/i18n/languages';
import { miniTime } from './engine';
import { miniFriendCopy } from './friend-copy';

export function miniFriendSummary(person: Friend, day: string, language: Language) {
 const result=person.mini;
 const [solved,empty,withoutHelp,withHelp]=miniFriendCopy[language];
 const completed=person.status==='accepted'&&result?.day===day&&Number.isFinite(result.time_ms)&&result.time_ms>=0&&result.time_ms<=604800000&&typeof result.helped==='boolean';
 return {completed,text:completed?`${solved} · ${miniTime(result.time_ms/1000)} · ${result.helped?withHelp:withoutHelp}`:empty};
}