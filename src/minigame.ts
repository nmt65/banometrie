export type SortGame = {
  index: number;
  correct: number;
  feedback: string | null;
  answered: boolean;
};

type SortCard = {
  title: string;
  description: string;
  kind: 'need' | 'want';
  icon: 'meal' | 'ticket' | 'jacket';
  correctFeedback: string;
  retryFeedback: string;
};

const cards: readonly SortCard[] = [
  {
    title: 'Masa pentru azi',
    description: 'Nu ai încă mâncarea planificată pentru ziua de azi și alegi un meniu potrivit bugetului.',
    kind: 'need',
    icon: 'meal',
    correctFeedback: 'Da. În acest context, masa de azi este o nevoie de bază. Meniul și prețul pot fi alese cu grijă.',
    retryFeedback: 'Aici este o nevoie: masa de azi susține sănătatea și activitățile zilnice. Poți compara variantele fără să renunți la nevoie.',
  },
  {
    title: 'Bilet la concert',
    description: 'Ai deja acoperite hrana și rezerva, iar concertul este o experiență pe care ți-o dorești.',
    kind: 'want',
    icon: 'ticket',
    correctFeedback: 'Da. Concertul este o dorință, nu ceva rău: îl poți include în plan dacă banii disponibili ajung.',
    retryFeedback: 'În această situație, biletul este o dorință. Dorințele au loc într-un buget; important este să nu înlocuiască nevoile fără un plan.',
  },
  {
    title: 'Geacă pentru vreme rece',
    description: 'Vine frigul, iar singura ta geacă nu mai poate fi purtată. Ai nevoie de una care să te protejeze.',
    kind: 'need',
    icon: 'jacket',
    correctFeedback: 'Da. Când nu ai o haină purtabilă pentru frig, înlocuirea ei este o nevoie. Modelul și prețul rămân alegeri.',
    retryFeedback: 'În contextul dat, geaca este o nevoie fiindcă nu există una purtabilă pentru vremea rece. O variantă scumpă sau de marcă poate rămâne o dorință.',
  },
];

export function createSortGame(): SortGame {
  return { index: 0, correct: 0, feedback: null, answered: false };
}

export function getSortCard(state: SortGame): {
  title: string;
  description: string;
  kind: 'need' | 'want';
  icon: 'meal' | 'ticket' | 'jacket';
} {
  const card = cards[state.index];
  if (!card) throw new RangeError('Mini-jocul este deja încheiat.');
  const { title, description, kind, icon } = card;
  return { title, description, kind, icon };
}

export function answerSort(state: SortGame, choice: 'need' | 'want'): SortGame {
  const card = cards[state.index];
  if (!card || state.answered) return { ...state };
  const isCorrect = choice === card.kind;
  return {
    ...state,
    correct: state.correct + Number(isCorrect),
    feedback: isCorrect ? card.correctFeedback : card.retryFeedback,
    answered: true,
  };
}

export function nextSort(state: SortGame): SortGame {
  if (!state.answered || isSortFinished(state)) return { ...state };
  return {
    index: state.index + 1,
    correct: state.correct,
    feedback: null,
    answered: false,
  };
}

export function isSortFinished(state: SortGame): boolean {
  return state.index >= cards.length;
}

function illustration(icon: SortCard['icon']): string {
  if (icon === 'meal') {
    return '<svg viewBox="0 0 160 120" role="img" aria-label="Farfurie cu o masă"><ellipse cx="80" cy="88" rx="58" ry="20" fill="#fff8e9" stroke="#8aa78f" stroke-width="4"/><path d="M40 80q40-42 80 0" fill="#eab879"/><path d="M48 80h64" stroke="#76a184" stroke-width="10" stroke-linecap="round"/><circle cx="68" cy="64" r="6" fill="#e77f73"/><circle cx="92" cy="60" r="6" fill="#f1d16f"/></svg>';
  }
  if (icon === 'ticket') {
    return '<svg viewBox="0 0 160 120" role="img" aria-label="Bilet la concert"><path d="M24 32h112v22q-18 8 0 16v22H24V70q18-8 0-16z" fill="#c9b8dc" stroke="#786c91" stroke-width="4"/><path d="M105 36v52" stroke="#fff8e9" stroke-width="3" stroke-dasharray="6 5"/><path d="M55 73q12-28 23 0V50m0 0 18-5v24" fill="none" stroke="#695779" stroke-width="6" stroke-linecap="round"/></svg>';
  }
  return '<svg viewBox="0 0 160 120" role="img" aria-label="Geacă pentru vreme rece"><path d="M52 25l28-10 28 10 27 34-21 13-10-14v48H56V58L46 72 25 59z" fill="#9db6c9" stroke="#667b91" stroke-width="4"/><path d="M52 25q28 27 56 0M80 42v62M59 72h17m8 0h17" fill="none" stroke="#f9efd9" stroke-width="4" stroke-linecap="round"/></svg>';
}

export function renderSortGame(state: SortGame): string {
  if (isSortFinished(state)) {
    return `<section class="sort-game sort-complete" aria-labelledby="sort-title">
      <div class="sort-progress" aria-label="3 din 3 situații parcurse"><span style="width:100%"></span></div>
      <h3 id="sort-title">Ai sortat toate situațiile</h3>
      <p>Ai identificat răspunsul așteptat în ${state.correct} din 3 contexte. Important este motivul alegerii, nu o etichetă perfectă pentru orice familie.</p>
      <button class="btn primary" data-action="sort-finish">Închei mini-jocul</button>
    </section>`;
  }

  const card = cards[state.index];
  const step = state.index + 1;
  return `<section class="sort-game" aria-labelledby="sort-title">
    <div class="sort-progress" aria-label="Situația ${step} din 3"><span style="width:${(step / cards.length) * 100}%"></span></div>
    <p class="sort-step">Situația ${step} din 3</p>
    <article class="sort-card">
      <div class="sort-illustration">${illustration(card.icon)}</div>
      <div><h3 id="sort-title">${card.title}</h3><p>${card.description}</p></div>
    </article>
    <fieldset ${state.answered ? 'disabled' : ''}>
      <legend>În situația aceasta, este mai ales…</legend>
      <div class="button-row">
        <button class="btn secondary" data-action="sort-answer" data-choice="need">O nevoie</button>
        <button class="btn secondary" data-action="sort-answer" data-choice="want">O dorință</button>
      </div>
    </fieldset>
    ${state.feedback ? `<div class="sort-feedback" role="status" aria-live="polite"><p>${state.feedback}</p></div><button class="btn primary" data-action="sort-next">${step === cards.length ? 'Văd rezultatul' : 'Următoarea situație'}</button>` : ''}
  </section>`;
}
