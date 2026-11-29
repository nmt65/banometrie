import { describe, expect, it } from "vitest";
import {
  BUY_ITEMS,
  MEAL_OPTIONS,
  applyAction,
  available,
  compareDecision,
  createGame,
  getDayRequirements,
  previewPurchase,
  validateSave,
  type GameState,
  type Profile,
} from "../src/engine";

const profile: Profile = {
  nickname: "Lumi",
  grade: "VII",
  goal: "concert",
  skin: "warm",
  hair: "bob",
  shirt: "mint",
  style: 1,
  accessory: "none",
};

function act(state: GameState, action: Parameters<typeof applyAction>[1]) {
  const result = applyAction(state, action);
  expect(result.ok, result.message).toBe(true);
  return result.state;
}

function completeRequiredDay(state: GameState) {
  state = act(state, { type: "school" });
  state = act(state, { type: "food", option: "standard" });
  if (state.day === state.rules.emergencyDay)
    state = act(state, { type: "emergency", choice: "repair" });
  return act(state, { type: "endDay" });
}

function finishStory(state: GameState) {
  for (let day = 1; day <= 5; day += 1) state = completeRequiredDay(state);
  return state;
}

describe("vertical slice: prima zi", () => {
  it.each([8, 10])(
    "acordă 5 lei în plus pentru nota %i și păstrează recompensa școlară",
    (grade) => {
      let state = act(createGame(profile), { type: "start" });
      state = act(state, { type: "school", grade });

      expect(state.balance).toBe(30_800);
      expect(state.schoolGrades).toEqual([{ day: 1, grade }]);
      expect(state.history.slice(-2)).toEqual([
        { day: 1, label: "Misiune școlară", amount: 300, kind: "reward" },
        {
          day: 1,
          label: `Recompensă părinți · nota ${grade}`,
          amount: 500,
          kind: "reward",
        },
      ]);
    },
  );

  it("înregistrează nota 6 fără bonus și nu permite îmbunătățirea notei după finalizare", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "school", grade: 6 });
    expect(state.balance).toBe(30_300);
    expect(state.schoolGrades).toEqual([{ day: 1, grade: 6 }]);

    const repeated = applyAction(state, { type: "school", grade: 10 });
    expect(repeated.ok).toBe(false);
    expect(repeated.state).toBe(state);
    expect(state.balance).toBe(30_300);
    expect(state.schoolGrades).toEqual([{ day: 1, grade: 6 }]);
  });

  it("păstrează materia permisă împreună cu nota școlară", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, {
      type: "school",
      grade: 9,
      subject: "Matematică",
    });

    expect(state.schoolGrades).toEqual([
      { day: 1, grade: 9, subject: "Matematică" },
    ]);
    expect(validateSave(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });

  it.each([
    { grade: 9, subject: "Biologie" },
    { grade: 9, subject: "" },
    { grade: 9, subject: 42 },
    { subject: "Istorie" },
  ] as any[])(
    "respinge materia invalidă sau materia fără notă fără mutație: %j",
    (schoolAction) => {
      const state = act(createGame(profile), { type: "start" });
      const result = applyAction(state, { type: "school", ...schoolAction });

      expect(result.ok).toBe(false);
      expect(result.state).toBe(state);
      expect(state).toMatchObject({ balance: 30_000, schoolDays: [] });
      expect(state.schoolGrades).toEqual([]);
    },
  );

  it("nu permite unei finalizări duplicate să rescrie nota sau materia", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, {
      type: "school",
      grade: 6,
      subject: "Geografie",
    });

    const repeated = applyAction(state, {
      type: "school",
      grade: 10,
      subject: "Istorie",
    });

    expect(repeated.ok).toBe(false);
    expect(repeated.state).toBe(state);
    expect(state.balance).toBe(30_300);
    expect(state.schoolGrades).toEqual([
      { day: 1, grade: 6, subject: "Geografie" },
    ]);
  });

  it("include bonusul părinților în venitul raportului săptămânal", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "school", grade: 10 });
    state = act(state, { type: "food", option: "standard" });
    state = act(state, { type: "endDay" });
    for (let day = 2; day <= 5; day += 1) state = completeRequiredDay(state);
    expect(state.reports[0].income).toBe(32_000);
  });

  it.each([0, 11, 7.5, Number.NaN])(
    "respinge nota invalidă %s fără să schimbe starea",
    (grade) => {
      const state = act(createGame(profile), { type: "start" });
      const result = applyAction(state, { type: "school", grade });
      expect(result.ok).toBe(false);
      expect(result.state).toBe(state);
      expect(state.balance).toBe(30_000);
      expect(state.schoolDays).toEqual([]);
    },
  );

  it("încheie prima zi fără ajutor acasă sau atelier și păstrează salvarea validă", () => {
    let state = act(createGame(profile), { type: "start" });
    expect(getDayRequirements(state).map((task) => task.id)).toEqual(["school", "food"]);
    state = act(state, { type: "school" });
    state = act(state, { type: "food", option: "budget" });
    expect(getDayRequirements(state)).toEqual([]);
    expect(state.claimed).not.toContain("chore:1");
    expect(state.businessRuns).toEqual([]);
    state = act(state, { type: "endDay" });
    expect(state.day).toBe(2);
    expect(validateSave(state)).not.toBeNull();
  });

  it("pornește bugetul fictiv și protejează necesitățile și rezerva", () => {
    let state = createGame(profile);
    expect(state).toMatchObject({
      day: 1,
      balance: 0,
      needs: 0,
      reserve: 0,
      started: false,
    });

    state = act(state, { type: "start" });
    expect(state).toMatchObject({
      balance: 30_000,
      needs: 20_000,
      reserve: 2_000,
      started: true,
    });
    expect(available(state)).toBe(8_000);

    const rejected = applyAction(state, { type: "buy", item: "jacket" });
    expect(rejected.ok).toBe(false);
    expect(rejected.state).toBe(state);
    expect(state.balance).toBe(30_000);
  });

  it("acordă o singură dată recompensa școlară și permite încheierea zilei după hrană", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "school" });
    expect(state.balance).toBe(30_300);
    expect(state.xp).toBeGreaterThan(0);

    const duplicate = applyAction(state, { type: "school" });
    expect(duplicate.ok).toBe(false);
    expect(duplicate.state).toBe(state);

    const tooSoon = applyAction(state, { type: "endDay" });
    expect(tooSoon.ok).toBe(false);
    expect(tooSoon.state).toBe(state);

    state = act(state, { type: "food", option: "standard" });
    expect(state).toMatchObject({ balance: 26_300, needs: 16_000 });
    expect(available(state)).toBe(8_300);
    state = act(state, { type: "endDay" });
    expect(state.day).toBe(2);
  });

  it("face varianta economică o economie reală și nu mută accidental banii rezervați", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "school" });
    state = act(state, { type: "food", option: "budget" });
    expect(state).toMatchObject({
      balance: 27_300,
      needs: 16_000,
      reserve: 2_000,
    });
    expect(available(state)).toBe(9_300);
  });
});

