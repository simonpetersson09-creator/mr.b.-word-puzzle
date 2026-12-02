import { describe, it, expect } from 'vitest';
import { OPEN_REGISTER_INTERVAL, isAppPlatform, shouldRegisterOpen } from './open-registration';

describe('registering a device when the app opens', () => {
  it('counts only phone platforms', () => {
    expect(isAppPlatform('ios')).toBe(true);
    expect(isAppPlatform('android')).toBe(true);
    expect(isAppPlatform('web')).toBe(false);
  });

  it('registers on the first open and again after the throttle window', () => {
    expect(shouldRegisterOpen(1000, 0, 'ios')).toBe(true);
    expect(shouldRegisterOpen(1000, 1000, 'android')).toBe(false);
    expect(shouldRegisterOpen(1000 + OPEN_REGISTER_INTERVAL, 1000, 'ios')).toBe(true);
  });

  it('never registers a browser session', () => {
    expect(shouldRegisterOpen(1000, 0, 'web')).toBe(false);
  });
});
