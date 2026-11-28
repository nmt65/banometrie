import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearGame,
  readAssessments,
  saveAssessments,
  readGame,
  saveGame,
} from "../src/storage";
import { createGame } from "../src/engine";
import type { AssessmentResult } from "../src/assessment";

class MemoryStorage {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

const validPre: AssessmentResult = {
  phase: "pre",
  answers: [1, 0, 1, 1, 0],
  score: 5,
  total: 5,
  completedAt: "2026-11-28T10:00:00.000Z",
};

beforeEach(() => {
  Object.defineProperty(globalThis, "localStorage", {
    value: new MemoryStorage(),
    configurable: true,
  });
});

it("respinge o salvare cu nivel școlar necunoscut înainte de deschiderea școlii", () => {
  const state = createGame({
    nickname: "Nor",
    grade: "invalid",
    goal: "concert",
    skin: "#edbd93",
    hair: "#684638",
    shirt: "#a39aca",
    style: 0,
    accessory: "none",
  });
  localStorage.setItem("pana-vineri-v1", JSON.stringify(state));
  expect(readGame()).toBeNull();
});

describe("readAssessments", () => {
  it("păstrează rezultatele valide chiar dacă lista conține valori corupte", () => {
    localStorage.setItem(
      "pv-assessments",
      JSON.stringify([null, validPre, "stricat", {}]),
    );
    expect(readAssessments()).toEqual([validPre]);
  });

  it.each([
    { ...validPre, score: 4.5 },
    { ...validPre, score: 6 },
    { ...validPre, total: 99 },
    { ...validPre, answers: [1] },
    { ...validPre, answers: [99, 0, 1, 1, 0] },
    { ...validPre, score: 4 },
    { ...validPre, completedAt: "cândva" },
  ])("respinge evaluarea inconsistentă %#", (invalid) => {
    localStorage.setItem("pv-assessments", JSON.stringify([invalid]));
    expect(readAssessments()).toEqual([]);
  });

  it("păstrează cel mai recent rezultat valid pentru fiecare fază", () => {
    const newer = { ...validPre, completedAt: "2026-11-28T11:00:00.000Z" };
    localStorage.setItem("pv-assessments", JSON.stringify([newer, validPre]));
    expect(readAssessments()).toEqual([newer]);
  });

  it("revine la lista goală când JSON-ul este invalid sau citirea eșuează", () => {
    localStorage.setItem("pv-assessments", "{");
    expect(readAssessments()).toEqual([]);
    vi.spyOn(localStorage, "getItem").mockImplementation(() => {
      throw new DOMException("blocked");
    });
    expect(readAssessments()).toEqual([]);
  });
});

describe("scriere și resetare", () => {
  it("nu persistă o stare de joc coruptă", () => {
    const state: any = createGame({
      nickname: "Nor",
      grade: "V–VIII",
      goal: "concert",
      skin: "#edbd93",
      hair: "#684638",
      shirt: "#a39aca",
      style: 0,
      accessory: "none",
    });
    state.balance = 99;
    expect(saveGame(state)).toBe(false);
    expect(localStorage.getItem("pana-vineri-v1")).toBeNull();
  });
  it("nu persistă rezultate invalide", () => {
    expect(saveAssessments([{ ...validPre, score: 99 }])).toBe(false);
    expect(localStorage.getItem("pv-assessments")).toBeNull();
  });

  it("șterge toate cheile și raportează succesul", () => {
    for (const key of ["pana-vineri-v1", "pv-assessments", "pv-followup"])
      localStorage.setItem(key, "x");
    expect(clearGame()).toBe(true);
    expect([...(localStorage as unknown as MemoryStorage).data.keys()]).toEqual(
      [],
    );
  });

  it("nu aruncă, încearcă toate cheile și raportează eșecul", () => {
    const remove = vi
      .spyOn(localStorage, "removeItem")
      .mockImplementation((key) => {
        if (key === "pana-vineri-v1") throw new DOMException("blocked");
      });
    expect(() => clearGame()).not.toThrow();
    expect(clearGame()).toBe(false);
    expect(remove).toHaveBeenCalledWith("pana-vineri-v1");
    expect(remove).toHaveBeenCalledWith("pv-assessments");
    expect(remove).toHaveBeenCalledWith("pv-followup");
  });
});
