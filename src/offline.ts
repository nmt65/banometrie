import './offline.css';

type OfflinePhase = 'checking'|'available'|'downloading'|'complete'|'cancelled'|'error'|'unavailable';

type OfflineMessage = {
  type: 'OFFLINE_STATUS'|'OFFLINE_PROGRESS'|'OFFLINE_COMPLETE'|'OFFLINE_CANCELLED'|'OFFLINE_ERROR';
  cached?: number;
  total?: number;
  cachedBytes?: number;
  totalBytes?: number;
  message?: string;
};

type ConnectionInfo = {saveData?: boolean; effectiveType?: string};

const state: {
  phase: OfflinePhase;
  cached: number;
  total: number;
  cachedBytes: number;
  totalBytes: number;
  detail: string;
  saveData: boolean;
  updateAvailable: boolean;
} = {
  phase: 'checking', cached: 0, total: 0, cachedBytes: 0, totalBytes: 0, detail: '', saveData: false, updateAvailable: false,
};

let root: Document|HTMLElement|undefined;
let registration: ServiceWorkerRegistration|undefined;
let initialized = false;
let reloadRequested = false;

export function formatOfflineBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  return `${new Intl.NumberFormat('ro-RO',{maximumFractionDigits:1}).format(bytes / 1_048_576)} MB`;
}

function supportReason(): string {
  if (!('serviceWorker' in navigator)) return 'Acest browser nu poate salva jocul complet pentru utilizare offline.';
  if (location.protocol === 'file:') return 'Deschide jocul din adresa instalată, nu direct dintr-un fișier, pentru a activa modul offline.';
  if (!window.isSecureContext) return 'Modul offline este disponibil doar printr-o conexiune sigură (HTTPS).';
  return '';
}

function statusCopy(): {title:string; body:string} {
  if (state.phase === 'unavailable') return {title:'Offline indisponibil',body:state.detail};
  if (state.phase === 'checking') return {title:'Verificăm spațiul offline',body:'Jocul de bază rămâne mic. Pachetul complet se descarcă doar la cererea ta.'};
  if (state.phase === 'downloading') return {title:'Se descarcă jocul complet',body:`${state.cached} din ${state.total} resurse · ${formatOfflineBytes(state.cachedBytes)} din aproximativ ${formatOfflineBytes(state.totalBytes)}`};
  if (state.phase === 'complete') return {title:'Jocul complet este disponibil offline',body:`Toate cele ${state.total} resurse sunt salvate pe acest dispozitiv.`};
  if (state.phase === 'cancelled') return {title:'Descărcare oprită',body:'Ce s-a descărcat rămâne salvat. Poți continua mai târziu.'};
  if (state.phase === 'error') return {title:'Descărcarea nu a fost finalizată',body:state.detail || 'Verifică legătura la internet și încearcă din nou.'};
  const remaining = Math.max(0,state.totalBytes-state.cachedBytes);
  return {title:state.cached?'Pachet offline început':'Descarcă jocul complet',body:state.cached?`${state.cached} din ${state.total} resurse sunt deja salvate. Mai sunt aproximativ ${formatOfflineBytes(remaining)}.`:`Aproximativ ${formatOfflineBytes(state.totalBytes)}. Include imaginile, vocile și toate locurile din joc.`};
}

export function renderOfflineSettings(): string {
  const copy=statusCopy();
  const progress=state.total?Math.min(100,Math.round(state.cached/state.total*100)):0;
  const canStart=!['checking','downloading','complete','unavailable'].includes(state.phase);
  return `<section class="offline-settings" data-offline-settings aria-live="polite"><div class="offline-heading"><span aria-hidden="true">↓</span><div><h3 data-offline-status tabindex="-1">${copy.title}</h3><p>${copy.body}</p></div></div>${state.updateAvailable?'<div class="offline-update" role="status"><p>O versiune nouă este pregătită. Jocul nu se reîncarcă în timp ce lucrezi.</p><button class="btn secondary" type="button" data-action="offline-update">Versiune nouă · Reîncarcă când ești gata</button></div>':''}${state.saveData&&state.phase!=='complete'?'<p class="offline-data-note">Economisirea datelor este activă. Nu pornim automat pachetul complet; descarcă-l doar prin Wi-Fi dacă dorești.</p>':''}${state.phase==='downloading'?`<div class="offline-progress"><progress max="100" value="${progress}">${progress}%</progress><span>${progress}%</span></div>`:''}<div class="offline-actions">${canStart?'<button class="btn secondary" type="button" data-action="offline-download">Descarcă pentru offline</button>':''}${state.phase==='downloading'?'<button class="btn text-btn" type="button" data-action="offline-cancel">Oprește descărcarea</button>':''}${state.phase==='complete'?'<span class="offline-done" role="status">✓ Pregătit pentru călătorii fără internet</span>':''}</div></section>`;
}