describe("episodul de cinci zile", () => {
  it("explică toate blocajele zilei fără să transforme misiunile opționale în obligații", () => {
    let state = act(createGame(profile), { type: "start" });
    expect(getDayRequirements(state)).toEqual([
      { id: "school", message: "Finalizează misiunea de la școală." },
      { id: "food", message: "Asigură hrana pentru ziua de azi." },
    ]);

    state = act(state, { type: "school" });
    expect(getDayRequirements(state).map((requirement) => requirement.id)).toEqual([
      "food",
    ]);
    state = act(state, { type: "food", option: "budget" });
    expect(getDayRequirements(state)).toEqual([]);
    expect(applyAction(state, { type: "endDay" }).ok).toBe(true);
  });

  it("aplică recompensele și cumpărăturile o singură dată", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "chore" });
    state = act(state, { type: "surprise" });
    state = act(state, { type: "buy", item: "cinema" });
    expect(state.balance).toBe(27_900);
    expect(state.inventory).toEqual(["cinema"]);

    for (const action of [
      { type: "chore" } as const,
      { type: "surprise" } as const,
      { type: "buy", item: "cinema" } as const,
    ]) {
      const duplicate = applyAction(state, action);
      expect(duplicate.ok).toBe(false);
      expect(duplicate.state).toBe(state);
    }
  });

  it("transferă bani semnat către și din rezervă fără a schimba soldul", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "reserve", amount: 1_000 });
    expect(state).toMatchObject({ balance: 30_000, reserve: 3_000 });
    expect(available(state)).toBe(7_000);
    expect(state.history.at(-1)).toEqual({
      day: 1,
      label: "Alocare în rezervă",
      amount: 0,
      kind: "reserve",
      transferredAmount: 1_000,
    });
    state = act(state, { type: "reserve", amount: -500 });
    expect(state).toMatchObject({ balance: 30_000, reserve: 2_500 });
    expect(available(state)).toBe(7_500);
    expect(state.history.at(-1)).toEqual({
      day: 1,
      label: "Eliberare din rezervă",
      amount: 0,
      kind: "reserve",
      transferredAmount: -500,
    });
    expect(validateSave(JSON.parse(JSON.stringify(state)))).toEqual(state);

    for (const amount of [100_000, -100_000, 0, 1.5, Number.NaN]) {
      const invalid = applyAction(state, { type: "reserve", amount });
      expect(invalid.ok).toBe(false);
      expect(invalid.state).toBe(state);
    }
  });

  it("restaurează sigur transferurile vechi din etichete fără a le confunda cu bani noi", () => {
    const state: any = act(createGame(profile), { type: "start" });
    state.reserve += 700;
    state.history.push({
      day: 1,
      label: "Transfer în rezervă: 700",
      amount: 0,
      kind: "reserve",
    });

    const restored = validateSave(state);
    expect(restored?.reserve).toBe(2_700);

    state.history.at(-1).label = "Transfer în rezervă: 7 lei";
    expect(validateSave(state)).toBeNull();
  });

  it.each([
    ["reserve", 8_500, 0, -3_000],
    ["available", 8_500, 2_000, -3_000],
    ["repair", 11_500, 2_000, 0],
  ] as const)(
    "rezolvă urgența de vineri prin %s",
    (choice, expectedBalance, expectedReserve, emergencyCost) => {
      let state = act(createGame(profile), { type: "start" });
      for (let day = 1; day <= 4; day += 1) state = completeRequiredDay(state);
      state = act(state, { type: "school" });
      state = act(state, { type: "food", option: "standard" });
      expect(applyAction(state, { type: "endDay" }).ok).toBe(false);
      state = act(state, { type: "emergency", choice });
      expect(state.balance).toBe(expectedBalance);
      expect(state.reserve).toBe(expectedReserve);
      expect(state.history.at(-1)).toMatchObject({
        day: 5,
        amount: emergencyCost,
      });
    },
  );

  it("termină vineri și continuă în modul liber cu hrană zilnică", () => {
    let state = act(createGame(profile), { type: "start" });
    state = finishStory(state);
    expect(state).toMatchObject({ day: 5, mode: "story", finished: true });
    expect(state.schoolDays).toEqual([1, 2, 3, 4, 5]);
    expect(state.fedDays).toEqual([1, 2, 3, 4, 5]);

    state = act(state, { type: "freePlay" });
    expect(state).toMatchObject({
      day: 6,
      mode: "free",
      finished: false,
      needs: 20_000,
    });
    expect(applyAction(state, { type: "endDay" }).ok).toBe(false);
    state = act(state, { type: "food", option: "budget" });
    state = act(state, { type: "endDay" });
    expect(state).toMatchObject({ day: 7, needs: 16_000 });
  });

  it("începe fiecare săptămână liberă cu hrană protejată, fără softlock", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "school" });
    state = act(state, { type: "buy", item: "sneakers" });
    state = act(state, { type: "food", option: "standard" });
    state = act(state, { type: "endDay" });
    for (let day = 2; day <= 5; day += 1) state = completeRequiredDay(state);
    state = act(state, { type: "freePlay" });
    expect(state).toMatchObject({ day: 6, needs: 20_000, mode: "free" });
    expect(state.balance - state.reserve).toBeGreaterThanOrEqual(20_000);
    state = act(state, { type: "food", option: "budget" });
    expect(validateSave(JSON.parse(JSON.stringify(state)))).toEqual(state);
    state = act(state, { type: "endDay" });
    expect(state).toMatchObject({ day: 7, needs: 16_000 });
  });

  it("oferă recuperarea numai în modul liber și numai când hrana economică nu poate fi plătită", () => {
    let story = act(createGame(profile), { type: "start" });
    expect(applyAction(story, { type: "recovery" }).ok).toBe(false);

    let free = act(finishStory(story), { type: "freePlay" });
    const rejected = applyAction(free, { type: "recovery" });
    expect(rejected.ok).toBe(false);
    expect(rejected.state).toBe(free);
  });
});

