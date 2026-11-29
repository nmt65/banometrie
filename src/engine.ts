import {
  ONLINE_PRODUCTS,
  PLACE_NAMES,
  isPlaceId,
  quoteRide,
  type OnlineProductId,
  type PlaceId,
  type RideProvider,
} from "./transport";

export type Profile = {
  nickname: string;
  grade: string;
  goal: string;
  skin: string;
  hair: string;
  shirt: string;
  style: number;
  accessory: string;
};
export type BuyItem =
  | "jacket"
  | "sneakers"
  | "headphones"
  | "concert"
  | "cinema";
export type MealCategory = "main" | "drink" | "snack";
export type MealChoiceId =
  | "main-standard"
  | "main-budget"
  | "drink-standard"
  | "drink-budget"
  | "snack-standard"
  | "snack-budget";
export type PhoneScenarioId = "flash-sale" | "subscription" | "otp";
export type PhoneChoice =
  | "decline"
  | "compare"
  | "confirm-subscription"
  | "share-code"
  | "verify-official";
export type HistoryEntry = {
  day: number;
  label: string;
  amount: number;
  kind: string;
  transferredAmount?: number;
};

export type HistoryEntryPresentation = {
  label: string;
  category: string;
  displayAmount: number;
  internalTransfer: boolean;
};
export type DecisionRecord = {
  id: string;
  day: number;
  kind:
    | "purchase"
    | "defer"
    | "phone"
    | "business"
    | "emergency"
    | "food"
    | "transport"
    | "online";
  choice: string;
  amount: number;
  alternativeIds: string[];
};
export type RideReceipt = {
  id: string;
  day: number;
  from: PlaceId;
  to: PlaceId;
  provider: RideProvider;
  price: number;
};
export type OnlineOrder = {
  id: string;
  day: number;
  week: number;
  product: OnlineProductId;
  price: number;
};
export type DeferredPurchase = {
  id: string;
  item: BuyItem;
  quotedPrice: number;
  deferredDay: number;
  revisitDay: number;
  status: "waiting" | "bought" | "kept" | "cancelled";
  resolvedDay: number | null;
};
export type PhoneDecision = {
  id: string;
  scenario: PhoneScenarioId;
  day: number;
  choice: PhoneChoice;
  cost: number;
  explanation: string;
};
export type BusinessRun = {
  id: string;
  day: number;
  quantity: 1 | 3 | 5;
  unitPrice: 500 | 700 | 900;
  materialUnitCost: 300;
  demand: number;
  sold: number;
  leftovers: number;
  cost: number;
  revenue: number;
  profit: number;
};
export type WeeklyReport = {
  id: string;
  week: number;
  fromDay: number;
  toDay: number;
  closingBalance: number;
  needs: number;
  reserve: number;
  available: number;
  depositPrincipal: number;
  income: number;
  spending: number;
  decisionIds: string[];
  historyLength: number;
  decisionLength: number;
};
export type DirectWhatIf = {
  reportId: string;
  decisionId: string;
  alternate: "skip" | BuyItem;
  originalCost: number;
  alternateCost: number;
  balanceDifference: number;
  note: string;
};

export const BUY_ITEMS: Readonly<
  Record<BuyItem, { label: string; price: number }>
> = {
  jacket: { label: "Geacă", price: 25_000 },
  sneakers: { label: "Adidași", price: 7_000 },
  headphones: { label: "Căști", price: 4_500 },
  concert: { label: "Bilet la concert", price: 9_000 },
  cinema: { label: "Bilet la cinema", price: 2_500 },
};
export const MEAL_OPTIONS: readonly {
  id: MealChoiceId;
  category: MealCategory;
  label: string;
  price: number;
}[] = [
  {
    id: "main-standard",
    category: "main",
    label: "Fel principal",
    price: 2200,
  },
  {
    id: "main-budget",
    category: "main",
    label: "Fel principal economic",
    price: 1600,
  },
  { id: "drink-standard", category: "drink", label: "Băutură", price: 600 },
  { id: "drink-budget", category: "drink", label: "Apă", price: 300 },
  { id: "snack-standard", category: "snack", label: "Gustare", price: 700 },
  {
    id: "snack-budget",
    category: "snack",
    label: "Gustare economică",
    price: 500,
  },
] as const;
export const itemPrice = (item: BuyItem) => BUY_ITEMS[item].price;
export const itemLabel = (item: BuyItem) => BUY_ITEMS[item].label;

export type GameState = {
  version: 2;
  profile: Profile;
  day: number;
  mode: "story" | "free";
  balance: number;
  needs: number;
  reserve: number;
  xp: number;
  started: boolean;
  finished: boolean;
  claimed: string[];
  inventory: string[];
  fedDays: number[];
  schoolDays: number[];
  schoolGrades: { day: number; grade: number; subject?: string }[];
  history: HistoryEntry[];
  emergency: string | null;
  deposit: {
    principal: number;
    openedDay: number;
    maturesDay: number;
    interestBps: number;
  } | null;
  rules: { emergencyDay: 3 | 5 };
  week: number;
  reports: WeeklyReport[];
  cart: { day: number; choices: Partial<Record<MealCategory, MealChoiceId>> };
  deferredPurchases: DeferredPurchase[];
  phoneDecisions: PhoneDecision[];
  businessRuns: BusinessRun[];
  decisions: DecisionRecord[];
  currentPlace: PlaceId;
  rides: RideReceipt[];
  onlineOrders: OnlineOrder[];
};
export type Action =
  | { type: "start" }
  | { type: "school"; grade?: number; subject?: string }
  | { type: "chore" }
  | { type: "surprise" }
  | { type: "food"; option: "standard" | "budget" }
  | { type: "buy"; item: BuyItem }
  | { type: "reserve"; amount: number }
  | { type: "emergency"; choice: "reserve" | "available" | "repair" }
  | { type: "openDeposit"; amount: number }
  | { type: "closeDeposit" }
  | { type: "recovery" }
  | { type: "endDay" }
  | { type: "freePlay" }
  | { type: "cartChoose"; choice: MealChoiceId }
  | { type: "cartClear" }
  | { type: "cartCheckout" }
  | { type: "deferPurchase"; item: BuyItem }
  | { type: "revisitPurchase"; id: string; choice: "buy" | "keep" | "cancel" }
  | {
      type: "phone";
      scenario: PhoneScenarioId;
      choice: PhoneChoice;
      confirm?: true;
    }
  | { type: "business"; quantity: 1 | 3 | 5; unitPrice: 500 | 700 | 900 }
  | { type: "ride"; to: PlaceId; provider: RideProvider }
  | { type: "arrivePlace"; place: PlaceId }
  | { type: "onlineBuy"; product: string };
export type ActionResult = { state: GameState; ok: boolean; message: string };
export type DayRequirement = {
  id: "school" | "food" | "emergency";
  message: string;
};

const INITIAL_BALANCE = 30_000,
  INITIAL_NEEDS = 20_000,
  INITIAL_RESERVE = 2_000,
  DAILY_NEEDS = 4_000,
  EMERGENCY_COST = 3_000;
