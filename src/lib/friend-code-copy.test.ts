import { beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({native: true, copy: vi.fn(), share: vi.fn()}));
vi.mock('@capacitor/core', () => ({Capacitor: {isNativePlatform: () => mocks.native}}));
vi.mock('@capacitor/clipboard', () => ({Clipboard: {write: mocks.copy}}));
vi.mock('@capacitor/share', () => ({Share: {share: mocks.share}}));
import { copyFriendCode } from './friends';
beforeEach(() => {mocks.native=true; mocks.copy.mockReset(); mocks.copy.mockResolvedValue(undefined); mocks.share.mockReset(); vi.unstubAllGlobals();});
it('copies only the normalized friend code on native without opening share', async () => {
  expect(await copyFriendCode('ABC 123')).toBe('copied');
  expect(mocks.copy).toHaveBeenCalledWith({string:'ABC123'});
  expect(mocks.share).not.toHaveBeenCalled();
});
it('copies the friend code through the browser clipboard', async () => {
  mocks.native=false;
  const writeText=vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', {clipboard: {writeText}});
  expect(await copyFriendCode('abc 123')).toBe('copied');
  expect(writeText).toHaveBeenCalledWith('ABC123');
});
it('reports a clipboard failure without claiming a successful copy', async () => {
  mocks.copy.mockRejectedValue(new Error('unavailable'));
  expect(await copyFriendCode('ABC123')).toBe('failed');
});