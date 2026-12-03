import { Capacitor } from '@capacitor/core';
export const WELCOME_ABSENCE_MS = 30 * 60 * 1000;
export function shouldShowWelcome(awayMs: number, previousDay: string, currentDay: string) {
 return previousDay !== currentDay || awayMs >= WELCOME_ABSENCE_MS;
}
export function installOpeningListener(onOpen: (awayMs: number) => void, onBackground?: () => void): () => void {
 let disposed=false;
 let backgroundAt: number | null = null;
 const stateChanged=(active: boolean)=>{
  if (disposed) return;
  if (!active) {backgroundAt ??= Date.now();onBackground?.();return;}
  if (backgroundAt === null) return;
  const awayMs=Math.max(0,Date.now()-backgroundAt);backgroundAt=null;onOpen(awayMs);
 };
 let cleanup: (()=>void) | undefined;
 if (Capacitor.isNativePlatform()) {
  void import('@capacitor/app').then(async ({App})=>{
   const handle=await App.addListener('appStateChange',({isActive})=>stateChanged(isActive));
   if (disposed) void handle.remove(); else cleanup=()=>{void handle.remove();};
  }).catch(() => { /* A missing native listener must not reject app startup. */ });
 } else {
  if(document.hidden) backgroundAt=Date.now();
  const change=()=>stateChanged(!document.hidden);
  document.addEventListener('visibilitychange',change);
  cleanup=()=>document.removeEventListener('visibilitychange',change);
 }
 return ()=>{disposed=true;cleanup?.();};
}