export const PARENT_GRADE_BONUS = 500;
export const PARENT_GRADE_MIN = 8;
export const SCHOOL_SUBJECTS = [
  "Matematică",
  "Geografie",
  "Istorie",
  "Educație financiară",
  "Siguranță online",
] as const;
const VALID_SCHOOL_SUBJECTS = new Set<string>(SCHOOL_SUBJECTS);
const VALID_ITEMS = new Set(Object.keys(BUY_ITEMS));
const EMERGENCY_CHOICES = new Set(["reserve", "available", "repair"]);
const MEALS = new Map(MEAL_OPTIONS.map((o) => [o.id, o]));
const ONLINE_PRODUCT_MAP = new Map(
  ONLINE_PRODUCTS.map((product) => [product.id, product]),
);
const VALID_DECISION_KINDS = new Set<DecisionRecord["kind"]>([
  "purchase",
  "defer",
  "phone",
  "business",
  "emergency",
  "food",
  "transport",
  "online",
]);
const VALID_KINDS = new Set([
  "budget",
  "reward",
  "food",
  "purchase",
  "reserve",
  "emergency",
  "recovery",
  "deposit",
  "phone",
  "business",
  "transport",
  "online",
]);
function cleanProfile(p: Profile): Profile {
  const c = (v: unknown, f: string, m = 80) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, m) : f;
  return {
    nickname: c(p?.nickname, "Jucător", 20),
    grade: c(p?.grade, "V–VIII"),
    goal: c(p?.goal, "rezervă"),
    skin: c(p?.skin, "#D69A72"),
    hair: c(p?.hair, "#4B2E2A"),
    shirt: c(p?.shirt, "#70CDB4"),
    style:
      Number.isSafeInteger(p?.style) && p.style >= 0 && p.style <= 100
        ? p.style
        : 0,
    accessory: c(p?.accessory, "none"),
  };
}
function empty(p: Profile, emergencyDay: 3 | 5 = 5): GameState {
  return {
    version: 2,
    profile: cleanProfile(p),
    day: 1,
    mode: "story",
    balance: 0,
    needs: 0,
    reserve: 0,
    xp: 0,
    started: false,
    finished: false,
    claimed: [],
    inventory: [],
    fedDays: [],
    schoolDays: [],
    schoolGrades: [],
    history: [],
    emergency: null,
    deposit: null,
    rules: { emergencyDay },
    week: 1,
    reports: [],
    cart: { day: 1, choices: {} },
    deferredPurchases: [],
    phoneDecisions: [],
    businessRuns: [],
    decisions: [],
    currentPlace: "home",
    rides: [],
    onlineOrders: [],
  };
}
export function createGame(p: Profile) {
  return empty(p);
}
export function available(s: GameState) {
  return s.balance - s.needs - s.reserve;
}
export function getDayRequirements(s: GameState): DayRequirement[] {
  if (!s.started || s.finished) return [];
  const requirements: DayRequirement[] = [];
  if (s.mode === "story" && !s.schoolDays.includes(s.day))
    requirements.push({
      id: "school",
      message: "Finalizează misiunea de la școală.",
    });
  if (!s.fedDays.includes(s.day))
    requirements.push({
      id: "food",
      message: "Asigură hrana pentru ziua de azi.",
    });
  if (
    s.mode === "story" &&
    s.day === s.rules.emergencyDay &&
    s.emergency === null
  )
    requirements.push({
      id: "emergency",
      message: "Rezolvă urgența ghiozdanului.",
    });
  return requirements;
}
const clone = (s: GameState): GameState => structuredClone(s);
const yes = (state: GameState, message: string): ActionResult => ({
  state,
  ok: true,
  message,
});
const no = (state: GameState, message: string): ActionResult => ({
  state,
  ok: false,
  message,
});
function record(s: GameState, label: string, amount: number, kind: string) {
  s.history.push({ day: s.day, label, amount, kind });
}

export function reserveTransferAmount(entry: HistoryEntry): number | null {
  if (entry.kind !== "reserve" || entry.amount !== 0) return null;
  if (entry.transferredAmount !== undefined) {
    if (!Number.isSafeInteger(entry.transferredAmount) || entry.transferredAmount === 0)
      return null;
    const expectedLabel = entry.transferredAmount > 0
      ? "Alocare în rezervă"
      : "Eliberare din rezervă";
    return entry.label === expectedLabel ? entry.transferredAmount : null;
  }
  const legacy = /^Transfer (în|din) rezervă: ([1-9]\d*)$/.exec(entry.label);
  if (!legacy) return null;
  const amount = Number(legacy[2]);
  if (!Number.isSafeInteger(amount)) return null;
  return legacy[1] === "în" ? amount : -amount;
}

export function historyCategoryLabel(kind: string): string {
  const labels: Record<string, string> = {
    budget: "Buget",
    reserve: "Transfer intern",
    reward: "Recompensă",
    purchase: "Cumpărătură",
    food: "Hrană",
    transport: "Transport",
    online: "Cumpărătură online",
    business: "Atelier",
    emergency: "Situație neprevăzută",
    deposit: "Depozit",
    recovery: "Recuperare",
  };
  return labels[kind] ?? "Activitate";
}

export function formatHistoryEntry(entry: HistoryEntry): HistoryEntryPresentation {
  const transfer = reserveTransferAmount(entry);
  if (transfer !== null) {
    return {
      label: transfer > 0 ? "Alocare în rezervă" : "Eliberare din rezervă",
      category: historyCategoryLabel(entry.kind),
      displayAmount: Math.abs(transfer),
      internalTransfer: true,
    };
  }
  return {
    label: entry.label,
    category: historyCategoryLabel(entry.kind),
    displayAmount: entry.amount,
    internalTransfer: false,
  };
}

export const historyEntryPresentation = formatHistoryEntry;
function decide(
  s: GameState,
  kind: DecisionRecord["kind"],
  choice: string,
  amount: number,
  alternativeIds: string[] = [],
) {
  const id = `${kind}:${s.day}:${s.decisions.length + 1}`;
  s.decisions.push({ id, day: s.day, kind, choice, amount, alternativeIds });
  return id;
}
function inactive(s: GameState) {
  return !s.started
    ? "Primește mai întâi bugetul familiei virtuale."
    : s.finished
      ? "Episodul s-a încheiat. Poți continua în modul liber."
      : null;
}
function buy(n: GameState, item: BuyItem) {
  const price = itemPrice(item);
  n.balance -= price;
  n.inventory.push(item);
  n.claimed.push(`buy:${item}`);
  record(n, itemLabel(item), -price, "purchase");
  decide(n, "purchase", item, price, [
    "skip",
    ...Object.keys(BUY_ITEMS).filter((x) => x !== item),
  ]);
}
function weekReport(s: GameState): WeeklyReport {
  const week = Math.ceil(s.day / 5),
    previous = s.reports.at(-1),
    h0 = previous?.historyLength ?? 0,
    d0 = previous?.decisionLength ?? 0,
    entries = s.history.slice(h0);
  const { income, spending } = reportTotals(s.history.slice(0, h0), entries);
  return {
    id: `week:${week}`,
    week,
    fromDay: (week - 1) * 5 + 1,
    toDay: week * 5,
    closingBalance: s.balance,
    needs: s.needs,
    reserve: s.reserve,
    available: available(s),
    depositPrincipal: s.deposit?.principal ?? 0,
    income,
    spending,
    decisionIds: s.decisions.slice(d0).map((d) => d.id),
    historyLength: s.history.length,
    decisionLength: s.decisions.length,
  };
}
function weeklyAllocation(s: GameState) {
  s.balance += INITIAL_BALANCE;
  s.needs += INITIAL_NEEDS;
  record(s, "Alocare fictivă pentru noua săptămână", INITIAL_BALANCE, "budget");
}