describe("depozitul la termen al băncii virtuale", () => {
  it("protejează necesitățile și rezerva la deschidere", () => {
    const state = act(createGame(profile), { type: "start" });
    for (const amount of [
      999,
      8_001,
      1.5,
      Number.NaN,
      Number.MAX_SAFE_INTEGER,
    ]) {
      const result = applyAction(state, { type: "openDeposit", amount });
      expect(result.ok).toBe(false);
      expect(result.state).toBe(state);
    }
    const opened = act(state, { type: "openDeposit", amount: 8_000 });
    expect(opened).toMatchObject({
      balance: 22_000,
      deposit: {
        principal: 8_000,
        openedDay: 1,
        maturesDay: 3,
        interestBps: 100,
      },
    });
    expect(available(opened)).toBe(0);
    expect(applyAction(opened, { type: "openDeposit", amount: 1_000 }).ok).toBe(
      false,
    );
  });

  it("returnează doar principalul la închiderea anticipată și nu permite închidere dublă", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "openDeposit", amount: 1_000 });
    state = act(state, { type: "closeDeposit" });
    expect(state).toMatchObject({ balance: 30_000, deposit: null });
    expect(state.history.at(-1)).toMatchObject({
      amount: 1_000,
      kind: "deposit",
    });
    const duplicate = applyAction(state, { type: "closeDeposit" });
    expect(duplicate.ok).toBe(false);
    expect(duplicate.state).toBe(state);
  });

  it("plătește dobânda o singură dată după două zile virtuale și restaurează salvarea", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "openDeposit", amount: 1_050 });
    state = completeRequiredDay(state);
    state = completeRequiredDay(state);
    expect(state.day).toBe(3);
    expect(validateSave(JSON.parse(JSON.stringify(state)))).toEqual(state);
    state = act(state, { type: "closeDeposit" });
    expect(state.deposit).toBeNull();
    expect(state.balance).toBe(22_610);
    expect(state.history.at(-1)).toMatchObject({
      amount: 1_060,
      kind: "deposit",
    });
    expect(applyAction(state, { type: "closeDeposit" }).ok).toBe(false);
  });

  it("acceptă salvările v1 vechi fără câmpul deposit", () => {
    const legacy: any = act(createGame(profile), { type: "start" });
    legacy.version = 1;
    for (const field of [
      "deposit",
      "rules",
      "week",
      "reports",
      "cart",
      "deferredPurchases",
      "phoneDecisions",
      "businessRuns",
      "decisions",
    ])
      delete legacy[field];
    expect(validateSave(legacy)).toMatchObject({ deposit: null });
  });

  it("permite recuperarea unui depozit matur chiar pe ecranul final al poveștii", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "openDeposit", amount: 1_000 });
    state = finishStory(state);
    expect(state.finished).toBe(true);
    const fridaySnapshot = JSON.stringify(state.reports[0]);
    state = act(state, { type: "closeDeposit" });
    expect(state.deposit).toBeNull();
    expect(state.balance).toBe(11_510);
    expect(JSON.stringify(state.reports[0])).toBe(fridaySnapshot);
    expect(validateSave(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });

  it("numără ca venit doar dobânda, nu principalul depozitului", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "openDeposit", amount: 1_000 });
    state = completeRequiredDay(state);
    state = completeRequiredDay(state);
    state = act(state, { type: "closeDeposit" });
    for (let day = 3; day <= 5; day += 1) state = completeRequiredDay(state);
    expect(state.reports[0]).toMatchObject({
      income: 31_510,
      spending: 20_000,
      depositPrincipal: 0,
    });
  });
});

