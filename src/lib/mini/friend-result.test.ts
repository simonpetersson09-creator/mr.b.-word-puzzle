import { describe,expect,it } from 'vitest';
import type { Friend } from '@/lib/friends';
import { miniFriendSummary } from './friend-result';
const person:Friend={id:'friend',name:'Alex',status:'accepted',incoming:false,hcp:null,day:null,completed:null};
describe('Mini friend daily summary',()=>{
 it('shows a solved time without help independently of Word Puzzle participation',()=>{
  expect(miniFriendSummary({...person,mini:{day:'2026-12-14',time_ms:154000,helped:false}},'2026-12-14','sv')).toEqual({completed:true,text:'Löst · 2:34 · Utan hjälp'});
 });
 it('shows assisted completed crosswords to friends',()=>{
  expect(miniFriendSummary({...person,mini:{day:'2026-12-14',time_ms:196000,helped:true}},'2026-12-14','sv')).toEqual({completed:true,text:'Löst · 3:16 · Med hjälp'});
 });
 it('does not present absent or previous-day results as today',()=>{
  expect(miniFriendSummary(person,'2026-12-14','sv')).toEqual({completed:false,text:'Inte löst idag'});
  expect(miniFriendSummary({...person,mini:{day:'2026-12-13',time_ms:154000,helped:false}},'2026-12-14','sv')).toEqual({completed:false,text:'Inte löst idag'});
 });
 it.each(['pending','blocked'] as const)('does not expose results for %s relations',status=>{
  expect(miniFriendSummary({...person,status,mini:{day:'2026-12-14',time_ms:154000,helped:false}},'2026-12-14','en')).toEqual({completed:false,text:'Not solved today'});
 });
 it('rejects invalid times instead of displaying a broken clock',()=>{
  expect(miniFriendSummary({...person,mini:{day:'2026-12-14',time_ms:NaN,helped:false}},'2026-12-14','sv').completed).toBe(false);
 });
});