import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { scoreAssessment } from "../src/assessment";
import { createGame } from "../src/engine";
import { restoreLegacyTransfer } from "../src/legacy-transfer";
import { readAssessments, readGame } from "../src/storage";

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

const makeGame = (nickname: string) =>
  createGame({
    nickname,
    grade: "VII",
    goal: "concert",
    skin: "#edbd93",
    hair: "#684638",
    shirt: "#a39aca",
    style: 0,
    accessory: "none",
  });

const transferHash = (payload: unknown) =>
  `#pv-transfer=${encodeURIComponent(JSON.stringify(payload))}`;

let replaceState: ReturnType<typeof vi.fn>;

beforeEach(() => {
  Object.defineProperty(globalThis, "localStorage", {
    value: new MemoryStorage(),
    configurable: true,
  });
  replaceState = vi.fn();
  Object.defineProperty(globalThis, "history", {
    value: { replaceState },
    configurable: true,
  });
  Object.defineProperty(globalThis, "location", {
    value: {
      hash: "",
      pathname: "/joaca",
      search: "?sursa=veche",
    },
    configurable: true,
  });
});

describe("restoreLegacyTransfer", () => {
  it("restaurează salvarea validă, seed-ul și evaluările", () => {
    const save = makeGame("Transferat");
    const assessment = scoreAssessment("pre", [1, 0, 1, 1, 0]);
    location.hash = transferHash({
      save,
      seed: "fb382c7d-1164-4a73-b62e-84ee25918e61",
      assessments: [assessment],
    });

    expect(restoreLegacyTransfer()).toBe(true);
    expect(readGame()?.profile.nickname).toBe("Transferat");
    expect(localStorage.getItem("pv-question-seed")).toBe(
      "fb382c7d-1164-4a73-b62e-84ee25918e61",
    );
    expect(readAssessments()).toEqual([assessment]);
    expect(replaceState).toHaveBeenCalledWith(null, "", "/joaca?sursa=veche");
  });

  it("șterge fragmentul dar ignoră un transfer corupt", () => {
    location.hash = "#pv-transfer=%7Bnu-e-json";

    expect(restoreLegacyTransfer()).toBe(false);
    expect(readGame()).toBeNull();
    expect(replaceState).toHaveBeenCalledWith(null, "", "/joaca?sursa=veche");
  });

  it("nu suprascrie progresul local existent", () => {
    const local = makeGame("Local");
    localStorage.setItem("pana-vineri-v1", JSON.stringify(local));
    location.hash = transferHash({ save: makeGame("Vechi"), seed: "old-seed" });

    expect(restoreLegacyTransfer()).toBe(false);
    expect(readGame()?.profile.nickname).toBe("Local");
    expect(localStorage.getItem("pv-question-seed")).toBeNull();
    expect(replaceState).toHaveBeenCalledOnce();
  });

  it("respinge seed-uri necontrolate fără a pierde salvarea validă", () => {
    location.hash = transferHash({ save: makeGame("Valid"), seed: "x".repeat(129) });

    expect(restoreLegacyTransfer()).toBe(true);
    expect(readGame()?.profile.nickname).toBe("Valid");
    expect(localStorage.getItem("pv-question-seed")).toBeNull();
  });
});

describe("artefactele de redirecționare legacy", () => {
  let html = "";
  let worker = "";

  beforeAll(() => {
    const output = mkdtempSync(join(tmpdir(), "pv-legacy-"));
    execFileSync(process.execPath, ["scripts/create-legacy-redirect.mjs", output]);
    html = readFileSync(join(output, "index.html"), "utf8");
    worker = readFileSync(join(output, "sw.js"), "utf8");
  });

  it("transferă jocul valid chiar dacă evaluările opționale sunt corupte", () => {
    const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    expect(script).toBeTruthy();
    let redirectedTo = "";
    const values: Record<string, string> = {
      "pana-vineri-v1": JSON.stringify({ marker: "valid-game" }),
      "pv-assessments": "{broken",
    };
    vm.runInNewContext(script!, {
      localStorage: { getItem: (key: string) => values[key] ?? null },
      location: { replace: (url: string) => (redirectedTo = url) },
      encodeURIComponent,
      JSON,
    });

    const encoded = redirectedTo.split("#pv-transfer=")[1];
    expect(JSON.parse(decodeURIComponent(encoded))).toEqual({
      save: { marker: "valid-game" },
    });
  });

  it("șterge cache-ul vechi și reîncarcă numai filele din propriul scope", async () => {
    const listeners = new Map<string, (event: any) => void>();
    const inScopeNavigate = vi.fn(() => Promise.resolve());
    const otherRepoNavigate = vi.fn(() => Promise.resolve());
    const deleteCache = vi.fn(() => Promise.resolve(true));
    const self = {
      registration: { scope: "https://nmt65.github.io/banometrie/" },
      addEventListener: (type: string, listener: (event: any) => void) =>
        listeners.set(type, listener),
      skipWaiting: vi.fn(),
      clients: {
        claim: vi.fn(() => Promise.resolve()),
        matchAll: vi.fn(() =>
          Promise.resolve([
            {
              url: "https://nmt65.github.io/banometrie/",
              navigate: inScopeNavigate,
            },
            {
              url: "https://nmt65.github.io/another-project/",
              navigate: otherRepoNavigate,
            },
          ]),
        ),
      },
    };
    vm.runInNewContext(worker, {
      self,
      caches: {
        keys: () => Promise.resolve(["pana-vineri-deadbeef", "unrelated-cache"]),
        delete: deleteCache,
      },
      fetch: vi.fn(),
      Request,
      Response,
      Date,
      Promise,
    });
    let activation: Promise<void> | undefined;
    listeners.get("activate")!({ waitUntil: (promise: Promise<void>) => (activation = promise) });
    await activation;

    expect(deleteCache).toHaveBeenCalledWith("pana-vineri-deadbeef");
    expect(deleteCache).not.toHaveBeenCalledWith("unrelated-cache");
    expect(inScopeNavigate).toHaveBeenCalledOnce();
    expect(otherRepoNavigate).not.toHaveBeenCalled();
  });
});
