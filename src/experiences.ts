import {
  MEAL_OPTIONS,
  type GameState,
  type MealCategory,
  type MealChoiceId,
  type PhoneChoice,
  type PhoneScenarioId,
} from './engine';

export type { MealCategory, MealChoiceId, PhoneChoice, PhoneScenarioId } from './engine';

export type ExperienceState = Pick<GameState, 'day' | 'cart' | 'phoneDecisions' | 'businessRuns'>;

type MealOption = {
  id: MealChoiceId;
  category: MealCategory;
  name: string;
  detail: string;
  price: number;
  amount: string;
  unitPrice: string;
};

const categoryNames: Record<MealCategory, string> = {
  main: 'Fel principal',
  drink: 'Băutură',
  snack: 'Gustare',
};

// Presentation details enrich the engine-owned prices without duplicating them.
const mealPresentation: Record<MealChoiceId, Omit<MealOption, 'id' | 'category' | 'price'>> = {
  'main-standard': { name: 'Wrap cald', detail: 'O porție gata pregătită', amount: '1 porție', unitPrice: '22 lei / porție' },
  'main-budget': { name: 'Sandviș de acasă', detail: 'O porție pregătită atent', amount: '1 porție', unitPrice: '16 lei / porție' },
  'drink-standard': { name: 'Suc de fructe', detail: 'Sticlă mică', amount: '500 ml', unitPrice: '12 lei / litru' },
  'drink-budget': { name: 'Apă', detail: 'Sticlă mare', amount: '1 litru', unitPrice: '3 lei / litru' },
  'snack-standard': { name: 'Mix de nuci', detail: 'Pachet mic', amount: '100 g', unitPrice: '70 lei / kg' },
  'snack-budget': { name: 'Mix de nuci', detail: 'Pachet economic', amount: '200 g', unitPrice: '25 lei / kg' },
};

export const mealOptions: readonly MealOption[] = MEAL_OPTIONS.map((option) => ({
  ...option,
  ...mealPresentation[option.id],
}));

const bani = (value: number) => `${new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 2 }).format(value / 100)} lei`;

function selectedOption(state: ExperienceState, category: MealCategory) {
  const id = state.cart?.day === state.day ? state.cart.choices[category] : undefined;
  return mealOptions.find((option) => option.id === id);
}

export function renderShopping(state: ExperienceState): string {
  const selected = (['main', 'drink', 'snack'] as MealCategory[])
    .map((category) => selectedOption(state, category))
    .filter((option): option is MealOption => Boolean(option));
  const total = selected.reduce((sum, option) => sum + option.price, 0);
  const complete = selected.length === 3;

  return `<section class="experience shopping-experience" aria-labelledby="shopping-title">
    <header class="experience-heading">
      <span class="experience-kicker">Mini-joc de cumpărături</span>
      <h3 id="shopping-title">Construiește meniul de azi</h3>
      <p>Alege câte un produs din fiecare categorie. Compară atât prețul total, cât și prețul pe unitate înainte de plată.</p>
    </header>
    <div class="shopping-categories">
      ${(['main', 'drink', 'snack'] as MealCategory[]).map((category) => `<fieldset class="shopping-category">
        <legend>${categoryNames[category]}</legend>
        ${mealOptions.filter((option) => option.category === category).map((option) => {
          const active = selectedOption(state, category)?.id === option.id;
          return `<button class="shopping-option${active ? ' is-selected' : ''}" data-action="cart-choose" data-choice="${option.id}" aria-pressed="${active}">
            <span><strong>${option.name}</strong><small>${option.detail}</small></span>
            <span class="unit-price"><strong>${bani(option.price)} · ${option.amount}</strong><small>${option.unitPrice}</small></span>
          </button>`;
        }).join('')}
      </fieldset>`).join('')}
    </div>
    <div class="experience-total" aria-live="polite"><span>Coșul de azi · ${selected.length}/3 categorii</span><strong>${bani(total)}</strong></div>
    <div class="experience-actions">
      <button class="btn text-btn" data-action="cart-clear" ${selected.length ? '' : 'disabled'}>Golesc coșul</button>
      <button class="btn primary" data-action="cart-checkout" ${complete ? '' : 'disabled'}>Plătesc meniul</button>
    </div>
    <p class="fine">Nu există o alegere universală. Meniul trebuie să încapă în banii disponibili și să acopere hrana de azi.</p>
  </section>`;
}

