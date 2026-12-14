import { installOpeningListener } from '@/lib/native/opening';

/** Only the interval before an active -> paused transition belongs to gameplay. */
export function createActiveTime(now: number, active: boolean) {
  let previous = now;
  let running = active;
  return (at: number, nextActive: boolean) => {
    const seconds = running ? Math.max(0, at - previous) / 1000 : 0;
    previous = at;
    running = nextActive;
    return seconds;
  };
}

// Called from a mounted effect only. No browser state or timers at module scope.
export function startMiniActiveTime(enabled: () => boolean, add: (seconds: number) => void, save: () => void) {
  let foreground = true;
  let disposed = false;
  const canRun = () => foreground && !document.hidden && enabled() && !document.querySelector(
    '[role="dialog"]:not([data-state="closed"]), [role="alertdialog"]:not([data-state="closed"]), [role="listbox"]:not([data-state="closed"]), [role="menu"]:not([data-state="closed"])',
  );
  let active = canRun();
  const sample = createActiveTime(performance.now(), active);
  const refresh = () => {
    if (disposed) return;
    const next = canRun();
    const seconds = sample(performance.now(), next);
    if (seconds > 0) add(seconds);
    if (active && !next) save();
    active = next;
  };
  const background = () => { foreground = false; refresh(); save(); };
  const foregrounded = () => { foreground = true; refresh(); };
  const cleanupOpening = installOpeningListener(foregrounded, background);
  const observer = new MutationObserver(refresh);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['role', 'data-state'] });
  const interval = window.setInterval(refresh, 1000);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pagehide', background);
  window.addEventListener('pageshow', foregrounded);
  return {
    refresh,
    stop() {
      refresh();
      disposed = true;
      window.clearInterval(interval);
      observer.disconnect();
      cleanupOpening();
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pagehide', background);
      window.removeEventListener('pageshow', foregrounded);
      save();
    },
  };
}