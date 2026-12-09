import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Check, CloudDownload, Copy, ShieldCheck } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useTranslation } from '@/lib/i18n';
import { backupCopy } from '@/lib/i18n/backup-copy';
import { copyFriendCode } from '@/lib/friends';
import { formatRecoveryCode, getRecoveryCode, normalizeRecoveryCode, restoreCloudSave, syncCloudBackup, validRecoveryCode } from '@/lib/ord/cloud-backup';
import type { Save } from '@/lib/ord/engine';

export function CloudBackupSettings({ save, onRestore }: { save: Save; onRestore: (save: Save) => Promise<void> }) {
  const { language } = useTranslation();
  const text = backupCopy(language);
  const native = Capacitor.isNativePlatform();
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'saving' | 'saved' | 'failed'>(native ? 'saving' : 'failed');
  const [notice, setNotice] = useState('');
  const [restoreCode, setRestoreCode] = useState('');
  const [restoring, setRestoring] = useState(false);
  const occupied = Object.keys(save.rounds).length > 0;
  useEffect(() => {
    if (!native) return;
    let live = true;
    void getRecoveryCode().then(value => { if (live) setCode(value); }).catch(() => { if (live) setStatus('failed'); });
    void syncCloudBackup(save).then(() => { if (live) setStatus('saved'); }).catch(() => { if (live) setStatus('failed'); });
    return () => { live = false; };
    // Opening Settings creates one current backup; normal result sync handles later changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [native]);
  async function copyCode() {
    const outcome = await copyFriendCode(formatRecoveryCode(code));
    setNotice(outcome === 'copied' ? text.copied : text.copyFailed);
  }
  async function restore() {
    if (restoring || occupied || !validRecoveryCode(restoreCode)) return;
    setRestoring(true); setNotice('');
    try {
      const recovered = await restoreCloudSave(restoreCode);
      await onRestore(recovered);
      setCode(normalizeRecoveryCode(restoreCode));
      setRestoreCode('');
      setNotice(text.restored);
      setStatus('saved');
    } catch { setNotice(text.restoreFailed); }
    finally { setRestoring(false); }
  }
  return <section className="cloud-backup" aria-label={text.title}>
    <div className="cloud-backup-heading"><ShieldCheck /><h3>{text.title}</h3></div>
    <p>{native ? text.description : text.notNative}</p>
    {native && <>
      <span className="cloud-backup-label">{text.codeLabel}</span>
      <div className="cloud-backup-code-row"><code>{code ? formatRecoveryCode(code) : '—'}</code><Button variant="secondary" disabled={!code} onClick={() => void copyCode()} aria-label={text.copy} title={text.copy}><Copy /></Button></div>
      <p className={`cloud-backup-status ${status === 'failed' ? 'privacy-error' : ''}`} role="status">{status === 'saved' ? text.saved : status === 'saving' ? text.saving : text.saveFailed}</p>
      <form className="cloud-backup-restore" onSubmit={event => { event.preventDefault(); void restore(); }}>
        <label htmlFor="recovery-code"><CloudDownload />{text.restoreTitle}</label>
        <div className="cloud-backup-restore-row"><Input id="recovery-code" value={restoreCode} maxLength={29} disabled={occupied || restoring} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder={text.restorePlaceholder} onChange={event => { setRestoreCode(event.target.value.toUpperCase()); setNotice(''); }} /><Button type="submit" disabled={occupied || restoring || !validRecoveryCode(restoreCode)}>{restoring ? text.restoring : text.restore}</Button></div>
        {occupied && <p>{text.occupied}</p>}
      </form>
      {notice && <p className="cloud-backup-notice" role="status">{notice === text.restored && <Check />}{notice}</p>}
    </>}
  </section>;
}