function reportTotals(before: HistoryEntry[], entries: HistoryEntry[]) {
  let principal: number | null = null;
  for (const entry of before) {
    if (entry.kind === "deposit")
      principal = entry.amount < 0 ? -entry.amount : null;
  }
  let income = 0,
    spending = 0;
  for (const entry of entries) {
    if (entry.kind === "deposit") {
      if (entry.amount < 0) principal = -entry.amount;
      else if (principal !== null) {
        income += Math.max(0, entry.amount - principal);
        principal = null;
      }
    } else if (
      entry.amount > 0 &&
      ["budget", "reward", "business"].includes(entry.kind)
    )
      income += entry.amount;
    else if (
      entry.amount < 0 &&
      [
        "food",
        "purchase",
        "emergency",
        "phone",
        "business",
        "transport",
        "online",
      ].includes(entry.kind)
    )
      spending += -entry.amount;
  }
  return { income, spending };
}

export function previewPurchase(s: GameState, item: BuyItem) {
  if (!VALID_ITEMS.has(item))
    return {
      ok: false,
      price: 0,
      availableBefore: available(s),
      availableAfter: available(s),
      needs: s.needs,
      reserve: s.reserve,
      reason: "Produs necunoscut.",
    };
  const price = itemPrice(item),
    before = available(s),
    owned = s.inventory.includes(item);
  return {
    ok: !owned && before >= price,
    price,
    availableBefore: before,
    availableAfter: before - price,
    needs: s.needs,
    reserve: s.reserve,
    reason: owned
      ? "Produsul a fost deja cumpărat."
      : before < price
        ? "Banii disponibili nu ajung; nevoile și rezerva rămân protejate."
        : "",
  };
}
export function compareDecision(
  s: GameState,
  reportId: string,
  decisionId: string,
  alternate: "skip" | BuyItem,
): DirectWhatIf | null {
  if (alternate !== "skip" && !VALID_ITEMS.has(alternate)) return null;
  const r = s.reports.find((x) => x.id === reportId);
  if (!r) return null;
  const d = s.decisions
    .slice(0, r.decisionLength)
    .find((x) => x.id === decisionId && x.kind === "purchase");
  if (!d || !VALID_ITEMS.has(d.choice)) return null;
  const originalCost = d.amount,
    alternateCost = alternate === "skip" ? 0 : itemPrice(alternate);
  return {
    reportId,
    decisionId,
    alternate,
    originalCost,
    alternateCost,
    balanceDifference: originalCost - alternateCost,
    note: "Comparația schimbă doar costul direct al cumpărăturii, nu reface restul aventurii.",
  };
}

