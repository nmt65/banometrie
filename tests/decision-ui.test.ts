import { describe, expect, it } from "vitest";
import { createGame, type GameState } from "../src/engine";
import { reportView } from "../src/decision-ui";

function stateWithTransfer(label: string, transferredAmount?: number): GameState {
  const game = createGame({
    nickname: "Test",
    grade: "VII",
    goal: "reserve",
    skin: "#fff",
    hair: "#000",
    shirt: "original",
    style: 0,
    accessory: "none",
  });
  game.started = true;
  game.balance = 30_000;
  game.needs = 20_000;
  game.reserve = 2_700;
  game.history = [
    { day: 1, label: "Bugetul familiei virtuale", amount: 30_000, kind: "budget" },
    { day: 1, label, amount: 0, kind: "reserve", ...(transferredAmount === undefined ? {} : { transferredAmount }) },
  ];
  game.reports = [{
    id: "week:1", week: 1, fromDay: 1, toDay: 5,
    closingBalance: 30_000, needs: 20_000, reserve: 2_700, available: 7_300,
    depositPrincipal: 0, income: 30_000, spending: 0,
    decisionIds: [], historyLength: 2, decisionLength: 0,
  }];
  return game;
}

describe("raportul financiar din interfață", () => {
  it.each([
    ["Transfer în rezervă: 700", undefined, "Alocare în rezervă", "7 lei"],
    ["Alocare în rezervă", 1_000, "Alocare în rezervă", "10 lei"],
    ["Eliberare din rezervă", -50, "Eliberare din rezervă", "0,5 lei"],
  ] as const)("prezintă transferul %s o singură dată", (label, amount, expectedLabel, expectedMoney) => {
    const html = reportView(stateWithTransfer(label, amount), "week:1");
    expect(html).toContain(expectedLabel);
    expect(html).toContain(expectedMoney);
    expect(html).toContain("totalul banilor nu se schimbă");
    expect(html).not.toContain("Transfer în rezervă: 700");
    expect(html).not.toContain("<b>0 lei</b>");
  });
});
