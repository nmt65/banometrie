import { available, type GameState } from './engine';
import { renderPhone } from './experiences';
import { ONLINE_PRODUCTS, quoteRide, type PlaceId, type RideProvider } from './transport';

export type PhoneScreen = 'home' | 'messages' | 'rides' | 'shop' | 'safety' | 'expenses';

export type Invite = {
  id: string;
  day: number;
  friend: string;
  text: string;
  destination?: PlaceId;
};

type InviteReply = 'join' | 'later';
type PhoneMemory = { read: string[]; replies: Record<string, InviteReply> };

const memoryKey = (sessionKey: string) => `pana-vineri:phone:${sessionKey}`;
const money = (value: number) => new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 2 }).format(value / 100) + ' lei';
const esc = (value: unknown) => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);

const placeNames: Record<PlaceId, string> = {
  home: 'Acasă',
  school: 'Școală',
  market: 'Magazin',
  clothes: 'Haine',
  bank: 'Bancă',
  cinema: 'Cinema',
};

const icon = (name: string) => `<span class="phone-app-icon phone-app-icon--${name}" aria-hidden="true"></span>`;

function readMemory(sessionKey: string): PhoneMemory {
  if (typeof localStorage === 'undefined') return { read: [], replies: {} };
  try {
    const parsed = JSON.parse(localStorage.getItem(memoryKey(sessionKey)) || '{}') as Partial<PhoneMemory>;
    return {
      read: Array.isArray(parsed.read) ? parsed.read.filter(item => typeof item === 'string') : [],
      replies: parsed.replies && typeof parsed.replies === 'object' ? parsed.replies as Record<string, InviteReply> : {},
    };
  } catch {
    return { read: [], replies: {} };
  }
}

function writeMemory(sessionKey: string, memory: PhoneMemory) {
  if (typeof localStorage === 'undefined') return;
  try { localStorage.setItem(memoryKey(sessionKey), JSON.stringify(memory)); } catch { /* storage can be unavailable */ }
}

const inviteTemplates: ReadonlyArray<Omit<Invite, 'id' | 'day'>> = [
  { friend: 'Matei', text: 'Hei! Mergem la film după școală? Putem verifica întâi cât ne costă drumul și biletul.', destination: 'cinema' },
  { friend: 'Daria', text: 'Vrei să ne uităm prin magazinul de haine? Nu trebuie să cumpărăm nimic.', destination: 'clothes' },
  { friend: 'Luca', text: 'Mă ajuți să compar două gustări la magazin? Eu încerc să rămân în buget.', destination: 'market' },
  { friend: 'Mara', text: 'Facem o sesiune scurtă de învățat? Ne vedem la școală.', destination: 'school' },
  { friend: 'Matei', text: 'Am găsit un film bun. Îl trecem pe listă pentru când ne permite bugetul?', destination: 'cinema' },
  { friend: 'Daria', text: 'Mergem până la magazin? Vreau doar să compar prețurile.', destination: 'market' },
];

/** Returns the fictional invitations visible on the current in-game day. */
export function dailyInvites(game: GameState): Invite[] {
  const seed = Math.max(1, game.day) + game.week * 11;
  const count = seed % 3 === 0 ? 2 : 1;
  return Array.from({ length: count }, (_, index) => {
    const template = inviteTemplates[(seed * 3 + index * 2) % inviteTemplates.length];
    return { ...template, id: `invite-${game.day}-${index}-${template.friend.toLocaleLowerCase('ro')}`, day: game.day };
  });
}

export function markInviteRead(sessionKey: string, id: string) {
  const memory = readMemory(sessionKey);
  if (!memory.read.includes(id)) memory.read.push(id);
  writeMemory(sessionKey, memory);
}

export function unreadInvites(game: GameState, sessionKey: string): Invite[] {
  const read = new Set(readMemory(sessionKey).read);
  return dailyInvites(game).filter(invite => !read.has(invite.id));
}

export function markInviteReply(sessionKey: string, id: string, reply: InviteReply) {
  const memory = readMemory(sessionKey);
  if (!memory.read.includes(id)) memory.read.push(id);
  memory.replies[id] = reply;
  writeMemory(sessionKey, memory);
}

export function nextNotification(game: GameState, sessionKey: string): Invite | null {
  return unreadInvites(game, sessionKey)[0] ?? null;
}

export function phoneButton(game: GameState, sessionKey: string): string {
  const unread = unreadInvites(game, sessionKey).length;
  return `<button class="phone-dock-button" data-action="phone-app" data-app="home" aria-label="Telefonul meu${unread ? `, ${unread} ${unread === 1 ? 'mesaj nou' : 'mesaje noi'}` : ''}">
    <span class="phone-dock-button__speaker" aria-hidden="true"></span>
    <span class="phone-dock-button__screen">${icon('messages')}</span>
    ${unread ? `<span class="phone-badge" aria-hidden="true">${unread}</span>` : ''}
  </button>`;
}

const appButton = (screen: PhoneScreen, label: string, iconName: string, meta = '') =>
  `<button class="phone-app" data-action="phone-app" data-app="${screen}">${icon(iconName)}<span><strong>${label}</strong>${meta ? `<small>${meta}</small>` : ''}</span></button>`;

