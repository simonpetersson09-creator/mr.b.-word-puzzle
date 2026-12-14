import { useEffect, useState } from 'react';
import { useTranslation } from '@/lib/i18n';
import { countdownCopy } from '@/lib/i18n/countdown-copy';
import { gameDate } from '@/lib/ord/engine';
import { nextWordRelease, releaseCountdown } from '@/lib/ord/next-release';

export function DailyCountdown({ title: customTitle, releaseLabel }: { title?: string; releaseLabel?: string } = {}) {
  const { t, language } = useTranslation();
  const [remaining, setRemaining] = useState<string | null>(null);
  useEffect(() => {
    let release = 0;
    let priorZone = '';
    let priorDay = '';
    function refresh() {
      const now = new Date();
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const day = gameDate(now, zone);
      if (zone !== priorZone || day !== priorDay || now.getTime() >= release) {
        release = nextWordRelease(now, zone);
        priorZone = zone;
        priorDay = day;
      }
      setRemaining(releaseCountdown(release, now.getTime()));
    }
    refresh();
    const timer = setInterval(refresh, 1000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const [defaultTitle, subtitle] = countdownCopy(language);
  const title = customTitle ?? defaultTitle;
  return <section className="daily-countdown" aria-label={title}>
    <h2>{title}</h2>
    <p>{subtitle}</p>
    <time className="daily-countdown-time" role="timer" aria-live="off" dir="ltr">{remaining ?? '—:—:—'}</time>
    <p className="daily-countdown-release">{releaseLabel ?? t('next')}</p>
  </section>;
}