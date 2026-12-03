import { afterEach, expect, it, vi } from 'vitest';
const native = vi.hoisted(() => ({enabled:false,listener:null as ((state:{isActive:boolean})=>void) | null,remove:vi.fn()}));
vi.mock('@capacitor/core',()=>({Capacitor:{isNativePlatform:()=>native.enabled}}));
vi.mock('@capacitor/app',()=>({App:{addListener:vi.fn(async (_name:string,listener:(state:{isActive:boolean})=>void)=>{native.listener=listener;return {remove:native.remove};})}}));
import { installOpeningListener, shouldShowWelcome } from './opening';
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();native.enabled=false;native.listener=null;native.remove.mockReset();});
it('keeps the current page during absences shorter than 30 minutes',()=>{
 expect(shouldShowWelcome(29*60*1000+59999,'2026-12-03','2026-12-03')).toBe(false);
});
it('shows the welcome after exactly 30 minutes away',()=>{
 expect(shouldShowWelcome(30*60*1000,'2026-12-03','2026-12-03')).toBe(true);
});
it('shows welcome on a new game day even after a short absence',()=>{
 expect(shouldShowWelcome(1000,'2026-12-03','2026-12-04')).toBe(true);
});
it('measures absence without replaying on repeated active events',()=>{
 vi.useFakeTimers();vi.setSystemTime(0);
 const document=new EventTarget() as EventTarget & {hidden:boolean};document.hidden=false;vi.stubGlobal('document',document);
 const open=vi.fn();const cleanup=installOpeningListener(open);
 document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));
 vi.advanceTimersByTime(1800000);
 document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));document.dispatchEvent(new Event('visibilitychange'));
 expect(open).toHaveBeenCalledExactlyOnceWith(1800000);
 cleanup();
});
it('measures native background time and removes its listener',async()=>{
 native.enabled=true;vi.useFakeTimers();vi.setSystemTime(0);
 const open=vi.fn(),background=vi.fn();const cleanup=installOpeningListener(open,background);
 await vi.waitFor(()=>expect(native.listener).not.toBeNull());
 vi.setSystemTime(0);
 native.listener?.({isActive:false});vi.setSystemTime(1800000);native.listener?.({isActive:true});
 expect(background).toHaveBeenCalledOnce();expect(open).toHaveBeenCalledExactlyOnceWith(1800000);
 cleanup();expect(native.remove).toHaveBeenCalledOnce();
});