function homeScreen(game: GameState, sessionKey: string): string {
  const invites = dailyInvites(game);
  const notification = nextNotification(game, sessionKey);
  return `<div class="phone-home">
    ${notification ? `<button class="phone-notification" data-action="phone-chat" data-id="${esc(notification.id)}"><span class="phone-avatar">${esc(notification.friend[0])}</span><span><strong>${esc(notification.friend)}</strong><small>${esc(notification.text)}</small></span></button>` : `<div class="phone-caught-up"><span>✓</span><p><strong>Ești la zi.</strong><br>Mesajele de azi au fost citite.</p></div>`}
    <div class="phone-app-grid">
      ${appButton('messages', 'Mesaje', 'messages', `${invites.length} azi`)}
      ${appButton('rides', 'Bolt / Uber', 'rides', 'Compară curse')}
      ${appButton('shop', 'Online', 'shop', 'Cumpără atent')}
      ${appButton('expenses', 'Cheltuieli', 'expenses', 'Istoricul meu')}
      ${appButton('safety', 'Siguranță', 'safety', 'Scenarii')}
    </div>
  </div>`;
}

function messagesScreen(game: GameState, sessionKey: string, detail?: string): string {
  const invites = dailyInvites(game);
  const selected = invites.find(invite => invite.id === detail);
  const memory = readMemory(sessionKey);
  if (selected) {
    const reply = memory.replies[selected.id];
    return `<section class="phone-chat" aria-label="Conversație fictivă cu ${esc(selected.friend)}">
      <button class="phone-back" data-action="phone-app" data-app="messages">‹ Mesaje</button>
      <header><span class="phone-avatar">${esc(selected.friend[0])}</span><span><strong>${esc(selected.friend)}</strong><small>prieten din joc</small></span></header>
      <div class="phone-bubble">${esc(selected.text)}</div>
      ${reply ? `<p class="phone-reply-saved">${reply === 'join' ? 'Ai răspuns: „Vin și eu”.' : 'Ai răspuns: „Poate mai târziu”.'}</p>` : `<div class="phone-replies">
        <button data-action="phone-reply" data-id="${esc(selected.id)}" data-reply="join"${selected.destination ? ` data-place="${selected.destination}"` : ''}>Vin și eu</button>
        <button data-action="phone-reply" data-id="${esc(selected.id)}" data-reply="later">Poate mai târziu</button>
      </div>`}
      <p class="phone-fine">Conversație generată în joc. Răspunsul nu trimite nimic în afara dispozitivului.</p>
    </section>`;
  }
  return `<section class="phone-message-list" aria-label="Mesajele mele">
    <h3>Mesaje de azi</h3>
    ${invites.map(invite => `<button class="phone-thread-row${memory.read.includes(invite.id) ? '' : ' is-unread'}" data-action="phone-chat" data-id="${esc(invite.id)}"><span class="phone-avatar">${esc(invite.friend[0])}</span><span><strong>${esc(invite.friend)}</strong><small>${esc(invite.text)}</small></span><time>azi</time></button>`).join('')}
    <p class="phone-fine">Prietenii și mesajele sunt fictive și rămân în aventura ta.</p>
  </section>`;
}

function ridesScreen(): string {
  const destinations = (Object.keys(placeNames) as PlaceId[]).filter(place => place !== 'home');
  return `<section class="phone-rides"><h3>Unde mergi?</h3><p>Alege destinația, apoi compară prețurile înainte să confirmi.</p><div class="phone-place-grid">${destinations.map(place => `<button data-action="ride-destination" data-place="${place}"><span class="phone-place-pin" aria-hidden="true"></span><strong>${placeNames[place]}</strong></button>`).join('')}</div></section>`;
}

function shopScreen(game: GameState): string {
  return `<section class="phone-shop"><h3>Cumpărături online</h3><p>Produsele sunt fictive. Vezi efectul asupra banilor disponibili înainte de confirmare.</p><div class="phone-product-list">${ONLINE_PRODUCTS.map(product => `<article><span class="phone-product-art phone-app-icon phone-app-icon--shop" aria-hidden="true"></span><span><strong>${esc(product.name)}</strong><small>${esc(product.description)}</small><em>${product.frequency === 'once' ? 'o singură dată' : 'o dată pe săptămână'}</em></span><span class="phone-product-buy"><b>${money(product.price)}</b><button data-action="online-review" data-product="${esc(product.id)}"${game.onlineOrders.some(order=>order.product===product.id&&(product.frequency==='once'||order.week===game.week))?' disabled':''}>${game.onlineOrders.some(order=>order.product===product.id&&(product.frequency==='once'||order.week===game.week))?'Cumpărat':'Verifică'}</button></span></article>`).join('')}</div><p class="phone-available">Disponibil după nevoi și rezervă <strong>${money(available(game))}</strong></p></section>`;
}

