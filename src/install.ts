import './install.css';

type InstallEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};
let pending: InstallEvent | null = null;
let installed = false;

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  pending = event as InstallEvent;
});
window.addEventListener('appinstalled', () => {
  installed = true;
  pending = null;
  document.querySelectorAll('[data-install-callout]').forEach(button => button.remove());
});

export function isAppInstalled(): boolean {
  return installed || matchMedia('(display-mode: standalone)').matches
    || matchMedia('(display-mode: fullscreen)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function installButton(extraClass = ''): string {
  return isAppInstalled() ? '' : `<button class="btn secondary ${extraClass}" data-action="install" data-install-callout>↓ Instalează aplicația</button>`;
}

export async function tryNativeInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!pending) return 'unavailable';
  const event = pending;
  pending = null;
  try {
    await event.prompt();
    return (await event.userChoice).outcome;
  } catch {
    return 'unavailable';
  }
}

const gameLink = 'https://banometrie.howeconomicsworks.com/';

export async function copyInstallLink(): Promise<boolean> {
  try { await navigator.clipboard.writeText(gameLink); return true; }
  catch { return false; }
}

export function installGuide(): string {
  if (isAppInstalled()) return '<p>Jocul este deja deschis ca aplicație.</p>';
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const chromeIOS = /CriOS/.test(navigator.userAgent);
  const android = /Android/.test(navigator.userAgent);
  const steps = ios
    ? `<ol class="install-steps"><li><strong>Apasă Distribuie în ${chromeIOS ? 'Chrome' : 'browser'}.</strong><span>Butonul cu pătrat și săgeată în sus, lângă adresa paginii sau în meniul browserului.</span></li><li><strong>Alege „Adaugă pe ecranul principal”.</strong><span>Lasă activ „Deschide ca aplicație web”, dacă apare, apoi apasă „Adaugă”.</span></li><li><strong>Deschide pictograma „Până Vineri”.</strong><span>Ține telefonul pe orizontală.</span></li></ol><p class="note">Nu vezi opțiunea? Deschide jocul în Safari și urmează aceiași pași. Telefonul cere confirmarea ta pentru instalare.</p><details class="install-safari"><summary>Deschid în Safari</summary><a class="btn secondary" href="x-safari-https://banometrie.howeconomicsworks.com/">Încearcă deschiderea în Safari</a><p>Dacă browserul nu deschide Safari, copiază linkul și lipește-l în bara de adrese din Safari.</p><button class="btn secondary" data-action="install-copy">Copiază linkul jocului</button><input aria-label="Linkul jocului pentru Safari" readonly value="${gameLink}"></details>`
    : `<ol class="install-steps"><li><strong>Deschide meniul browserului.</strong><span>${android ? 'În Chrome, apasă cele trei puncte de lângă adresă.' : 'De obicei, butonul cu trei puncte de lângă adresă.'}</span></li><li><strong>Alege „Instalează aplicația” sau „Adaugă pe ecranul principal”.</strong><span>Confirmă opțiunea afișată de browser.</span></li><li><strong>Deschide noua pictogramă „Până Vineri”.</strong><span>Poți continua să joci și din browser.</span></li></ol>`;
  return `<section class="install-guide"><h3>Până Vineri, pe ecranul tău principal</h3><p>Deschizi jocul ca pe o aplicație, fără barele browserului. Nu ai nevoie de cont sau de App Store.</p>${steps}<button class="btn primary" data-action="close">Continui în browser</button></section>`;
}

export function dismissInstallWelcome(): void {
  try { localStorage.setItem('pv-install-offer-dismissed','1'); } catch {}
}

export function installWelcome(): string {
  if (isAppInstalled()) return '';
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if (!ios&&!/Android/.test(navigator.userAgent)) return '';
  try { if(localStorage.getItem('pv-install-offer-dismissed')==='1') return ''; } catch {}
  return `<aside class="install-welcome" data-install-callout aria-label="Instalarea aplicației"><img src="./icon-logo-v4-192.png" alt="" width="48" height="48"><div><strong>Până Vineri, pe ecranul principal</strong><p>${ios?'În Safari: Distribuie ↑ → Adaugă pe ecranul principal.':'Instalezi jocul și îl deschizi din propria pictogramă.'}</p>${ios?'':'<button class="btn primary" data-action="install">Instalează</button>'}</div><button data-action="install-dismiss" aria-label="Închide oferta de instalare">×</button></aside>`;
}
