import { Capacitor } from '@capacitor/core';
import { cleanPlayerName, playerDisplayName } from './i18n/player-copy';
import type { Language } from './i18n/languages';
import type { Save, Settings } from './ord/engine';
import { currentMonth, monthlyBoard } from './ranking/monthly';

// Both name editors validate the same name before updating the device save.
export async function updatedPlayerSettings(save: Save, draft: string, day: string, language: Language): Promise<Settings> {
  const name = cleanPlayerName(draft);
  const { playerName: _, ...rest } = save.settings;
  const settings: Settings = name ? { ...rest, playerName: name } : rest;
  if (Capacitor.isNativePlatform()) {
    await monthlyBoard(currentMonth(day), { ...save, settings }, day, 'join', playerDisplayName(settings, language));
  }
  return settings;
}