describe("motorul v2 și săptămânile Până Vineri", () => {
  it("mută urgența jocurilor noi vineri și păstrează regula salvărilor v1", () => {
    const fresh = act(createGame(profile), { type: "start" });
    expect(fresh).toMatchObject({ version: 2, rules: { emergencyDay: 5 } });

    const legacy: any = { ...fresh, version: 1 };
    for (const field of [
      "rules",
      "week",
      "reports",
      "cart",
      "deferredPurchases",
      "phoneDecisions",
      "businessRuns",
      "decisions",
    ])
      delete legacy[field];
    const migrated = validateSave(legacy);
    expect(migrated).toMatchObject({ version: 2, rules: { emergencyDay: 3 } });
  });

  it("arhivează raportul înaintea alocării următoarei săptămâni", () => {
    let state = act(createGame(profile), { type: "start" });
    state = finishStory(state);
    expect(state.reports).toHaveLength(1);
    expect(state.reports[0]).toMatchObject({
      id: "week:1",
      fromDay: 1,
      toDay: 5,
      historyLength: state.history.length,
    });
    const closing = state.reports[0].closingBalance;

    state = act(state, { type: "freePlay" });
    expect(state).toMatchObject({ day: 6, week: 2, needs: 20_000 });
    expect(state.balance).toBe(closing + 30_000);
    expect(state.history.at(-1)).toMatchObject({
      day: 6,
      amount: 30_000,
      kind: "budget",
    });

    for (let day = 6; day <= 10; day += 1) {
      state = act(state, { type: "food", option: "standard" });
      state = act(state, { type: "endDay" });
    }
    expect(state).toMatchObject({ day: 11, week: 3, needs: 20_000 });
    expect(state.reports.map((report) => report.id)).toEqual([
      "week:1",
      "week:2",
    ]);
    expect(state.reports[1].toDay).toBe(10);
    expect(validateSave(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });
});

describe("decizii comerciale și educaționale v2", () => {
  it("expune metadate și previzualizează fără mutație", () => {
    const state = act(createGame(profile), { type: "start" });
    expect(BUY_ITEMS.cinema).toEqual({
      label: "Bilet la cinema",
      price: 2_500,
    });
    expect(MEAL_OPTIONS).toHaveLength(6);
    expect(previewPurchase(state, "cinema")).toMatchObject({
      ok: true,
      price: 2_500,
      availableBefore: 8_000,
      availableAfter: 5_500,
    });
    expect(state.inventory).toEqual([]);
  });

  it("face checkout atomic pentru trei categorii de masă", () => {
    let state = act(createGame(profile), { type: "start" });
    for (const choice of [
      "main-budget",
      "drink-budget",
      "snack-budget",
    ] as const)
      state = act(state, { type: "cartChoose", choice });
    state = act(state, { type: "cartCheckout" });
    expect(state).toMatchObject({ balance: 27_600, needs: 16_000 });
    expect(state.fedDays).toContain(1);
    expect(state.cart.choices).toEqual({});
  });

  it("amână, păstrează pentru mâine și anulează fără cheltuială", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "deferPurchase", item: "cinema" });
    const id = state.deferredPurchases[0].id;
    state = act(state, { type: "revisitPurchase", id, choice: "keep" });
    expect(state.deferredPurchases[0]).toMatchObject({
      status: "kept",
      revisitDay: 2,
    });
    state = act(state, { type: "revisitPurchase", id, choice: "cancel" });
    expect(state.deferredPurchases[0]).toMatchObject({
      status: "cancelled",
      resolvedDay: 1,
    });
    expect(state.balance).toBe(30_000);
  });

  it("cere confirmare pentru abonament și rulează afacerea o dată pe zi", () => {
    let state = act(createGame(profile), { type: "start" });
    expect(
      applyAction(state, {
        type: "phone",
        scenario: "subscription",
        choice: "confirm-subscription",
      }).ok,
    ).toBe(false);
    state = act(state, {
      type: "phone",
      scenario: "subscription",
      choice: "confirm-subscription",
      confirm: true,
    });
    expect(state.balance).toBe(26_100);
    state = act(state, { type: "business", quantity: 5, unitPrice: 900 });
    expect(state.businessRuns[0]).toMatchObject({
      sold: 1,
      leftovers: 4,
      cost: 1_500,
      revenue: 900,
      profit: -600,
    });
    expect(state.balance).toBe(25_500);
    expect(
      applyAction(state, { type: "business", quantity: 1, unitPrice: 500 }).ok,
    ).toBe(false);
  });

  it("compară direct o alegere fără a rescrie raportul sau starea", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "buy", item: "cinema" });
    state = finishStory(state);
    const before = JSON.stringify(state);
    const purchase = state.decisions.find(
      (decision) => decision.kind === "purchase",
    )!;
    expect(compareDecision(state, "week:1", purchase.id, "skip")).toMatchObject(
      { originalCost: 2_500, alternateCost: 0, balanceDifference: 2_500 },
    );
    expect(JSON.stringify(state)).toBe(before);
  });

  it.each([
    ["raport cu venit fals", (s: any) => (s.reports[0].income += 1)],
    ["decizie cu cost fals", (s: any) => (s.decisions[0].amount += 1)],
    ["telefon cu cost fals", (s: any) => (s.phoneDecisions[0].cost = 0)],
    ["afacere cu venit fals", (s: any) => (s.businessRuns[0].revenue += 1)],
    [
      "amânare cu preț fals",
      (s: any) => (s.deferredPurchases[0].quotedPrice += 1),
    ],
  ])("respinge payload v2 corupt: %s", (_label, corrupt) => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "deferPurchase", item: "cinema" });
    state = act(state, {
      type: "phone",
      scenario: "subscription",
      choice: "confirm-subscription",
      confirm: true,
    });
    state = act(state, { type: "business", quantity: 3, unitPrice: 700 });
    state = finishStory(state);
    const saved: any = JSON.parse(JSON.stringify(state));
    corrupt(saved);
    expect(validateSave(saved)).toBeNull();
  });
});