type PhoneScenario = {
  id: PhoneScenarioId;
  contact: string;
  message: string;
  context: string;
  choices: Array<{ id: PhoneChoice; label: string; note: string; confirm?: boolean }>;
};

const phoneScenarios: readonly PhoneScenario[] = [
  {
    id: 'flash-sale',
    contact: 'UrbanStep · cont fictiv',
    message: 'Doar 8 minute! Adidașii sunt „−60%”. Apasă acum și plătește 89 lei.',
    context: 'Reducerea poate fi reală sau doar urgentă. Verifică prețul în alt loc și dacă produsul era oricum în plan.',
    choices: [
      { id: 'compare', label: 'Compar prețul și produsul', note: 'Verifici înainte să decizi.' },
      { id: 'decline', label: 'Închid oferta', note: 'Păstrezi banii pentru planul actual.' },
    ],
  },
  {
    id: 'subscription',
    contact: 'TuneBox · aplicație fictivă',
    message: 'Prima lună costă 1 leu. Apoi abonamentul se reînnoiește automat cu 35 lei/lună.',
    context: 'Prețul de început nu este costul complet. Contează reînnoirea, data plății și cum anulezi.',
    choices: [
      { id: 'compare', label: 'Citesc costul și anularea', note: 'Compari cu alte variante.' },
      { id: 'decline', label: 'Nu activez acum', note: 'Nu apare nicio plată.' },
      { id: 'confirm-subscription', label: 'Activez după confirmare', note: 'Confirmi explicit costul din simulare.', confirm: true },
    ],
  },
  {
    id: 'otp',
    contact: 'Mesaj de la „suport”',
    message: 'Pentru a-ți proteja contul, trimite-ne codul primit prin SMS. Este urgent.',
    context: 'Codul unic este o cheie temporară. O organizație legitimă nu îți cere să îl trimiți într-o conversație.',
    choices: [
      { id: 'verify-official', label: 'Verific în aplicația oficială', note: 'Folosești separat canalul oficial.' },
      { id: 'decline', label: 'Nu răspund și blochez', note: 'Nu divulgi codul.' },
      { id: 'share-code', label: 'Trimit codul', note: 'Atenție: codul poate permite accesul.' },
    ],
  },
] as const;

export function renderPhone(state: ExperienceState): string {
  const decisions = state.phoneDecisions ?? [];
  return `<section class="experience phone-experience" aria-labelledby="phone-title">
    <header class="experience-heading"><span class="experience-kicker">Telefonul din joc</span><h3 id="phone-title">Oprește-te înainte de a apăsa</h3><p>Conversații fictive, fără număr real, cont sau date personale.</p></header>
    <div class="phone-thread">
      ${phoneScenarios.map((scenario) => {
        const decided = [...decisions].reverse().find((decision) => decision.scenario === scenario.id);
        return `<article class="phone-scenario${decided ? ' is-decided' : ''}">
          <header><span class="phone-avatar" aria-hidden="true">${scenario.id === 'otp' ? '!' : scenario.id === 'subscription' ? '♪' : '%'}</span><div><strong>${scenario.contact}</strong><small>scenariu educațional</small></div></header>
          <div class="message-bubble">${scenario.message}</div>
          <p>${scenario.context}</p>
          ${decided ? `<div class="phone-result" role="status"><strong>Alegerea este salvată.</strong><span>${scenario.choices.find((choice) => choice.id === decided.choice)?.label ?? decided.choice}</span></div>` : `<div class="phone-choices">${scenario.choices.map((choice) => `<button class="btn ${choice.id === 'share-code' ? 'text-btn' : 'secondary'}" data-action="phone-choice" data-scenario="${scenario.id}" data-choice="${choice.id}"${choice.confirm ? ' data-confirm="true"' : ''}><span>${choice.label}</span><small>${choice.note}</small></button>`).join('')}</div>`}
        </article>`;
      }).join('')}
    </div>
    <p class="fine">Deciziile de aici nu acordă bani. Scopul este să recunoști costurile recurente, presiunea și cererile nesigure.</p>
  </section>`;
}

export type BusinessPreview = {
  quantity: 1 | 3 | 5;
  unitPrice: 500 | 700 | 900;
  sold: number;
  leftovers: number;
  materialCost: number;
  revenue: number;
  profit: number;
};

