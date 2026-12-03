import { expect, it } from 'vitest';
import { emptySave, roundKey } from '../ord/engine';
import { consentMilestoneReached } from './consent-milestone';
function completed(count:number) {
  const save=emptySave();
  for(let slot=0;slot<count;slot++) save.rounds[roundKey('2026-12-03',slot)]={date:'2026-12-03',slot,answer:'KANEL',guesses:['KANEL']};
  return save;
}
it('does not unlock automatic prompts before all three daily words are complete',()=>{
  expect(consentMilestoneReached(completed(0))).toBe(false);
  expect(consentMilestoneReached(completed(1))).toBe(false);
  expect(consentMilestoneReached(completed(2))).toBe(false);
});
it('unlocks after exactly three finished words, including losses',()=>{
  const save=completed(3);const third=save.rounds[roundKey('2026-12-03',2)];
  if(!third)throw new Error('Missing fixture');
  third.guesses=Array(6).fill('TIGER');
  expect(consentMilestoneReached(save)).toBe(true);
});
it('retains eligibility on restart and subsequent game days',()=>{
  expect(consentMilestoneReached(JSON.parse(JSON.stringify(completed(3))))).toBe(true);
});
it('does not combine one completed word from three different days',()=>{
  const save=emptySave();for(const date of ['2026-12-01','2026-12-02','2026-12-03'])save.rounds[date]={date,answer:'KANEL',guesses:['KANEL']};
  expect(consentMilestoneReached(save)).toBe(false);
});