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

export function installGuide(): string {
  if (isAppInstalled()) return '<p>Jocul este deja deschis ca aplicație.</p>';
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return `<section class="install-guide"><h3>Până Vineri, pe ecranul tău principal</h3><p>Deschizi jocul ca pe o aplicație, fără barele browserului. Nu ai nevoie de cont sau de App Store.</p>${ios
    ? '<ol class="install-steps"><li><strong>Deschide linkul în Safari.</strong><span>Dacă ești în alt browser, copiază adresa jocului în Safari.</span></li><li><strong>Apasă Distribuie.</strong><span>Butonul cu pătrat și săgeată în sus. Dacă este nevoie, apasă „Mai multe”.</span></li><li><strong>Alege „Adaugă pe ecranul principal”.</strong><span>Lasă activ „Deschide ca aplicație web”, dacă apare, apoi apasă „Adaugă”.</span></li></ol><p class="note">Pornește apoi jocul din noua pictogramă „Până Vineri” și ține telefonul pe orizontală.</p>'
    : '<ol class="install-steps"><li><strong>Deschide meniul browserului.</strong><span>De obicei, butonul cu trei puncte de lângă adresă.</span></li><li><strong>Alege „Instalează aplicația” sau „Adaugă pe ecranul principal”.</strong><span>Confirmă opțiunea afișată de browser.</span></li><li><strong>Deschide noua pictogramă „Până Vineri”.</strong><span>Poți continua să joci și din browser.</span></li></ol>'}<button class="btn primary" data-action="close">Continui în browser</button></section>`;
}
