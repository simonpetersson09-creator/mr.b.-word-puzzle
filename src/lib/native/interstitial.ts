import { Capacitor } from '@capacitor/core';
import { readAdConsentChoices, type AdConsentChoices } from './ad-consent';
import { AD_LOAD_TIMEOUT, AD_REQUEST_TIMEOUT, presentPreparedAd, withDeadline } from './ad-presentation';
import { privacyOptionsRequired } from './privacy-status';
import { androidAdUnit } from './android-config';
import { recordAdDisplay, startAdDisplayLog } from './ad-display-log';
import { recordAdDiagnostic, startAdDiagnostics } from './ad-diagnostics';
import { adFailureReason, type AdDiagnosticReason, type AdDiagnosticSink } from './ad-diagnostic-policy';

export const AD_TTL = 45 * 60 * 1000;
export interface AdAdapter { consent(): Promise<boolean>; prepare(): Promise<void>; show(roundId?: string): Promise<void>; discard?(): Promise<void> }
export function createDailyAds(adapter: AdAdapter, clock = Date.now, diagnostic: AdDiagnosticSink = () => {}) {
  let eligible=false, prepared: {roundId:string;at:number} | null=null;
  let eligibilityReason: AdDiagnosticReason = 'not_eligible';
  const failures = new Map<string, AdDiagnosticReason>();
  const report: AdDiagnosticSink = (round,event,reason='none') => { try { diagnostic(round,event,reason); } catch { /* Never block play. */ } };
  let pending: Promise<void> | null=null, pendingRound: string | null=null, generation=0;
  const consumed=new Set<string>();
  return {
    async initialize() { const owner=generation; try { const allowed=await adapter.consent();if(owner===generation) { eligible=allowed; eligibilityReason='not_eligible'; }return allowed && owner===generation; } catch { if(owner===generation){eligible=false;eligibilityReason='consent_error';}return false; } },
    preload(roundId:string,guesses:number) {
      if(!eligible || guesses<1 || consumed.has(roundId) || pendingRound===roundId) return;
      if(prepared?.roundId===roundId && clock()-prepared.at<AD_TTL)return;
      const owner=generation;
      failures.delete(roundId); report(roundId,'load_started');
      pendingRound=roundId;prepared=null;
      const work=(async()=>{
        if(adapter.discard) await withDeadline(adapter.discard(),AD_REQUEST_TIMEOUT);
        if(owner!==generation || consumed.has(roundId))return;
        await withDeadline(adapter.prepare(),AD_LOAD_TIMEOUT);
        if(owner===generation && pendingRound===roundId && !consumed.has(roundId)){prepared={roundId,at:clock()};report(roundId,'loaded');}
      })().catch(async(error:unknown)=>{if(owner===generation && pendingRound===roundId){const reason=adFailureReason(error,Capacitor.getPlatform());failures.set(roundId,reason);report(roundId,'load_failed',reason);prepared=null;if(adapter.discard)await withDeadline(adapter.discard(),AD_REQUEST_TIMEOUT).catch(()=>{});}}).finally(()=>{if(owner===generation && pendingRound===roundId)pendingRound=null;});
      pending=work;
    },
    async afterResult(roundId:string,finished:boolean) {
      if(!finished || consumed.has(roundId))return;
      consumed.add(roundId);
      const inventory=prepared;prepared=null;
      if(!eligible){report(roundId,'skipped',eligibilityReason);return;}
      if(inventory?.roundId!==roundId){report(roundId,'skipped',failures.get(roundId) ?? (pendingRound===roundId ? 'loading' : inventory ? 'wrong_round' : 'not_ready'));return;}
      if(clock()-inventory.at>=AD_TTL){report(roundId,'skipped','expired');return;}
      report(roundId,'show_requested');
      try { await adapter.show(roundId); } catch(error:unknown) { report(roundId,'show_failed',adFailureReason(error)); }
    },
    /** Reuse ready inventory prepared for another unconsumed round of the same game, so one preload serves whichever exit comes first. */
    retarget(from:string,to:string){if(prepared?.roundId===from && !consumed.has(to)){prepared={...prepared,roundId:to};report(to,'loaded');}},
    settled:()=>pending ?? Promise.resolve(),
    invalidate() { generation++;eligible=false;eligibilityReason='consent_changed';prepared=null;pendingRound=null; },
  };
}