export function applyAction(state: GameState, action: Action): ActionResult {
  if (
    !action ||
    typeof action !== "object" ||
    typeof (action as any).type !== "string"
  )
    return no(state, "Acțiunea nu este recunoscută de motorul jocului.");
  if (action.type === "start") {
    if (state.started) return no(state, "Bugetul inițial a fost deja primit.");
    const n = clone(state);
    n.started = true;
    n.balance = INITIAL_BALANCE;
    n.needs = INITIAL_NEEDS;
    n.reserve = INITIAL_RESERVE;
    n.claimed.push("start");
    record(n, "Bugetul familiei virtuale", INITIAL_BALANCE, "budget");
    return yes(n, "Ai primit bugetul fictiv pentru săptămână.");
  }
  if (action.type === "freePlay") {
    if (!state.started || state.mode !== "story" || !state.finished)
      return no(state, "Modul liber devine disponibil după episod.");
    const n = clone(state);
    n.mode = "free";
    n.finished = false;
    n.day = 6;
    n.week = 2;
    n.cart = { day: 6, choices: {} };
    n.currentPlace = "home";
    weeklyAllocation(n);
    return yes(n, "A început o nouă săptămână virtuală.");
  }
  if (action.type === "closeDeposit") {
    if (!state.started) return no(state, "Primește bugetul mai întâi.");
    if (!state.deposit) return no(state, "Nu există un depozit activ.");
    const matured = state.day >= state.deposit.maturesDay,
      interest = matured ? Math.floor(state.deposit.principal / 100) : 0,
      payout = state.deposit.principal + interest;
    if (!Number.isSafeInteger(state.balance + payout))
      return no(state, "Suma nu poate fi procesată.");
    const n = clone(state);
    n.balance += payout;
    n.deposit = null;
    record(
      n,
      matured
        ? "Depozit ajuns la termen · principal și dobândă"
        : "Depozit închis anticipat · fără dobândă",
      payout,
      "deposit",
    );
    return yes(
      n,
      matured
        ? "Principalul și dobânda au revenit."
        : "Principalul a revenit fără dobândă.",
    );
  }
  const blocked = inactive(state);
  if (blocked) return no(state, blocked);
  switch (action.type) {
    case "ride": {
      const price = quoteRide(
        state.currentPlace,
        action.to,
        action.provider,
      );
      if (price === null)
        return no(state, "Cursa fictivă nu este disponibilă pentru această rută.");
      if (available(state) < price)
        return no(state, "Cursa ar folosi banii pentru nevoi sau rezervă.");
      const n = clone(state);
      const from = n.currentPlace;
      const id = `ride:${n.day}:${n.rides.length + 1}`;
      n.balance -= price;
      n.currentPlace = action.to;
      n.rides.push({
        id,
        day: n.day,
        from,
        to: action.to,
        provider: action.provider,
        price,
      });
      const providerName = action.provider === "bolt" ? "Bolt" : "Uber";
      record(
        n,
        `Transport fictiv · ${providerName} · ${PLACE_NAMES[from]} → ${PLACE_NAMES[action.to]}`,
        -price,
        "transport",
      );
      decide(
        n,
        "transport",
        `${action.provider}:${from}:${action.to}`,
        price,
      );
      return yes(n, `Cursa fictivă ${providerName} a fost plătită.`);
    }
    case "arrivePlace": {
      if (!isPlaceId(action.place))
        return no(state, "Locul nu există în oraș.");
      const n = clone(state);
      n.currentPlace = action.place;
      return yes(n, `Ai ajuns la ${PLACE_NAMES[action.place]}.`);
    }
    case "onlineBuy": {
      const product = ONLINE_PRODUCT_MAP.get(action.product as OnlineProductId);
      if (!product) return no(state, "Produsul online nu există.");
      const alreadyBought = state.onlineOrders.some(
        (order) =>
          order.product === product.id &&
          (product.frequency === "once" || order.week === state.week),
      );
      if (alreadyBought)
        return no(
          state,
          product.frequency === "once"
            ? "Produsul a fost deja cumpărat."
            : "Produsul este disponibil o singură dată pe săptămână.",
        );
      if (available(state) < product.price)
        return no(state, "Cumpărătura ar folosi banii protejați.");
      const n = clone(state);
      const id = `online:${product.id}:${n.day}:${n.onlineOrders.length + 1}`;
      n.balance -= product.price;
      n.onlineOrders.push({
        id,
        day: n.day,
        week: n.week,
        product: product.id,
        price: product.price,
      });
      record(
        n,
        `Cumpărătură online fictivă · ${product.name}`,
        -product.price,
        "online",
      );
      decide(n, "online", product.id, product.price);
      return yes(n, `${product.name} a fost cumpărat(ă) în simulare.`);
    }
    case "school": {
      if (
        action.grade !== undefined &&
        (!Number.isInteger(action.grade) || action.grade < 1 || action.grade > 10)
      )
        return no(state, "Nota trebuie să fie un număr întreg între 1 și 10.");
      if (
        action.subject !== undefined &&
        (typeof action.subject !== "string" ||
          !VALID_SCHOOL_SUBJECTS.has(action.subject))
      )
        return no(state, "Materia școlară nu este validă.");
      if (action.subject !== undefined && action.grade === undefined)
        return no(state, "Materia poate fi înregistrată doar împreună cu nota.");
      const c = `school:${state.day}`;
      if (state.claimed.includes(c))
        return no(state, "Misiunea școlară a fost deja finalizată azi.");
      const n = clone(state);
      n.balance += 300;
      n.xp += 20;
      n.claimed.push(c);
      n.schoolDays.push(n.day);
      record(n, "Misiune școlară", 300, "reward");
      if (action.grade !== undefined) {
        n.schoolGrades.push({
          day: n.day,
          grade: action.grade,
          ...(action.subject !== undefined ? { subject: action.subject } : {}),
        });
        if (action.grade >= PARENT_GRADE_MIN) {
          n.balance += PARENT_GRADE_BONUS;
          record(
            n,
            `Recompensă părinți · nota ${action.grade}`,
            PARENT_GRADE_BONUS,
            "reward",
          );
        }
      }
      return yes(
        n,
        action.grade !== undefined && action.grade >= PARENT_GRADE_MIN
          ? "Ai primit 3 lei pentru misiune și 5 lei de la părinți."
          : "Ai primit 3 lei în simulare.",
      );
    }
    case "chore":
    case "surprise": {
      const c = `${action.type}:${state.day}`;
      if (state.claimed.includes(c))
        return no(state, "Recompensa a fost deja încasată.");
      const n = clone(state);
      n.balance += 200;
      n.xp += 10;
      n.claimed.push(c);
      record(
        n,
        action.type === "chore" ? "Sarcină casnică" : "Întrebare surpriză",
        200,
        "reward",
      );
      return yes(n, "Ai primit 2 lei în simulare.");
    }
    case "food": {
      if (action.option !== "standard" && action.option !== "budget")
        return no(state, "Opțiune invalidă.");
      const c = `food:${state.day}`,
        cost = action.option === "standard" ? 4000 : 3000;
      if (state.claimed.includes(c))
        return no(state, "Hrana este deja asigurată.");
      if (state.needs < DAILY_NEEDS)
        return no(state, "Nu există hrană planificată.");
      if (state.balance - state.reserve < cost)
        return no(state, "Banii neprotejați nu ajung.");
      const n = clone(state);
      n.balance -= cost;
      n.needs -= DAILY_NEEDS;
      n.claimed.push(c);
      n.fedDays.push(n.day);
      record(
        n,
        action.option === "standard" ? "Hrană standard" : "Hrană economică",
        -cost,
        "food",
      );
      decide(n, "food", action.option, cost);
      return yes(n, "Hrana zilei este asigurată.");
    }
    case "cartChoose": {
      const meal = MEALS.get(action.choice);
      if (!meal) return no(state, "Opțiunea nu există.");
      const n = clone(state);
      if (n.cart.day !== n.day) n.cart = { day: n.day, choices: {} };
      n.cart.choices[meal.category] = meal.id;
      return yes(n, "Coșul a fost actualizat.");
    }
    case "cartClear": {
      const n = clone(state);
      n.cart = { day: n.day, choices: {} };
      return yes(n, "Coșul a fost golit.");
    }
    case "cartCheckout": {
      if (state.claimed.includes(`food:${state.day}`))
        return no(state, "Hrana este deja asigurată.");
      const ids = Object.values(state.cart.choices);
      if (state.cart.day !== state.day || ids.length !== 3)
        return no(state, "Alege toate cele trei categorii.");
      const opts = ids.map((id) => MEALS.get(id!));
      if (
        opts.some((x) => !x) ||
        new Set(opts.map((x) => x!.category)).size !== 3
      )
        return no(state, "Coș invalid.");
      const cost = opts.reduce((a, x) => a + x!.price, 0);
      if (state.needs < DAILY_NEEDS || state.balance - state.reserve < cost)
        return no(state, "Coșul afectează sumele protejate.");
      const n = clone(state);
      n.balance -= cost;
      n.needs -= DAILY_NEEDS;
      n.claimed.push(`food:${n.day}`);
      n.fedDays.push(n.day);
      record(n, "Coș alimentar complet", -cost, "food");
      decide(n, "food", ids.sort().join("+"), cost);
      n.cart = { day: n.day, choices: {} };
      return yes(n, "Coș plătit atomic.");
    }
    case "buy": {
      if (!VALID_ITEMS.has(action.item)) return no(state, "Produs inexistent.");
      const p = previewPurchase(state, action.item);
      if (!p.ok) return no(state, p.reason);
      const n = clone(state);
      buy(n, action.item);
      return yes(n, `${itemLabel(action.item)} a fost cumpărat.`);
    }
    case "deferPurchase": {
      if (!VALID_ITEMS.has(action.item)) return no(state, "Produs inexistent.");
      if (
        state.deferredPurchases.some(
          (x) =>
            x.item === action.item &&
            (x.status === "waiting" || x.status === "kept"),
        )
      )
        return no(state, "Produsul este deja amânat.");
      const n = clone(state),
        id = `defer:${action.item}:${n.day}`;
      n.deferredPurchases.push({
        id,
        item: action.item,
        quotedPrice: itemPrice(action.item),
        deferredDay: n.day,
        revisitDay: n.day + 1,
        status: "waiting",
        resolvedDay: null,
      });
      decide(n, "defer", action.item, 0);
      return yes(n, "Dorința revine mâine în joc.");
    }
    case "revisitPurchase": {
      const i = state.deferredPurchases.findIndex((x) => x.id === action.id);
      if (i < 0) return no(state, "Alegerea nu există.");
      const old = state.deferredPurchases[i];
      if (old.status === "bought" || old.status === "cancelled")
        return no(state, "Alegerea este închisă.");
      const n = clone(state),
        entry = n.deferredPurchases[i];
      if (action.choice === "keep") {
        entry.status = "kept";
        entry.revisitDay = n.day + 1;
        return yes(n, "Ai păstrat alegerea pentru mâine.");
      }
      if (action.choice === "cancel") {
        entry.status = "cancelled";
        entry.resolvedDay = n.day;
        return yes(n, "Ai renunțat fără cheltuială.");
      }
      const p = previewPurchase(n, entry.item);
      if (!p.ok) return no(state, p.reason);
      buy(n, entry.item);
      entry.status = "bought";
      entry.resolvedDay = n.day;
      return yes(n, "Cumpărătură confirmată.");
    }
    case "reserve": {
      if (!Number.isSafeInteger(action.amount) || action.amount === 0)
        return no(state, "Transferul trebuie să fie întreg și nenul.");
      if (action.amount > 0 && available(state) < action.amount)
        return no(state, "Disponibil insuficient.");
      if (action.amount < 0 && state.reserve < -action.amount)
        return no(state, "Rezervă insuficientă.");
      const n = clone(state);
      n.reserve += action.amount;
      n.history.push({
        day: n.day,
        label: action.amount > 0 ? "Alocare în rezervă" : "Eliberare din rezervă",
        amount: 0,
        kind: "reserve",
        transferredAmount: action.amount,
      });
      return yes(n, "Rezerva a fost actualizată.");
    }
    case "openDeposit": {
      if (!Number.isSafeInteger(action.amount) || action.amount < 1000)
        return no(state, "Depozitul minim este 10 lei.");
      if (state.deposit) return no(state, "Există deja un depozit.");
      if (available(state) < action.amount)
        return no(state, "Poți depune doar disponibilul.");
      const n = clone(state);
      n.balance -= action.amount;
      n.deposit = {
        principal: action.amount,
        openedDay: n.day,
        maturesDay: n.day + 2,
        interestBps: 100,
      };
      record(
        n,
        "Depozit deschis · 2 zile · 1% fictiv",
        -action.amount,
        "deposit",
      );
      return yes(n, "Depozitul fictiv a fost deschis.");
    }
    case "emergency": {
      if (!EMERGENCY_CHOICES.has(action.choice))
        return no(state, "Soluție invalidă.");
      if (state.mode !== "story" || state.day !== state.rules.emergencyDay)
        return no(state, `Urgența apare în ziua ${state.rules.emergencyDay}.`);
      if (state.emergency !== null)
        return no(state, "Urgența a fost rezolvată.");
      const n = clone(state);
      if (action.choice === "repair") {
        n.emergency = "repair";
        n.claimed.push(`emergency:${n.rules.emergencyDay}`);
        record(n, "Reparație proprie a ghiozdanului", 0, "emergency");
        decide(n, "emergency", "repair", 0);
        return yes(n, "Reparație fără cost.");
      }
      if (action.choice === "available") {
        if (available(state) < EMERGENCY_COST)
          return no(state, "Disponibil insuficient.");
        n.balance -= EMERGENCY_COST;
      } else {
        const from = Math.min(state.reserve, EMERGENCY_COST),
          rest = EMERGENCY_COST - from;
        if (available(state) < rest)
          return no(state, "Rezerva și disponibilul nu ajung.");
        n.reserve -= from;
        n.balance -= EMERGENCY_COST;
      }
      n.emergency = action.choice;
      n.claimed.push(`emergency:${n.rules.emergencyDay}`);
      record(
        n,
        action.choice === "reserve"
          ? "Ghiozdan: rezervă și disponibil"
          : "Ghiozdan: bani disponibili",
        -EMERGENCY_COST,
        "emergency",
      );
      decide(n, "emergency", action.choice, EMERGENCY_COST);
      return yes(n, "Ghiozdan reparat.");
    }
    case "phone": {
      const allowed: Record<PhoneScenarioId, PhoneChoice[]> = {
        "flash-sale": ["decline", "compare"],
        subscription: ["decline", "compare", "confirm-subscription"],
        otp: ["decline", "share-code", "verify-official"],
      };
      if (!allowed[action.scenario]?.includes(action.choice))
        return no(state, "Alegere invalidă.");
      if (state.phoneDecisions.some((x) => x.scenario === action.scenario))
        return no(state, "Scenariul a fost deja rezolvat.");
      const cost = action.choice === "confirm-subscription" ? 3900 : 0;
      if (cost && action.confirm !== true)
        return no(state, "Abonamentul cere confirmare explicită.");
      if (cost > available(state))
        return no(state, "Abonamentul afectează banii protejați.");
      const explanation =
        action.scenario === "otp"
          ? "Codurile OTP nu se comunică; verifică sursa oficială."
          : action.choice === "compare"
            ? "Ai comparat costul total."
            : "Decizie simulată, fără recompensă monetară.";
      const n = clone(state),
        id = `phone:${action.scenario}:${n.day}`;
      n.balance -= cost;
      n.phoneDecisions.push({
        id,
        scenario: action.scenario,
        day: n.day,
        choice: action.choice,
        cost,
        explanation,
      });
      record(n, `Telefon fictiv: ${action.scenario}`, -cost, "phone");
      decide(n, "phone", `${action.scenario}:${action.choice}`, cost);
      return yes(n, explanation);
    }
    case "business": {
      if (
        ![1, 3, 5].includes(action.quantity) ||
        ![500, 700, 900].includes(action.unitPrice)
      )
        return no(state, "Cantitate sau preț invalid.");
      if (state.businessRuns.some((x) => x.day === state.day))
        return no(state, "O singură rulare pe zi.");
      const cost = action.quantity * 300;
      if (available(state) < cost)
        return no(state, "Materialele afectează banii protejați.");
      const demand =
          action.unitPrice === 500
            ? action.quantity
            : action.unitPrice === 700
              ? Math.min(action.quantity, 3)
              : Math.min(action.quantity, 1),
        sold = demand,
        revenue = sold * action.unitPrice,
        profit = revenue - cost;
      const n = clone(state),
        id = `business:${n.day}`;
      n.balance = n.balance - cost + revenue;
      n.businessRuns.push({
        id,
        day: n.day,
        quantity: action.quantity,
        unitPrice: action.unitPrice,
        materialUnitCost: 300,
        demand,
        sold,
        leftovers: action.quantity - sold,
        cost,
        revenue,
        profit,
      });
      record(n, "Materiale microafacere", -cost, "business");
      record(n, "Venit microafacere", revenue, "business");
      decide(n, "business", `${action.quantity}x${action.unitPrice}`, cost);
      const resultMoney = new Intl.NumberFormat('ro-RO', {maximumFractionDigits: 2}).format(Math.abs(profit) / 100);
      return yes(n, `Ai vândut ${sold} ${sold === 1 ? 'brățară' : 'brățări'}. ${profit < 0 ? 'Pierdere' : 'Profit'}: ${resultMoney} lei.`);
    }
    case "recovery": {
      if (state.mode !== "free")
        return no(state, "Recuperarea este doar în modul liber.");
      if (state.claimed.includes(`food:${state.day}`))
        return no(state, "Hrana este asigurată.");
      if (state.balance - state.reserve >= 3000)
        return no(state, "Poți plăti varianta economică.");
      const n = clone(state);
      n.needs = Math.max(0, n.needs - DAILY_NEEDS);
      n.claimed.push(`food:${n.day}`, `recovery:${n.day}`);
      n.fedDays.push(n.day);
      record(n, "Masă comunitară în natură", 0, "recovery");
      return yes(n, "Hrana a fost oferită în natură.");
    }
    case "endDay": {
      const requirements = getDayRequirements(state);
      if (requirements.length)
        return no(
          state,
          requirements.map((requirement) => requirement.message).join(" "),
        );
      const n = clone(state);
      if (n.day % 5 === 0 && !n.reports.some((r) => r.toDay === n.day))
        n.reports.push(weekReport(n));
      if (n.mode === "story" && n.day === 5) {
        n.finished = true;
        return yes(n, "Ai încheiat episodul.");
      }
      n.day += 1;
      n.week = Math.ceil(n.day / 5);
      n.cart = { day: n.day, choices: {} };
      n.currentPlace = "home";
      if (n.mode === "free" && (n.day - 1) % 5 === 0) weeklyAllocation(n);
      return yes(n, "A început o nouă zi virtuală.");
    }
    default:
      return no(state, "Acțiunea nu este recunoscută de motorul jocului.");
  }
}

