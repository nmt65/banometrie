import { strFromU8, unzipSync } from "fflate";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AssessmentResult } from "../src/assessment";
import { createGame, type GameState } from "../src/engine";
import { exportWord } from "../src/report-export";

const originalDocument = globalThis.document;
const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;
const originalLocalStorage = globalThis.localStorage;

function reportState(): GameState {
  const game = createGame({
    nickname: "PseudonimCareNuTrebuieExportat",
    grade: "V-VIII",
    goal: "rezervă",
    skin: "#D69A72",
    hair: "#4B2E2A",
    shirt: "#70CDB4",
    style: 0,
    accessory: "none",
  });
  game.started = true;
  game.finished = true;
  game.day = 5;
  game.week = 1;
  game.balance = 12_500;
  game.needs = 0;
  game.reserve = 3_000;
  game.history = [
    { day: 1, label: "Bugetul familiei virtuale", amount: 30_000, kind: "budget" },
    { day: 1, label: "Transfer în rezervă: 700", amount: 0, kind: "reserve" },
    { day: 1, label: "Hrană economică", amount: -3_000, kind: "food" },
    { day: 2, label: "Bilet la cinema", amount: -2_500, kind: "purchase" },
  ];
  game.decisions = [
    {
      id: "purchase:2:1",
      day: 2,
      kind: "purchase",
      choice: "cinema",
      amount: 2_500,
      alternativeIds: ["skip"],
    },
  ];
  game.reports = [
    {
      id: "week:1",
      week: 1,
      fromDay: 1,
      toDay: 5,
      closingBalance: 12_500,
      needs: 0,
      reserve: 3_000,
      available: 9_500,
      depositPrincipal: 0,
      income: 30_000,
      spending: 17_500,
      decisionIds: ["purchase:2:1"],
      historyLength: 4,
      decisionLength: 1,
    },
  ];
  return game;
}

const assessments: AssessmentResult[] = [
  {
    phase: "pre",
    answers: [1, 0, 1, 1, 0],
    score: 4,
    total: 5,
    completedAt: "2026-11-28T10:00:00.000Z",
  },
  {
    phase: "post",
    answers: [1, 0, 1, 0, 1],
    score: 5,
    total: 5,
    completedAt: "2026-11-28T11:00:00.000Z",
  },
  {
    phase: "transfer",
    answers: [1, 0],
    score: 2,
    total: 2,
    completedAt: "2026-11-28T11:05:00.000Z",
  },
];

afterEach(() => {
  vi.restoreAllMocks();
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: originalDocument,
  });
  URL.createObjectURL = originalCreateObjectURL;
  URL.revokeObjectURL = originalRevokeObjectURL;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: originalLocalStorage,
  });
});

describe("exportul raportului Word", () => {
  it("descarcă un DOCX real și anonim cu toate secțiunile educaționale", async () => {
    let exportedBlob: Blob | undefined;
    const click = vi.fn();
    const remove = vi.fn();
    const appendChild = vi.fn();
    const anchor = { href: "", download: "", click, remove };

    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: {
        createElement: vi.fn(() => anchor),
        body: { appendChild },
      },
    });
    URL.createObjectURL = vi.fn((blob: Blob) => {
      exportedBlob = blob;
      return "blob:raport-word";
    });
    URL.revokeObjectURL = vi.fn();

    const state = reportState();
    state.schoolGrades = [{ day: 1, grade: 10, subject: 'Matematică' }, { day: 2, grade: 6 }];
    await exportWord(state, assessments);

    expect(exportedBlob).toBeInstanceOf(Blob);
    expect(exportedBlob?.type).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    expect(anchor.download).toBe("pana-vineri-raport-educational.docx");
    expect(click).toHaveBeenCalledOnce();

    const archive = unzipSync(
      new Uint8Array(await exportedBlob!.arrayBuffer()),
    );
    const documentXml = strFromU8(archive["word/document.xml"]);
    const footerXml = strFromU8(archive["word/footer1.xml"]);

    expect(documentXml).toContain("Raport educațional Până Vineri");
    expect(documentXml).toContain("Bugetul săptămânii");
    expect(documentXml).toContain("Deciziile mele și efectele lor");
    expect(documentXml).toContain("Glosar financiar");
    expect(documentXml).toContain("Evaluare de cunoștințe");
    expect(documentXml).toContain("Note virtuale din provocări");
    expect(documentXml).toContain("Matematică");
    expect(documentXml).toContain("Materie neînregistrată");
    expect(documentXml).toContain("10/10");
    expect(documentXml).toContain("6/10");
    expect(documentXml).toContain("5,00 lei");
    expect(documentXml).toContain("Reflecție personală");
    expect(documentXml).toContain("30,00 lei");
    expect(documentXml).toContain("Bilet la cinema");
    expect(documentXml).toContain("Rezervă");
    expect(documentXml).toContain("Jurnalul tranzacțiilor");
    expect(documentXml).toContain("Alocare în rezervă");
    expect(documentXml).toContain("7,00 lei");
    expect(documentXml).toContain("Transfer intern: totalul banilor nu se schimbă");
    expect(documentXml).not.toContain("Transfer în rezervă: 700");
    expect(documentXml).not.toContain(">reserve<");
    expect(documentXml).not.toContain(">budget<");
    expect(documentXml).toContain("w:tbl");
    expect(documentXml).toContain("3B6F74");
    expect(documentXml).not.toContain("PseudonimCareNuTrebuieExportat");
    expect(footerXml).toContain("Până Vineri");
  });

  it("include reflecția salvată local fără a inventa răspunsuri", async () => {
    let exportedBlob: Blob | undefined;
    const anchor = { href: "", download: "", click: vi.fn(), remove: vi.fn() };
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: {
        createElement: vi.fn(() => anchor),
        body: { appendChild: vi.fn() },
      },
    });
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: vi.fn(() => JSON.stringify({
          completedAt: "2026-11-29T08:00:00.000Z",
          answers: ["De mai multe ori"],
        })),
      },
    });
    URL.createObjectURL = vi.fn((blob: Blob) => {
      exportedBlob = blob;
      return "blob:raport-word";
    });
    URL.revokeObjectURL = vi.fn();

    await exportWord(reportState(), assessments);
    const archive = unzipSync(new Uint8Array(await exportedBlob!.arrayBuffer()));
    const documentXml = strFromU8(archive["word/document.xml"]);
    expect(documentXml).toContain("Reflecție salvată pe dispozitiv");
    expect(documentXml).toContain("De mai multe ori");
  });

  it("explică lipsa datelor fără a inventa rezultate", async () => {
    let exportedBlob: Blob | undefined;
    const anchor = { href: "", download: "", click: vi.fn(), remove: vi.fn() };
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: {
        createElement: vi.fn(() => anchor),
        body: { appendChild: vi.fn() },
      },
    });
    URL.createObjectURL = vi.fn((blob: Blob) => {
      exportedBlob = blob;
      return "blob:raport-word";
    });
    URL.revokeObjectURL = vi.fn();

    const game = reportState();
    game.reports = [];
    game.decisions = [];
    await exportWord(game, []);

    const archive = unzipSync(
      new Uint8Array(await exportedBlob!.arrayBuffer()),
    );
    const documentXml = strFromU8(archive["word/document.xml"]);
    expect(documentXml).toContain("Nu există încă un raport săptămânal încheiat");
    expect(documentXml).toContain("Nu există încă rezultate de evaluare salvate");
  });
});