describe("restaurarea salvării", () => {
  it("normalizează salvările v2 vechi fără catalog, fără a schimba soldul", () => {
    let oldSave: any = act(createGame(profile), { type: "start" });
    oldSave = act(oldSave, { type: "school" });
    const balance = oldSave.balance;
    delete oldSave.schoolGrades;

    const restored = validateSave(oldSave);
    expect(restored).not.toBeNull();
    expect(restored?.schoolGrades).toEqual([]);
    expect(restored?.balance).toBe(balance);
  });

  it("restaurează catalogul și bonusul dintr-o salvare nouă", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "school", grade: 10 });
    expect(validateSave(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });

  it("păstrează notele vechi fără materie fără să inventeze una", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "school", grade: 7 });
    const saved: any = JSON.parse(JSON.stringify(state));

    const restored = validateSave(saved);

    expect(restored?.schoolGrades).toEqual([{ day: 1, grade: 7 }]);
    expect(restored?.schoolGrades[0]).not.toHaveProperty("subject");
  });

  it.each(["Biologie", " matematică ", 123, null])(
    "respinge materia coruptă din salvare: %j",
    (subject) => {
      let state: any = act(createGame(profile), { type: "start" });
      state = act(state, { type: "school", grade: 7 });
      state.schoolGrades[0].subject = subject;

      expect(validateSave(state)).toBeNull();
    },
  );

  it.each([
    [
      "bonus lipsă",
      (s: any) => {
        s.history.pop();
        s.balance -= 500;
      },
    ],
    [
      "bonus duplicat",
      (s: any) => {
        s.history.push({ ...s.history.at(-1) });
        s.balance += 500;
      },
    ],
    [
      "recompensă falsificată",
      (s: any) => (s.history.at(-1).label = "Cadou fals"),
    ],
    [
      "notă duplicată în aceeași zi",
      (s: any) => s.schoolGrades.push({ day: 1, grade: 10 }),
    ],
    ["notă invalidă", (s: any) => (s.schoolGrades[0].grade = 11)],
    ["notă fără zi școlară", (s: any) => (s.schoolGrades[0].day = 2)],
  ])("respinge salvarea cu %s", (_label, corrupt) => {
    let state: any = act(createGame(profile), { type: "start" });
    state = act(state, { type: "school", grade: 10 });
    corrupt(state);
    expect(validateSave(state)).toBeNull();
  });

  it("respinge bonusul orfan și un catalog care nu este listă", () => {
    const orphan: any = act(createGame(profile), { type: "start" });
    orphan.history.push({
      day: 1,
      label: "Recompensă părinți · nota 10",
      amount: 500,
      kind: "reward",
    });
    orphan.balance += 500;
    expect(validateSave(orphan)).toBeNull();

    const malformed: any = act(createGame(profile), { type: "start" });
    malformed.schoolGrades = {};
    expect(validateSave(malformed)).toBeNull();
  });

  it("acceptă o stare produsă de motor și returnează o copie izolată", () => {
    const original = act(createGame(profile), { type: "start" });
    const restored = validateSave(JSON.parse(JSON.stringify(original)));
    expect(restored).toEqual(original);
    expect(restored).not.toBe(original);
  });

  it.each([
    ["sold NaN", (s: any) => (s.balance = Number.NaN)],
    ["sold fracționar", (s: any) => (s.balance = 3.5)],
    ["sold nesigur", (s: any) => (s.balance = Number.MAX_SAFE_INTEGER + 1)],
    ["disponibil negativ", (s: any) => (s.needs = s.balance)],
    ["inventar duplicat", (s: any) => s.inventory.push("cinema", "cinema")],
    [
      "inventar și plată necorelate",
      (s: any) => {
        s.inventory.push("cinema");
        s.claimed.push("buy:cinema");
        s.history.push({
          day: 1,
          label: "Geacă",
          amount: -2_500,
          kind: "purchase",
        });
        s.balance -= 2_500;
      },
    ],
    ["rezervă necorelată", (s: any) => (s.reserve = 2_001)],
    ["cheie claimed necunoscută", (s: any) => s.claimed.push("bonus-secret")],
    ["alocare săptămânală falsificată", (s: any) => {
      s.history.push({ day: 1, label: "Alocare fictivă pentru noua săptămână", amount: 30_000, kind: "budget" });
      s.balance += 30_000;
      s.needs += 20_000;
    }],
    ["claimed fără efectul asociat", (s: any) => s.claimed.push("school:1")],
    ["XP inconsistent", (s: any) => (s.xp = 999)],
    ["zi școlară imposibilă", (s: any) => s.schoolDays.push(5)],
    ["versiune necunoscută", (s: any) => (s.version = 99)],
  ])("respinge %s", (_label, corrupt) => {
    const saved: any = act(createGame(profile), { type: "start" });
    corrupt(saved);
    expect(validateSave(saved)).toBeNull();
  });
});