type AdModule=typeof import('@capacitor-community/admob');
type NativeSafety={
  discardWordPuzzleInterstitial(): Promise<void>;
  getWordPuzzleInterstitialState(): Promise<{showing:boolean}>;
  showInterstitial(options?:{deadline:number}): Promise<void>;
  getConsentEligibility(): Promise<{canRequestAds:boolean;privacyOptionsRequirementStatus?:string}>;
};
let module: AdModule | null=null;
let fullscreenBusy=false, privacyChanging=false;
let allowAutomaticPrompts=false;
export const isAdFlowBusy=()=>fullscreenBusy || privacyChanging;
const testAds=import.meta.env.DEV;
export const ORD_IOS_APP_ID='ca-app-pub-7448540924654868~2156468939';
export const ORD_IOS_INTERSTITIAL_ID='ca-app-pub-7448540924654868/9979118636';
const iosUnit=testAds?'ca-app-pub-3940256099942544/4411468910':ORD_IOS_INTERSTITIAL_ID;
const androidTestAds=testAds || import.meta.env['VITE_MRB_ANDROID_ADS_RELEASE']!=='true';
const androidUnit=androidAdUnit(androidTestAds,import.meta.env['VITE_MRB_ANDROID_ADMOB_APP_ID'],import.meta.env['VITE_MRB_ANDROID_ADMOB_INTERSTITIAL_ID']);
const useTestAds=()=>Capacitor.getPlatform()==='android' ? androidTestAds : testAds;
const adUnit=()=>Capacitor.getPlatform()==='android' ? androidUnit : iosUnit;
export const nativeAdsEnabled=()=>['ios','android'].includes(Capacitor.getPlatform()) && Capacitor.isPluginAvailable('AdMob') && Boolean(adUnit());
let privacyRequired=false;
export const needsAdPrivacyOptions=()=>privacyRequired;
const safety=()=>module?.AdMob as (AdModule['AdMob'] & NativeSafety) | undefined;
async function discardInventory() { const native=safety();if(native)await withDeadline(native.discardWordPuzzleInterstitial(),AD_REQUEST_TIMEOUT); }
async function nativeDialog<T>(work:()=>Promise<T>):Promise<T> { fullscreenBusy=true;try{return await work();}finally{fullscreenBusy=false;} }
const adapter:AdAdapter={
  async consent() {
    if(!nativeAdsEnabled())return false;
    module=await import('@capacitor-community/admob');
    const mod=module;
    let canRequest=false;
    try {
      let info=await withDeadline(mod.AdMob.requestConsentInfo(),AD_REQUEST_TIMEOUT);
      if(info.status===mod.AdmobConsentStatus.REQUIRED) {
        if(!allowAutomaticPrompts || !info.isConsentFormAvailable) {privacyRequired=true;return false;}
        info=await nativeDialog(()=>mod.AdMob.showConsentForm());
      }
      privacyRequired=privacyOptionsRequired(info.privacyOptionsRequirementStatus,privacyRequired);canRequest=info.canRequestAds;
    } catch {
      privacyRequired=true;
      // Read persisted UMP eligibility; never infer consent from a failed refresh.
      const info=await withDeadline(safety()?.getConsentEligibility() ?? Promise.reject(new Error('reader_missing')),AD_REQUEST_TIMEOUT).catch(()=>({canRequestAds:false,privacyOptionsRequirementStatus:'UNKNOWN'}));
      privacyRequired=privacyOptionsRequired(info.privacyOptionsRequirementStatus,privacyRequired);canRequest=info.canRequestAds;
    }
    // Apple review requires the ATT prompt to be reachable on first launch, independent of the UMP outcome.
    if(Capacitor.getPlatform()==='ios') {
      const tracking=await withDeadline(mod.AdMob.trackingAuthorizationStatus(),AD_REQUEST_TIMEOUT).catch(()=>({status:'unknown'}));
      if(tracking.status==='notDetermined' && !allowAutomaticPrompts)return false;
      if(tracking.status==='notDetermined') await nativeDialog(()=>mod.AdMob.requestTrackingAuthorization()).catch(()=>undefined);
    }
    if(!canRequest)return false;
    await withDeadline(mod.AdMob.initialize({initializeForTesting:useTestAds()}),AD_REQUEST_TIMEOUT);
    return true;
  },
  async prepare(){const unit=adUnit();if(!module || !unit)throw new Error('unavailable');await module.AdMob.prepareInterstitial({adId:unit,isTesting:useTestAds()});},
  discard:discardInventory,
  async show(roundId){
    const mod=module,native=safety();if(!mod || !native || privacyChanging){if(roundId)recordAdDiagnostic(roundId,'skipped',privacyChanging?'consent_changed':'unavailable',useTestAds());return;}
    await nativeDialog(()=>presentPreparedAd({
      listen:(event,cb)=>{
        if(event==='shown')return mod.AdMob.addListener(mod.InterstitialAdPluginEvents.Showed,cb);
        if(event==='dismissed')return mod.AdMob.addListener(mod.InterstitialAdPluginEvents.Dismissed,cb);
        return mod.AdMob.addListener(mod.InterstitialAdPluginEvents.FailedToShow,cb);
      },
      show:deadline=>native.showInterstitial({deadline}),
      isShowing:async()=>(await native.getWordPuzzleInterstitialState()).showing,
      discard:discardInventory,
    }, () => { if (roundId) { recordAdDisplay(roundId, useTestAds()); recordAdDiagnostic(roundId,'shown','none',useTestAds()); } },
    (event,error) => { if(roundId)recordAdDiagnostic(roundId,event,event==='dismissed'?'none':adFailureReason(error),useTestAds()); }));
  },
};
export const dailyAds=createDailyAds(adapter,Date.now,(round,event,reason='none')=>recordAdDiagnostic(round,event,reason,useTestAds()));
let initialization:Promise<void>|null=null;
let initialized=false;
export function initializeAds(options: {allowPrompts?: boolean} = {}): Promise<void> {
  startAdDisplayLog();
  startAdDiagnostics();
  if(initialized)return Promise.resolve();
  // A quiet startup/settings refresh must never swallow the later milestone request.
  if(initialization) {
    if(options.allowPrompts && !allowAutomaticPrompts)return initialization.then(()=>initializeAds(options));
    return initialization;
  }
  allowAutomaticPrompts=options.allowPrompts===true;
  initialization=dailyAds.initialize().then(ok=>{initialized=ok;}).finally(()=>{initialization=null;allowAutomaticPrompts=false;});
  return initialization;
}
export async function getAdConsentChoices():Promise<AdConsentChoices>{
  if(!module || !nativeAdsEnabled())return readAdConsentChoices(undefined,undefined);
  try {
    const reader=module.AdMob as typeof module.AdMob & {getStoredConsentChoices():Promise<{status:string;purposeConsents:string}>};
    const saved=await withDeadline(reader.getStoredConsentChoices(),5000);
    return readAdConsentChoices(saved.status,saved.purposeConsents);
  }catch{return readAdConsentChoices(undefined,undefined);}
}
export async function showAdPrivacyOptions(){
  if(!module || !privacyRequired || privacyChanging || fullscreenBusy || initialization)return false;
  privacyChanging=true;dailyAds.invalidate();initialized=false;
  try {
    const mod=module;
    await discardInventory();
    try {
      await nativeDialog(()=>mod.AdMob.showPrivacyOptionsForm());
    }catch(formError) {
      // Match Chess: a stale cached form can recover after one UMP refresh.
      const info=await withDeadline(mod.AdMob.requestConsentInfo(),AD_REQUEST_TIMEOUT);
      privacyRequired=privacyOptionsRequired(info.privacyOptionsRequirementStatus,privacyRequired);
      if(info.privacyOptionsRequirementStatus==='REQUIRED')await nativeDialog(()=>mod.AdMob.showPrivacyOptionsForm());
      else if(info.isConsentFormAvailable && info.status===mod.AdmobConsentStatus.REQUIRED)await nativeDialog(()=>mod.AdMob.showConsentForm());
      else throw formError;
    }
    await discardInventory();await initializeAds();return true;
  }catch{ return false; }
  finally {privacyChanging=false;}
}