function expensesScreen(game: GameState): string {
  const entries = game.history.filter(entry => ['transport', 'online', 'phone'].includes(entry.kind)).slice().reverse();
  return `<section class="phone-expenses"><header><span>Cheltuieli digitale</span><strong>${money(entries.reduce((sum, entry) => sum + Math.min(0, entry.amount), 0) * -1)}</strong></header>${entries.length ? `<ol>${entries.map(entry => `<li><span><strong>${esc(entry.label)}</strong><small>Ziua ${entry.day}</small></span><b>${entry.amount > 0 ? '+' : ''}${money(entry.amount)}</b></li>`).join('')}</ol>` : '<div class="phone-empty"><span>0</span><p>Încă nu ai curse sau cumpărături online.</p></div>'}<p class="phone-fine">Aici apar doar acțiunile confirmate. Vizualizarea unui preț nu cheltuie bani.</p></section>`;
}

function screenContent(game: GameState, screen: PhoneScreen, sessionKey: string, detail?: string): string {
  if (screen === 'messages') return messagesScreen(game, sessionKey, detail);
  if (screen === 'rides') return ridesScreen();
  if (screen === 'shop') return shopScreen(game);
  if (screen === 'safety') return `<div class="phone-safety">${renderPhone(game)}</div>`;
  if (screen === 'expenses') return expensesScreen(game);
  return homeScreen(game, sessionKey);
}

export function renderPhoneDevice(game: GameState, screen: PhoneScreen, sessionKey: string, detail?: string, contentOverride?: string): string {
  const unread = unreadInvites(game, sessionKey).length;
  const completedToday = Number(game.schoolDays.includes(game.day)) + Number(game.fedDays.includes(game.day)) + Number(game.claimed.includes(`chore:${game.day}`));
  const clock = ['08:00', '11:00', '15:00', '18:00'][completedToday] ?? '18:00';
  return `<section class="phone-device phone-device--${screen}${contentOverride === undefined ? '' : ' phone-device--decision'}" aria-label="Telefonul meu virtual">
    <div class="phone-status"><time>${clock}</time><span class="phone-status__indicators" aria-hidden="true"><i></i><i></i><i></i></span></div>
    <header class="phone-device__header"><button data-action="phone-app" data-app="home" aria-label="Ecranul principal"><span aria-hidden="true">PV</span></button><strong>${screen === 'home' ? 'Până Vineri' : screen === 'messages' ? 'Mesaje' : screen === 'rides' ? 'Curse' : screen === 'shop' ? 'Online' : screen === 'safety' ? 'Siguranță' : 'Cheltuieli'}</strong></header>
    <div class="phone-device__content phone-device__content--${screen}${contentOverride === undefined ? '' : ' phone-device__content--decision'}">${contentOverride ?? screenContent(game, screen, sessionKey, detail)}</div>
    <nav class="phone-tabs" aria-label="Aplicații telefon">${(['home', 'messages', 'rides', 'shop', 'expenses'] as PhoneScreen[]).map(item => `<button data-action="phone-app" data-app="${item}" class="${screen === item ? 'is-active' : ''}" aria-label="${item === 'home' ? 'Acasă' : item === 'messages' ? 'Mesaje' : item === 'rides' ? 'Curse' : item === 'shop' ? 'Online' : 'Cheltuieli'}">${icon(item === 'home' ? 'home' : item)}${item === 'messages' && unread ? `<i>${unread}</i>` : ''}</button>`).join('')}</nav>
    <div class="phone-home-indicator" aria-hidden="true"></div>
  </section>`;
}

export function renderRideOffer(game: GameState, to: PlaceId): string {
  const pickup = (game as GameState & { currentPlace?: PlaceId }).currentPlace ?? 'home';
  const offers = (['bolt', 'uber'] as RideProvider[]).map(provider => ({ provider, price: quoteRide(pickup, to, provider) }));
  return `<section class="ride-offer" aria-label="Compară ofertele de cursă"><div class="ride-route"><span><i></i>${esc(placeNames[pickup])}</span><b></b><span><i></i>${esc(placeNames[to])}</span></div><p>Tarife fictive, plătite doar la confirmare. Poți merge și pe jos, gratuit.</p><div class="ride-provider-list">${offers.map(({ provider, price }) => {
    const canPay = price !== null && available(game) >= price;
    const providerName = provider === 'bolt' ? 'Bolt' : 'Uber';
    const priceLabel = price === null ? 'Indisponibil' : money(price);
    return `<button data-action="ride-confirm" data-place="${to}" data-provider="${provider}"${canPay ? ` aria-label="Confirmă ${providerName}, cost ${priceLabel}"` : ' disabled'}><span class="ride-provider ride-provider--${provider}">${provider === 'bolt' ? 'B' : 'U'}</span><span><strong>${providerName}</strong><small>${canPay ? `Confirmă cursa · cost ${priceLabel}` : 'Cursa nu poate fi confirmată'}</small></span><b><small>Cost</small>${priceLabel}</b></button>`;
  }).join('')}</div>${offers.every(({ price }) => price === null || available(game) < price) ? '<p class="ride-warning">Nu ai suficienți bani disponibili după nevoi și rezervă.</p>' : ''}<button class="phone-decision-back" data-action="phone-app" data-app="rides">‹ Înapoi la curse</button></section>`;
}