describe("intrări la interfața motorului", () => {
  it("normalizează un profil primit dintr-un formular nesigur", () => {
    const state = createGame({
      nickname: "   ",
      grade: "V–VIII",
      goal: "concert",
      skin: "#fff",
      hair: "#000",
      shirt: "#0f0",
      style: Number.NaN,
      accessory: "none",
    });
    expect(state.profile).toMatchObject({ nickname: "Jucător", style: 0 });
    expect(validateSave(state)).not.toBeNull();
  });

  it.each([
    null,
    {},
    { type: "mystery" },
    { type: "buy", item: "spaceship" },
    { type: "food", option: "free" },
  ])("respinge acțiunea runtime invalidă %j fără mutație", (action) => {
    const state = act(createGame(profile), { type: "start" });
    const result = applyAction(state, action as any);
    expect(result.ok).toBe(false);
    expect(result.state).toBe(state);
  });
});

describe("telefon personal, transport și cumpărături online", () => {
  it("pornește acasă și înregistrează atomic o cursă fictivă", () => {
    let state = act(createGame(profile), { type: "start" });
    expect(state.currentPlace).toBe("home");

    state = act(state, { type: "ride", to: "school", provider: "bolt" });

    expect(state).toMatchObject({ balance: 29_400, currentPlace: "school" });
    expect(state.rides).toEqual([
      {
        id: "ride:1:1",
        day: 1,
        from: "home",
        to: "school",
        provider: "bolt",
        price: 600,
      },
    ]);
    expect(state.history.at(-1)).toEqual({
      day: 1,
      label: "Transport fictiv · Bolt · Acasă → Școală",
      amount: -600,
      kind: "transport",
    });
    expect(state.decisions.at(-1)).toMatchObject({
      kind: "transport",
      choice: "bolt:home:school",
      amount: 600,
    });
  });

  it("respinge o cursă care ar folosi banii protejați fără mutație", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "reserve", amount: 7_500 });
    const before = JSON.stringify(state);

    const result = applyAction(state, {
      type: "ride",
      to: "school",
      provider: "bolt",
    });

    expect(result.ok).toBe(false);
    expect(result.state).toBe(state);
    expect(JSON.stringify(state)).toBe(before);
  });

  it.each([
    { type: "ride", to: "__proto__", provider: "bolt" },
    { type: "ride", to: "school", provider: "taxi" },
    { type: "arrivePlace", place: "constructor" },
    { type: "onlineBuy", product: "gift-card" },
  ])("respinge datele de mobilitate necunoscute fără mutație: %j", (action) => {
    const state = act(createGame(profile), { type: "start" });
    const result = applyAction(state, action as any);
    expect(result.ok).toBe(false);
    expect(result.state).toBe(state);
    expect(state).toMatchObject({ balance: 30_000, currentPlace: "home" });
  });

  it("permite sosirea manuală fără cost și revine acasă în ziua următoare", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "arrivePlace", place: "bank" });
    expect(state).toMatchObject({ currentPlace: "bank", balance: 30_000 });
    expect(state.rides).toEqual([]);

    state = completeRequiredDay(state);
    expect(state).toMatchObject({ day: 2, currentPlace: "home" });
  });

  it("cumpără explicit un produs online o singură dată", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "onlineBuy", product: "ebook" });

    expect(state.balance).toBe(28_800);
    expect(state.onlineOrders).toEqual([
      {
        id: "online:ebook:1:1",
        day: 1,
        week: 1,
        product: "ebook",
        price: 1_200,
      },
    ]);
    const repeated = applyAction(state, {
      type: "onlineBuy",
      product: "ebook",
    });
    expect(repeated.ok).toBe(false);
    expect(repeated.state).toBe(state);
    expect(state.balance).toBe(28_800);
  });

  it("resetează limita săptămânală, dar nu limita produselor unice", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "onlineBuy", product: "mobile-data" });
    expect(
      applyAction(state, { type: "onlineBuy", product: "mobile-data" }).ok,
    ).toBe(false);
    state = finishStory(state);
    state = act(state, { type: "freePlay" });
    expect(state).toMatchObject({ week: 2, currentPlace: "home" });
    state = act(state, { type: "onlineBuy", product: "mobile-data" });
    expect(state.onlineOrders.map((order) => order.week)).toEqual([1, 2]);
  });

  it("include transportul și comenzile online în cheltuielile raportului", () => {
    let state = act(createGame(profile), { type: "start" });
    state = act(state, { type: "ride", to: "school", provider: "bolt" });
    state = act(state, { type: "onlineBuy", product: "ebook" });
    state = finishStory(state);

    expect(state.reports[0].spending).toBe(21_800);
  });

  it("normalizează o salvare veche fără câmpurile de mobilitate", () => {
    const oldSave: any = act(createGame(profile), { type: "start" });
    delete oldSave.currentPlace;
    delete oldSave.rides;
    delete oldSave.onlineOrders;

    expect(validateSave(oldSave)).toMatchObject({
      currentPlace: "home",
      rides: [],
      onlineOrders: [],
    });
  });

  it("normalizează mobilitatea fără să rescrie raportul unei salvări vechi", () => {
    let oldSave: any = act(createGame(profile), { type: "start" });
    oldSave = finishStory(oldSave);
    const reportBefore = JSON.stringify(oldSave.reports);
    delete oldSave.currentPlace;
    delete oldSave.rides;
    delete oldSave.onlineOrders;

    const restored = validateSave(oldSave);

    expect(restored).not.toBeNull();
    expect(JSON.stringify(restored?.reports)).toBe(reportBefore);
    expect(restored).toMatchObject({
      currentPlace: "home",
      rides: [],
      onlineOrders: [],
    });
  });

  it("resetează explicit locul la intrarea în modul liber", () => {
    let state = act(createGame(profile), { type: "start" });
    for (let day = 1; day <= 4; day += 1) state = completeRequiredDay(state);
    state = act(state, { type: "arrivePlace", place: "cinema" });
    state = completeRequiredDay(state);
    expect(state).toMatchObject({ finished: true, currentPlace: "cinema" });

    state = act(state, { type: "freePlay" });
    expect(state).toMatchObject({ day: 6, currentPlace: "home" });
  });

  it.each([
    ["preț cursă", (s: any) => (s.rides[0].price += 1)],
    ["destinație cursă", (s: any) => (s.rides[0].to = "cinema")],
    ["preț comandă", (s: any) => (s.onlineOrders[0].price += 1)],
    ["chitanță transport", (s: any) => (s.history[1].label = "Cursă falsă")],
    ["decizie online", (s: any) => (s.decisions[1].amount = 0)],
  ])("respinge salvarea cu %s falsificat", (_label, corrupt) => {
    let state: any = act(createGame(profile), { type: "start" });
    state = act(state, { type: "ride", to: "school", provider: "bolt" });
    state = act(state, { type: "onlineBuy", product: "ebook" });
    corrupt(state);

    expect(validateSave(state)).toBeNull();
  });
});