export function previewBusiness(quantity: 1 | 3 | 5, unitPrice: 500 | 700 | 900): BusinessPreview {
  const demand = unitPrice === 500 ? quantity : unitPrice === 700 ? Math.min(quantity, 3) : Math.min(quantity, 1);
  const materialCost = quantity * 300;
  const revenue = demand * unitPrice;
  return { quantity, unitPrice, sold: demand, leftovers: quantity - demand, materialCost, revenue, profit: revenue - materialCost };
}

export function renderBusiness(state: ExperienceState): string {
  const today = (state.businessRuns ?? []).find((run) => run.day === state.day);
  const quantities = [1, 3, 5] as const;
  const prices = [500, 700, 900] as const;

  return `<section class="experience business-experience" aria-labelledby="business-title">
    <header class="experience-heading business-heading">
      <span class="business-icon" aria-hidden="true"><svg viewBox="0 0 64 64" role="img"><circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" stroke-width="7" stroke-dasharray="7 5" stroke-linecap="round"/><circle cx="50" cy="18" r="6"/><path d="M48 12l2-6 2 6 6 2-6 2-2 6-2-6-6-2z"/></svg></span>
      <div><span class="experience-kicker">Mica afacere virtuală</span><h3 id="business-title">Brățări pentru târg</h3><p>Fiecare brățară te costă <strong>3 lei</strong> ca să o produci. Alege un plan și vezi cât ai putea câștiga.</p></div>
    </header>
    <aside class="business-rules" aria-label="Câți clienți cumpără la fiecare preț">
      <strong>Cererea de azi</strong>
      <div class="business-rule"><span><b>5 lei</b>Se vând toate</span><span><b>7 lei</b>Se vând cel mult 3</span><span><b>9 lei</b>Se vinde cel mult 1</span></div>
    </aside>
    ${today ? `<div class="business-result" role="status">
      <div class="business-result-heading"><span>Plan încheiat</span><h3>Rezultatul de azi</h3><p>Ai produs ${today.quantity} și ai vândut ${today.sold} ${today.sold === 1 ? 'brățară' : 'brățări'}.</p></div>
      <div class="business-numbers"><span>Produse<strong>${today.quantity}</strong></span><span>Vândute<strong>${today.sold}</strong></span><span>Rămase<strong>${today.leftovers}</strong></span></div>
      <div class="business-ledger"><span>Venit <strong>${bani(today.revenue)}</strong></span><span>Materiale <strong>−${bani(today.cost)}</strong></span><span>Profit <strong>${bani(today.profit)}</strong></span></div>
      <p class="business-equation">Profit = ${bani(today.revenue)} venit − ${bani(today.cost)} materiale = <strong>${bani(today.profit)}</strong></p>
      <p class="business-leftovers ${today.leftovers ? 'has-leftovers' : ''}">${today.leftovers ? `Ai rămas cu ${today.leftovers} ${today.leftovers === 1 ? 'brățară' : 'brățări'}. Materialele pentru ele au costat ${bani(today.leftovers * 300)} și au redus profitul.` : 'Ai vândut toate brățările produse. Niciun cost de materiale nu a rămas nevândut.'}</p>
    </div>` : `<div class="business-plans" aria-label="Planuri de producție și preț">
      ${quantities.map((quantity) => `<section class="business-plan-group" aria-labelledby="business-plan-${quantity}">
        <header><div><span>Produci</span><h4 id="business-plan-${quantity}">${quantity} ${quantity === 1 ? 'brățară' : 'brățări'}</h4></div><p>Cost materiale: <strong>${bani(quantity * 300)}</strong></p></header>
        <div class="business-grid">${prices.map((price) => {
          const preview = previewBusiness(quantity, price);
          return `<button class="business-option" data-action="business-run" data-quantity="${preview.quantity}" data-unit-price="${preview.unitPrice}">
            <span class="business-choice"><small>Preț pentru client</small><strong>${bani(preview.unitPrice)}</strong><small>pentru o brățară</small></span>
            <span class="business-outcome"><span>Vinzi ${preview.sold} din ${preview.quantity}</span><strong class="${preview.profit < 0 ? 'is-loss' : ''}">Profit ${bani(preview.profit)}</strong></span>
          </button>`;
        }).join('')}</div>
      </section>`).join('')}
    </div>`}
    <p class="fine business-fine"><strong>De reținut:</strong> venitul este suma încasată. Profitul este ce rămâne după ce scazi costul tuturor materialelor, inclusiv al brățărilor nevândute.</p>
  </section>`;
}
