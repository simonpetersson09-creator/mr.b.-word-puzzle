export const AD_START_TIMEOUT = 8000;
export const AD_LOAD_TIMEOUT = 20000;
export const AD_REQUEST_TIMEOUT = 10000;

export async function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([work,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('native_timeout')),ms);})]);
  } finally { if (timer !== undefined) clearTimeout(timer); }
}

export interface PresentationBridge {
  listen(event: 'shown' | 'dismissed' | 'failed', callback: (error?: unknown) => void): Promise<{remove(): Promise<void>}>;
  show(deadline: number): Promise<void>;
  isShowing(): Promise<boolean>;
  discard(): Promise<void>;
}

// The native deadline prevents a queued bridge call from presenting after timeout.
// Once visible, never unlock a new word merely because the ad has taken a long time.
export async function presentPreparedAd(bridge: PresentationBridge, onShown?: () => void, diagnostic?: (event:'dismissed'|'show_failed',error?:unknown)=>void) {
  let visible=false, finished=false, closed=false;
  const report = (event:'dismissed'|'show_failed',error?:unknown) => { try { diagnostic?.(event,error); } catch { /* Nonblocking diagnostics. */ } };
  const handles: Array<{remove(): Promise<void>}> = [];
  const register = async (event: 'shown' | 'dismissed' | 'failed', callback: (error?:unknown) => void) => {
    const handle=await bridge.listen(event,callback);
    if(closed) await handle.remove().catch(()=>{}); else handles.push(handle);
  };
  try {
    await withDeadline(Promise.all([
      register('shown',()=>{if (!visible) { visible=true; try { onShown?.(); } catch { /* Diagnostics never block dismissal. */ } }}),
      register('dismissed',()=>{finished=true;report('dismissed');}),
      register('failed',(error)=>{finished=true;report('show_failed',error);}),
    ]),AD_START_TIMEOUT);
    const deadline=Date.now()+AD_START_TIMEOUT;
    try { await withDeadline(bridge.show(deadline),AD_START_TIMEOUT); }
    catch(error:unknown) {
      if (!visible) {
        const active=await withDeadline(bridge.isShowing(),2000).catch(()=>false);
        if (!active) { report('show_failed',error);await withDeadline(bridge.discard(),2000).catch(()=>{}); return; }
      }
    }
    while (!finished) {
      const active=await withDeadline(bridge.isShowing(),2000).catch(()=>true);
      if (!active) { if(!visible)report('show_failed'); return; }
      await new Promise<void>(resolve=>setTimeout(resolve,250));
    }
  } finally {
    closed=true;
    await Promise.all(handles.map(handle=>withDeadline(handle.remove(),2000).catch(()=>{})));
  }
}