function refresh(): void {
  const current=root?.querySelector<HTMLElement>('[data-offline-settings]');
  if (!current) return;
  const active=document.activeElement as HTMLElement|null;
  const restoreFocus=!!active&&current.contains(active);
  const action=restoreFocus?active.closest<HTMLElement>('[data-action]')?.dataset.action:undefined;
  const holder=document.createElement('div');
  holder.innerHTML=renderOfflineSettings();
  const next=holder.firstElementChild as HTMLElement;
  current.replaceWith(next);
  if (restoreFocus) {
    const nextControl=action?next.querySelector<HTMLElement>(`[data-action="${action}"]`):null;
    (nextControl||next.querySelector<HTMLElement>('[data-offline-status]'))?.focus();
  }
}

function post(message: unknown): boolean {
  const worker=registration?.active || navigator.serviceWorker.controller;
  if (!worker) {
    state.phase='error';
    state.detail='Serviciul offline încă se pregătește. Încearcă din nou peste câteva secunde.';
    refresh();
    return false;
  }
  worker.postMessage(message);
  return true;
}

function receive(event: MessageEvent<OfflineMessage>): void {
  const data=event.data;
  if (!data || !data.type?.startsWith('OFFLINE_')) return;
  if (typeof data.cached==='number') state.cached=data.cached;
  if (typeof data.total==='number') state.total=data.total;
  if (typeof data.cachedBytes==='number') state.cachedBytes=data.cachedBytes;
  if (typeof data.totalBytes==='number') state.totalBytes=data.totalBytes;
  if (data.type==='OFFLINE_STATUS') state.phase=state.total>0&&state.cached>=state.total?'complete':'available';
  if (data.type==='OFFLINE_PROGRESS') state.phase='downloading';
  if (data.type==='OFFLINE_COMPLETE') state.phase='complete';
  if (data.type==='OFFLINE_CANCELLED') state.phase='cancelled';
  if (data.type==='OFFLINE_ERROR') {state.phase='error';state.detail=data.message||'';}
  refresh();
}

function click(event: Event): void {
  const target=(event.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!target || !root?.contains(target)) return;
  if (target.dataset.action==='offline-download') {
    event.preventDefault();
    event.stopImmediatePropagation();
    state.phase='downloading';
    refresh();
    post({type:'OFFLINE_DOWNLOAD'});
  } else if (target.dataset.action==='offline-cancel') {
    event.preventDefault();
    event.stopImmediatePropagation();
    post({type:'OFFLINE_CANCEL'});
  } else if (target.dataset.action==='offline-update') {
    event.preventDefault();
    event.stopImmediatePropagation();
    const waiting=registration?.waiting;
    if (!waiting) {state.updateAvailable=false;refresh();return;}
    reloadRequested=true;
    waiting.postMessage({type:'ACTIVATE_UPDATE'});
  }
}

export async function initOfflineSettings(host: Document|HTMLElement=document): Promise<void> {
  root=host;
  if (initialized) {refresh();return;}
  initialized=true;
  const connection=(navigator as Navigator & {connection?:ConnectionInfo}).connection;
  state.saveData=connection?.saveData===true;
  const reason=supportReason();
  if (reason) {state.phase='unavailable';state.detail=reason;refresh();return;}
  root.addEventListener('click',click,{capture:true});
  navigator.serviceWorker.addEventListener('message',receive);
  try {
    registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
    if (registration.waiting && navigator.serviceWorker.controller) state.updateAvailable=true;
    registration.addEventListener('updatefound',()=>{
      const installing=registration?.installing;
      installing?.addEventListener('statechange',()=>{
        if (installing.state==='installed'&&navigator.serviceWorker.controller) {
          state.updateAvailable=true;
          refresh();
        }
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if (reloadRequested) location.reload();
    });
    void registration.update().catch(()=>{});
    registration=await navigator.serviceWorker.ready;
    post({type:'OFFLINE_STATUS'});
  } catch {
    state.phase='unavailable';
    state.detail='Browserul nu a putut pregăti spațiul offline. Jocul online rămâne disponibil.';
    refresh();
  }
}
