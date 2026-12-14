import {type Save} from './ord/engine';
import {cachedFriends,friendsAction} from './friends';
import {monthlyBoard,currentMonth} from './ranking/monthly';
import {Capacitor} from '@capacitor/core';
import {appLanguage} from './i18n';
import {playerDisplayName} from './i18n/player-copy';
import {syncCloudBackup} from './ord/cloud-backup';
import {syncHuntResults} from './hunt/social';
import {syncMiniResults} from './mini/social';

// Failures leave the local ledger authoritative and are retried on reconnect.
export async function syncSocialResults(save:Save,day:string) {
  const results=await Promise.allSettled([
    cachedFriends().then(cached=>cached ? friendsAction('sync',{save,day}) : undefined),
    Capacitor.isNativePlatform() ? monthlyBoard(currentMonth(day),save,day,'join',playerDisplayName(save.settings,appLanguage())) : Promise.resolve(),
    Capacitor.isNativePlatform() ? syncCloudBackup(save) : Promise.resolve(),
    syncHuntResults(),
    syncMiniResults(),
  ]);
  return results.every(result=>result.status==='fulfilled');
}
