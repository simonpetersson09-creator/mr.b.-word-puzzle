export type AdDiagnosticEvent = 'load_started' | 'loaded' | 'load_failed' | 'show_requested' | 'shown' | 'show_failed' | 'skipped' | 'dismissed';
export type AdDiagnosticReason = 'none' | 'not_eligible' | 'consent_error' | 'no_fill' | 'network' | 'timeout' | 'internal' | 'unknown' | 'loading' | 'not_ready' | 'expired' | 'wrong_round' | 'consent_changed' | 'unavailable';
// Only classified values leave the device; never send SDK messages or identifiers to analytics.
export function adFailureReason(error: unknown, loadPlatform?: string): AdDiagnosticReason {
  const value = error && typeof error === 'object' ? error as { code?: unknown; message?: unknown } : {};
  if (loadPlatform === 'ios' || loadPlatform === 'android') {
    const code = typeof value.code === 'number' || typeof value.code === 'string' ? Number(value.code) : NaN;
    if (code === (loadPlatform === 'ios' ? 1 : 3)) return 'no_fill';
    if (code === 2) return 'network';
    if (loadPlatform === 'ios' && code === 5) return 'timeout';
    if (code === (loadPlatform === 'ios' ? 11 : 0)) return 'internal';
  }
  const message = typeof value.message === 'string' ? value.message.toLowerCase() : '';
  if (message.includes('no ad prepared') || message.includes('not ready') || message.includes("wasn't ready") || message.includes('no ready interstitial')) return 'not_ready';
  if (message.includes('timeout') || message.includes('timed out')) return 'timeout';
  if (message.includes('no fill') || message.includes('no ad') || message.includes('no inventory')) return 'no_fill';
  if (message.includes('network') || message.includes('offline') || message.includes('internet')) return 'network';
  if (message === 'unavailable') return 'unavailable';
  // Show-error codes differ from load-error codes; without load context, do not guess.
  return 'unknown';
}
export type AdDiagnosticSink = (round: string, event: AdDiagnosticEvent, reason?: AdDiagnosticReason) => void;