function rec(v: unknown): v is Record<string, any> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
const safe = (v: unknown) => Number.isSafeInteger(v) && Number(v) >= 0;
function migrate(v: Record<string, any>): GameState {
  const n = {
    ...empty(v.profile as Profile, 3),
    ...structuredClone(v),
    version: 2,
    rules: { emergencyDay: 3 as const },
    week: Math.ceil(Number(v.day) / 5),
    reports: [],
    cart: { day: Number(v.day), choices: {} },
    deferredPurchases: [],
    phoneDecisions: [],
    businessRuns: [],
    decisions: [],
    schoolGrades: [],
  };
  if (!("deposit" in v)) n.deposit = null;
  return n as GameState;
}
function validProfile(p: unknown): p is Profile {
  if (!rec(p)) return false;
  return (
    ["nickname", "grade", "goal", "skin", "hair", "shirt", "accessory"].every(
      (k) => typeof p[k] === "string" && p[k].length > 0 && p[k].length <= 80,
    ) &&
    Number.isSafeInteger(p.style) &&
    p.style >= 0 &&
    p.style <= 100
  );
}
function validClaim(s: GameState, c: unknown) {
  if (typeof c !== "string") return false;
  if (c === "start" || c === `emergency:${s.rules.emergencyDay}`) return true;
  if (/^(school|chore|surprise|food|recovery):[1-9]\d*$/.test(c))
    return Number(c.slice(c.lastIndexOf(":") + 1)) <= s.day;
  if (c.startsWith("buy:")) return VALID_ITEMS.has(c.slice(4));
  return false;
}
function validateCorrelations(s: GameState) {
  if (!validProfile(s.profile) || !s.claimed.every((c) => validClaim(s, c)))
    return false;
  for (const d of s.fedDays) if (!s.claimed.includes(`food:${d}`)) return false;
  for (const d of s.schoolDays)
    if (!s.claimed.includes(`school:${d}`)) return false;
  for (const c of s.claimed) {
    if (c.startsWith("food:") && !s.fedDays.includes(Number(c.slice(5))))
      return false;
    if (c.startsWith("school:") && !s.schoolDays.includes(Number(c.slice(7))))
      return false;
    if (c.startsWith("buy:") && !s.inventory.includes(c.slice(4))) return false;
  }
  for (const raw of s.inventory) {
    const item = raw as BuyItem;
    if (!s.claimed.includes(`buy:${item}`)) return false;
    if (
      s.history.filter(
        (e) =>
          e.kind === "purchase" &&
          e.label === itemLabel(item) &&
          e.amount === -itemPrice(item),
      ).length !== 1
    )
      return false;
  }
  let reserve = s.started ? INITIAL_RESERVE : 0;
  for (const e of s.history) {
    if (e.kind === "reserve") {
      const transfer = reserveTransferAmount(e);
      if (transfer === null) return false;
      reserve += transfer;
    } else if (e.kind === "emergency" && s.emergency === "reserve")
      reserve -= Math.min(reserve, EMERGENCY_COST);
    if (!safe(reserve)) return false;
  }
  if (reserve !== s.reserve) return false;
  const expectedRewards: { day: number; label: string; amount: number }[] =
    s.schoolDays.map((day) => ({
      day,
      label: "Misiune școlară",
      amount: 300,
    }));
  for (const { day, grade } of s.schoolGrades)
    if (grade >= PARENT_GRADE_MIN)
      expectedRewards.push({
        day,
        label: `Recompensă părinți · nota ${grade}`,
        amount: PARENT_GRADE_BONUS,
      });
  for (const claim of s.claimed) {
    const match = /^(chore|surprise):(\d+)$/.exec(claim);
    if (!match) continue;
    const label =
      match[1] === "chore" ? "Sarcină casnică" : "Întrebare surpriză";
    expectedRewards.push({ day: Number(match[2]), label, amount: 200 });
  }
  const rewardSignature = (e: { day: number; label: string; amount: number }) =>
    `${e.day}\u0000${e.label}\u0000${e.amount}`;
  const actualRewardSignatures = s.history
    .filter((e) => e.kind === "reward")
    .map(rewardSignature)
    .sort();
  const expectedRewardSignatures = expectedRewards.map(rewardSignature).sort();
  if (
    JSON.stringify(actualRewardSignatures) !==
    JSON.stringify(expectedRewardSignatures)
  )
    return false;
  const budgets = s.history.filter((e) => e.kind === "budget");
  if (s.started) {
    if (
      budgets[0]?.day !== 1 ||
      budgets[0]?.label !== "Bugetul familiei virtuale" ||
      budgets[0]?.amount !== INITIAL_BALANCE
    )
      return false;
    for (const [index, entry] of budgets.slice(1).entries())
      if (
        entry.day !== 6 + index * 5 ||
        entry.label !== "Alocare fictivă pentru noua săptămână" ||
        entry.amount !== INITIAL_BALANCE
      )
        return false;
  } else if (budgets.length) return false;
  let deposit: GameState["deposit"] = null;
  for (const e of s.history.filter((e) => e.kind === "deposit")) {
    if (e.amount < 0) {
      if (
        deposit ||
        e.amount > -1000 ||
        e.label !== "Depozit deschis · 2 zile · 1% fictiv"
      )
        return false;
      deposit = {
        principal: -e.amount,
        openedDay: e.day,
        maturesDay: e.day + 2,
        interestBps: 100,
      };
    } else {
      if (!deposit) return false;
      const matured = e.day >= deposit.maturesDay,
        expected =
          deposit.principal +
          (matured ? Math.floor(deposit.principal / 100) : 0);
      if (
        e.amount !== expected ||
        e.label !==
          (matured
            ? "Depozit ajuns la termen · principal și dobândă"
            : "Depozit închis anticipat · fără dobândă")
      )
        return false;
      deposit = null;
    }
  }
  if (JSON.stringify(deposit) !== JSON.stringify(s.deposit)) return false;
  for (const entry of s.deferredPurchases) {
    if (
      !VALID_ITEMS.has(entry.item) ||
      entry.id !== `defer:${entry.item}:${entry.deferredDay}` ||
      entry.quotedPrice !== itemPrice(entry.item) ||
      !Number.isSafeInteger(entry.deferredDay) ||
      !Number.isSafeInteger(entry.revisitDay) ||
      entry.revisitDay < entry.deferredDay + 1 ||
      !["waiting", "bought", "kept", "cancelled"].includes(entry.status) ||
      (entry.resolvedDay !== null &&
        (!Number.isSafeInteger(entry.resolvedDay) ||
          entry.resolvedDay < entry.deferredDay ||
          entry.resolvedDay > s.day)) ||
      (entry.status === "bought" || entry.status === "cancelled") !==
        (entry.resolvedDay !== null)
    )
      return false;
    if (
      !s.decisions.some(
        (d) =>
          d.kind === "defer" &&
          d.day === entry.deferredDay &&
          d.choice === entry.item &&
          d.amount === 0,
      )
    )
      return false;
  }
  const phonePairs: Record<PhoneScenarioId, PhoneChoice[]> = {
    "flash-sale": ["decline", "compare"],
    subscription: ["decline", "compare", "confirm-subscription"],
    otp: ["decline", "share-code", "verify-official"],
  };
  if (new Set(s.phoneDecisions.map((phone) => phone.scenario)).size !== s.phoneDecisions.length) return false;
  for (const phone of s.phoneDecisions) {
    const expectedCost = phone.choice === "confirm-subscription" ? 3900 : 0;
    if (
      phone.id !== `phone:${phone.scenario}:${phone.day}` ||
      !phonePairs[phone.scenario]?.includes(phone.choice) ||
      phone.cost !== expectedCost ||
      typeof phone.explanation !== "string" ||
      !phone.explanation ||
      !s.history.some(
        (e) =>
          e.day === phone.day &&
          e.kind === "phone" &&
          e.label === `Telefon fictiv: ${phone.scenario}` &&
          e.amount === -expectedCost,
      ) ||
      !s.decisions.some(
        (d) =>
          d.kind === "phone" &&
          d.day === phone.day &&
          d.choice === `${phone.scenario}:${phone.choice}` &&
          d.amount === expectedCost,
      )
    )
      return false;
  }
  for (const run of s.businessRuns) {
    if (
      ![1, 3, 5].includes(run.quantity) ||
      ![500, 700, 900].includes(run.unitPrice) ||
      run.materialUnitCost !== 300 ||
      run.id !== `business:${run.day}`
    )
      return false;
    const demand =
      run.unitPrice === 500
        ? run.quantity
        : run.unitPrice === 700
          ? Math.min(run.quantity, 3)
          : Math.min(run.quantity, 1);
    if (
      run.demand !== demand ||
      run.sold !== demand ||
      run.leftovers !== run.quantity - demand ||
      run.cost !== run.quantity * 300 ||
      run.revenue !== demand * run.unitPrice ||
      run.profit !== run.revenue - run.cost
    )
      return false;
    if (
      !s.history.some(
        (e) =>
          e.day === run.day &&
          e.kind === "business" &&
          e.label === "Materiale microafacere" &&
          e.amount === -run.cost,
      ) ||
      !s.history.some(
        (e) =>
          e.day === run.day &&
          e.kind === "business" &&
          e.label === "Venit microafacere" &&
          e.amount === run.revenue,
      ) ||
      !s.decisions.some(
        (d) =>
          d.kind === "business" &&
          d.day === run.day &&
          d.choice === `${run.quantity}x${run.unitPrice}` &&
          d.amount === run.cost,
      )
    )
      return false;
  }
  const receiptSignature = (entry: {
    day: number;
    label: string;
    amount: number;
  }) => `${entry.day}\u0000${entry.label}\u0000${entry.amount}`;
  const decisionSignature = (entry: {
    day: number;
    choice: string;
    amount: number;
  }) => `${entry.day}\u0000${entry.choice}\u0000${entry.amount}`;
  const expectedRideReceipts: {
    day: number;
    label: string;
    amount: number;
  }[] = [];
  const expectedRideDecisions: {
    day: number;
    choice: string;
    amount: number;
  }[] = [];
  for (const [index, ride] of s.rides.entries()) {
    const quoted = quoteRide(ride.from, ride.to, ride.provider);
    if (
      ride.id !== `ride:${ride.day}:${index + 1}` ||
      !Number.isSafeInteger(ride.day) ||
      ride.day < 1 ||
      ride.day > s.day ||
      quoted === null ||
      ride.price !== quoted
    )
      return false;
    const providerName = ride.provider === "bolt" ? "Bolt" : "Uber";
    expectedRideReceipts.push({
      day: ride.day,
      label: `Transport fictiv · ${providerName} · ${PLACE_NAMES[ride.from]} → ${PLACE_NAMES[ride.to]}`,
      amount: -ride.price,
    });
    expectedRideDecisions.push({
      day: ride.day,
      choice: `${ride.provider}:${ride.from}:${ride.to}`,
      amount: ride.price,
    });
  }
  const actualRideReceipts = s.history
    .filter((entry) => entry.kind === "transport")
    .map(receiptSignature)
    .sort();
  const actualRideDecisions = s.decisions
    .filter((decision) => decision.kind === "transport")
    .map(decisionSignature)
    .sort();
  if (
    JSON.stringify(actualRideReceipts) !==
      JSON.stringify(expectedRideReceipts.map(receiptSignature).sort()) ||
    JSON.stringify(actualRideDecisions) !==
      JSON.stringify(expectedRideDecisions.map(decisionSignature).sort())
  )
    return false;

  const expectedOnlineReceipts: {
    day: number;
    label: string;
    amount: number;
  }[] = [];
  const expectedOnlineDecisions: {
    day: number;
    choice: string;
    amount: number;
  }[] = [];
  for (const [index, order] of s.onlineOrders.entries()) {
    const product = ONLINE_PRODUCT_MAP.get(order.product);
    if (
      !product ||
      order.id !==
        `online:${order.product}:${order.day}:${index + 1}` ||
      !Number.isSafeInteger(order.day) ||
      order.day < 1 ||
      order.day > s.day ||
      order.week !== Math.ceil(order.day / 5) ||
      order.price !== product.price
    )
      return false;
    const matchingOrders = s.onlineOrders.filter(
      (candidate) =>
        candidate.product === order.product &&
        (product.frequency === "once" || candidate.week === order.week),
    );
    if (matchingOrders.length !== 1) return false;
    expectedOnlineReceipts.push({
      day: order.day,
      label: `Cumpărătură online fictivă · ${product.name}`,
      amount: -order.price,
    });
    expectedOnlineDecisions.push({
      day: order.day,
      choice: order.product,
      amount: order.price,
    });
  }
  const actualOnlineReceipts = s.history
    .filter((entry) => entry.kind === "online")
    .map(receiptSignature)
    .sort();
  const actualOnlineDecisions = s.decisions
    .filter((decision) => decision.kind === "online")
    .map(decisionSignature)
    .sort();
  if (
    JSON.stringify(actualOnlineReceipts) !==
      JSON.stringify(expectedOnlineReceipts.map(receiptSignature).sort()) ||
    JSON.stringify(actualOnlineDecisions) !==
      JSON.stringify(expectedOnlineDecisions.map(decisionSignature).sort())
  )
    return false;
  if (
    s.history.filter((e) => e.kind === "business").length !==
    s.businessRuns.length * 2
  )
    return false;
  if (
    s.history.filter((e) => e.kind === "phone").length !==
    s.phoneDecisions.length
  )
    return false;
  if (
    s.history.filter((e) => e.kind === "purchase").length !== s.inventory.length
  )
    return false;
  for (const [index, d] of s.decisions.entries()) {
    if (d.id !== `${d.kind}:${d.day}:${index + 1}`) return false;
    if (
      d.kind === "purchase" &&
      (!VALID_ITEMS.has(d.choice) ||
        d.amount !== itemPrice(d.choice as BuyItem))
    )
      return false;
    if (d.kind === "defer" && d.amount !== 0) return false;
    if (
      d.kind === "emergency" &&
      d.amount !== (d.choice === "repair" ? 0 : EMERGENCY_COST)
    )
      return false;
    if (
      d.kind === "food" &&
      (!Number.isSafeInteger(d.amount) || d.amount < 2400 || d.amount > 4000)
    )
      return false;
  }
  if (s.history.some((e, i) => i > 0 && s.history[i - 1].day > e.day))
    return false;
  return true;
}
export function validateSave(input: unknown): GameState | null {
  try {
    if (!rec(input) || (input.version !== 1 && input.version !== 2))
      return null;
    const legacy = input.version === 1;
    if (!legacy && !("deposit" in input)) return null;
    const s =
      input.version === 1
        ? migrate(input)
        : (structuredClone(input) as GameState);
    if (!legacy && !("schoolGrades" in input)) s.schoolGrades = [];
    if (!("currentPlace" in input)) s.currentPlace = "home";
    if (!("rides" in input)) s.rides = [];
    if (!("onlineOrders" in input)) s.onlineOrders = [];
    if (
      s.version !== 2 ||
      !rec(s.profile) ||
      ![s.balance, s.needs, s.reserve, s.xp].every(safe) ||
      !Number.isSafeInteger(s.day) ||
      s.day < 1 ||
      s.day > 1_000_000 ||
      available(s) < 0
    )
      return null;
    if (
      (s.mode !== "story" && s.mode !== "free") ||
      typeof s.started !== "boolean" ||
      typeof s.finished !== "boolean" ||
      !rec(s.rules) ||
      ![3, 5].includes(s.rules.emergencyDay) ||
      s.week !== Math.ceil(s.day / 5) ||
      typeof s.currentPlace !== "string" ||
      !isPlaceId(s.currentPlace)
    )
      return null;
    for (const k of [
      "claimed",
      "inventory",
      "fedDays",
      "schoolDays",
      "schoolGrades",
      "history",
      "reports",
      "deferredPurchases",
      "phoneDecisions",
      "businessRuns",
      "decisions",
      "rides",
      "onlineOrders",
    ] as const)
      if (!Array.isArray(s[k])) return null;
    if (
      new Set(s.claimed).size !== s.claimed.length ||
      new Set(s.inventory).size !== s.inventory.length ||
      !s.inventory.every((x) => typeof x === "string" && VALID_ITEMS.has(x))
    )
      return null;
    if (
      !s.history.every(
        (e) =>
          rec(e) &&
          Number.isSafeInteger(e.day) &&
          e.day >= 1 &&
          e.day <= s.day &&
          typeof e.label === "string" &&
          e.label.length > 0 &&
          e.label.length <= 200 &&
          Number.isSafeInteger(e.amount) &&
          (e.transferredAmount === undefined ||
            (Number.isSafeInteger(e.transferredAmount) && e.transferredAmount !== 0)) &&
          VALID_KINDS.has(e.kind),
      )
    )
      return null;
    const historyBalance = s.history.reduce((a, e) => a + e.amount, 0);
    if (!Number.isSafeInteger(historyBalance) || historyBalance !== s.balance) return null;
    if (
      !s.fedDays.every(
        (d, i) =>
          Number.isSafeInteger(d) &&
          d >= 1 &&
          d <= s.day &&
          (i === 0 || s.fedDays[i - 1] < d),
      ) ||
      !s.schoolDays.every(
        (d, i) =>
          Number.isSafeInteger(d) &&
          d >= 1 &&
          d <= s.day &&
          (i === 0 || s.schoolDays[i - 1] < d),
      ) ||
      !s.schoolGrades.every(
        (entry, i) =>
          rec(entry) &&
          Number.isSafeInteger(entry.day) &&
          entry.day >= 1 &&
          entry.day <= s.day &&
          Number.isInteger(entry.grade) &&
          entry.grade >= 1 &&
          entry.grade <= 10 &&
          (entry.subject === undefined ||
            (typeof entry.subject === "string" &&
              VALID_SCHOOL_SUBJECTS.has(entry.subject))) &&
          s.schoolDays.includes(entry.day) &&
          (i === 0 || s.schoolGrades[i - 1].day < entry.day),
      )
    )
      return null;
    if (s.emergency !== null && !EMERGENCY_CHOICES.has(s.emergency))
      return null;
    if (
      (s.emergency !== null) !==
      s.claimed.includes(`emergency:${s.rules.emergencyDay}`)
    )
      return null;
    if (
      s.deposit !== null &&
      (!rec(s.deposit) ||
        !safe(s.deposit.principal) ||
        s.deposit.principal < 1000 ||
        s.deposit.maturesDay !== s.deposit.openedDay + 2 ||
        s.deposit.interestBps !== 100)
    )
      return null;
    if (
      !rec(s.cart) ||
      s.cart.day !== s.day ||
      !rec(s.cart.choices) ||
      !Object.values(s.cart.choices).every(
        (x) => typeof x === "string" && MEALS.has(x as MealChoiceId),
      )
    )
      return null;
    const unique = (xs: { id: string }[]) =>
      xs.every((x) => rec(x) && typeof x.id === "string") &&
      new Set(xs.map((x) => x.id)).size === xs.length;
    if (
      !unique(s.reports) ||
      !unique(s.deferredPurchases) ||
      !unique(s.phoneDecisions) ||
      !unique(s.businessRuns) ||
      !unique(s.decisions) ||
      !unique(s.rides) ||
      !unique(s.onlineOrders)
    )
      return null;
    if (
      !s.decisions.every(
        (d) =>
          safe(d.amount) &&
          Number.isSafeInteger(d.day) &&
          d.day >= 1 &&
          d.day <= s.day &&
          typeof d.choice === "string" &&
          VALID_DECISION_KINDS.has(d.kind) &&
          Array.isArray(d.alternativeIds) &&
          d.alternativeIds.every((id) => typeof id === "string"),
      )
    )
      return null;
    let hp = 0,
      dp = 0;
    for (const [reportIndex, r] of s.reports.entries()) {
      if (
        !Number.isSafeInteger(r.historyLength) ||
        !Number.isSafeInteger(r.decisionLength) ||
        r.week !== reportIndex + 1 ||
        r.id !== `week:${r.week}` ||
        r.fromDay !== (r.week - 1) * 5 + 1 ||
        r.toDay !== r.week * 5 ||
        r.historyLength < hp ||
        r.historyLength > s.history.length ||
        r.decisionLength < dp ||
        r.decisionLength > s.decisions.length
      )
        return null;
      if (
        JSON.stringify(r.decisionIds) !==
        JSON.stringify(s.decisions.slice(dp, r.decisionLength).map((d) => d.id))
      )
        return null;
      const entries = s.history.slice(hp, r.historyLength);
      const totals = reportTotals(s.history.slice(0, hp), entries);
      if (
        r.closingBalance !==
          s.history
            .slice(0, r.historyLength)
            .reduce((sum, entry) => sum + entry.amount, 0) ||
        r.available !== r.closingBalance - r.needs - r.reserve ||
        r.income !== totals.income ||
        r.spending !== totals.spending ||
        ![
          r.closingBalance,
          r.needs,
          r.reserve,
          r.available,
          r.depositPrincipal,
          r.income,
          r.spending,
        ].every(safe)
      )
        return null;
      hp = r.historyLength;
      dp = r.decisionLength;
    }
    if (!s.started) {
      if (
        s.balance ||
        s.needs ||
        s.reserve ||
        s.history.length ||
        s.claimed.length
      )
        return null;
    } else if (
      !s.claimed.includes("start") ||
      s.history[0]?.label !== "Bugetul familiei virtuale"
    )
      return null;
    const chores = s.claimed.filter((x) => x.startsWith("chore:")).length,
      surprises = s.claimed.filter((x) => x.startsWith("surprise:")).length;
    if (s.xp !== s.schoolDays.length * 20 + (chores + surprises) * 10)
      return null;
    for (const d of s.fedDays)
      if (!s.claimed.includes(`food:${d}`)) return null;
    for (const d of s.schoolDays)
      if (!s.claimed.includes(`school:${d}`)) return null;
    for (const item of s.inventory)
      if (!s.claimed.includes(`buy:${item}`)) return null;
    if (!validateCorrelations(s)) return null;
    if (!legacy) {
      const expectedReports = s.finished ? 1 : Math.floor((s.day - 1) / 5);
      if (s.reports.length !== expectedReports) return null;
      const weeklyAllocations = s.history.filter(
        (entry) =>
          entry.kind === "budget" &&
          entry.label === "Alocare fictivă pentru noua săptămână",
      ).length;
      const expectedNeeds = s.started
        ? INITIAL_NEEDS * (1 + weeklyAllocations) -
          DAILY_NEEDS * s.fedDays.length
        : 0;
      if (s.needs !== expectedNeeds) return null;
    }
    if (s.mode === "story" && (s.day > 5 || (s.finished && s.day !== 5)))
      return null;
    if (s.mode === "free" && (s.day < 6 || s.finished)) return null;
    return clone(s);
  } catch {
    return null;
  }
}
