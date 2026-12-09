import type { Language } from './languages';

export interface BackupCopy {
  title: string;
  description: string;
  codeLabel: string;
  copy: string;
  copied: string;
  copyFailed: string;
  saved: string;
  saving: string;
  saveFailed: string;
  restoreTitle: string;
  restorePlaceholder: string;
  restore: string;
  restoring: string;
  restored: string;
  restoreFailed: string;
  occupied: string;
  notNative: string;
}
const en: BackupCopy = {
  title: 'Backup & restore',
  description: 'Save this private recovery code. It can restore your statistics after reinstalling the app or changing phones.',
  codeLabel: 'Your recovery code',
  copy: 'Copy recovery code',
  copied: 'Recovery code copied.',
  copyFailed: 'Could not copy the recovery code.',
  saved: 'Your latest statistics are backed up.',
  saving: 'Backing up your statistics…',
  saveFailed: 'The backup could not be updated. It will retry when you are online.',
  restoreTitle: 'Restore on a new device',
  restorePlaceholder: 'Enter your recovery code',
  restore: 'Restore statistics',
  restoring: 'Restoring…',
  restored: 'Your statistics have been restored.',
  restoreFailed: 'Could not restore. Check the code and try again.',
  occupied: 'Restore before playing on this device. This protects results already saved here.',
  notNative: 'Backup and restore are available in the iPhone and Android app.',
};
const sv: BackupCopy = {
  title: 'Säkerhetskopiering',
  description: 'Spara din privata återställningskod. Den kan hämta statistiken om du installerar om appen eller byter telefon.',
  codeLabel: 'Din återställningskod',
  copy: 'Kopiera återställningskod',
  copied: 'Återställningskoden är kopierad.',
  copyFailed: 'Det gick inte att kopiera återställningskoden.',
  saved: 'Din senaste statistik är säkerhetskopierad.',
  saving: 'Statistiken säkerhetskopieras…',
  saveFailed: 'Kopian kunde inte uppdateras. Ett nytt försök görs när du är online.',
  restoreTitle: 'Återställ på en ny enhet',
  restorePlaceholder: 'Skriv din återställningskod',
  restore: 'Hämta statistik',
  restoring: 'Hämtar…',
  restored: 'Din statistik är återställd.',
  restoreFailed: 'Det gick inte att återställa. Kontrollera koden och försök igen.',
  occupied: 'Återställ innan du börjar spela på den här enheten, så skyddas resultaten som redan finns här.',
  notNative: 'Säkerhetskopiering och återställning finns i iPhone- och Android-appen.',
};
export function backupCopy(language: Language): BackupCopy {
  return language === 'sv' ? sv : en;
}
