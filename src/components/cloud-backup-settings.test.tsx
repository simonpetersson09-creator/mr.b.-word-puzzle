import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptySave } from '@/lib/ord/engine';
import { setAppLanguage } from '@/lib/i18n';
const mocks = vi.hoisted(() => ({ code: vi.fn(), backup: vi.fn(), restore: vi.fn(), copy: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@/lib/ord/cloud-backup', async importOriginal => ({ ...(await importOriginal<typeof import('@/lib/ord/cloud-backup')>()), getRecoveryCode: mocks.code, syncCloudBackup: mocks.backup, restoreCloudSave: mocks.restore }));
vi.mock('@/lib/friends', () => ({ copyFriendCode: mocks.copy }));
import { CloudBackupSettings } from './cloud-backup-settings';
const CODE = '00112233445566778899AABB';

describe('cloud backup settings', () => {
  beforeEach(() => {
    setAppLanguage('sv'); vi.clearAllMocks();
    mocks.code.mockResolvedValue(CODE); mocks.backup.mockResolvedValue(undefined); mocks.copy.mockResolvedValue('copied');
    mocks.restore.mockResolvedValue(emptySave());
  });
  afterEach(() => cleanup());
  it('shows the private code and restores it through the provided save handler', async () => {
    const onRestore = vi.fn().mockResolvedValue(undefined);
    render(<CloudBackupSettings save={emptySave()} onRestore={onRestore} />);
    expect(await screen.findByText('0011-2233-4455-6677-8899-AABB')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Återställ på en ny enhet'), { target: { value: CODE } });
    fireEvent.click(screen.getByRole('button', { name: 'Hämta statistik' }));
    await waitFor(() => expect(onRestore).toHaveBeenCalledWith(emptySave()));
    expect(await screen.findByText('Din statistik är återställd.')).toBeInTheDocument();
  });
  it('copies the formatted code without sharing it', async () => {
    render(<CloudBackupSettings save={emptySave()} onRestore={async () => {}} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Kopiera återställningskod' }));
    await waitFor(() => expect(mocks.copy).toHaveBeenCalledWith('0011-2233-4455-6677-8899-AABB'));
  });
  it('blocks restore when this device already has rounds', async () => {
    const save = emptySave(); save.rounds['2026-12-09'] = { date: '2026-12-09', answer: 'KANEL', guesses: ['KANEL'] };
    render(<CloudBackupSettings save={save} onRestore={async () => {}} />);
    expect(await screen.findByText('0011-2233-4455-6677-8899-AABB')).toBeInTheDocument();
    expect(screen.getByLabelText('Återställ på en ny enhet')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Hämta statistik' })).toBeDisabled();
    expect(mocks.restore).not.toHaveBeenCalled();
  });
});
