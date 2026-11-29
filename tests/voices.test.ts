import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/voice-availability.json", () => ({
  default: ["home", "school"],
}));

class MemoryStorage {
  data = new Map<string, string>();

  getItem(key: string) {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

class FakeAudio {
  static instances: FakeAudio[] = [];
  currentTime = 4;
  pause = vi.fn();
  play = vi.fn().mockResolvedValue(undefined);

  constructor(public src: string) {
    FakeAudio.instances.push(this);
  }
}

describe("vocile preînregistrate", () => {
  afterEach(()=>vi.unstubAllGlobals());
  beforeEach(async () => {
    vi.resetModules();
    FakeAudio.instances = [];
    vi.stubGlobal("localStorage", new MemoryStorage());
    vi.stubGlobal("Audio", FakeAudio);
  });

  it("este activat implicit și păstrează alegerea utilizatorului", async () => {
    const { getVoicesEnabled, setVoicesEnabled } = await import("../src/voices");

    expect(getVoicesEnabled()).toBe(true);
    setVoicesEnabled(false);
    expect(getVoicesEnabled()).toBe(false);
    expect(localStorage.getItem("pv-voices")).toBe("false");
    setVoicesEnabled(true);
    expect(getVoicesEnabled()).toBe(true);
  });

  it("redă o singură înregistrare și o oprește de la început", async () => {
    const { playVoice, stopVoice } = await import("../src/voices");

    await expect(playVoice("home")).resolves.toBe(true);
    const first = FakeAudio.instances[0];
    expect(first.src).toBe("./voices/home.mp3");

    await expect(playVoice("school")).resolves.toBe(true);
    expect(first.pause).toHaveBeenCalledOnce();
    expect(first.currentTime).toBe(0);

    const second = FakeAudio.instances[1];
    stopVoice();
    expect(second.pause).toHaveBeenCalledOnce();
    expect(second.currentTime).toBe(0);
  });

  it("nu pornește audio pentru o voce necunoscută, indisponibilă sau dezactivată", async () => {
    const { playVoice, setVoicesEnabled } = await import("../src/voices");

    await expect(playVoice("necunoscut")).resolves.toBe(false);
    await expect(playVoice("bank")).resolves.toBe(false);
    setVoicesEnabled(false);
    await expect(playVoice("home")).resolves.toBe(false);
    expect(FakeAudio.instances).toHaveLength(0);
  });

  it("nu blochează jocul când audio lipsește sau redarea este refuzată", async () => {
    const { playVoice } = await import("../src/voices");

    vi.stubGlobal("Audio", undefined);
    await expect(playVoice("home")).resolves.toBe(false);

    vi.stubGlobal(
      "Audio",
      class extends FakeAudio {
        override play = vi.fn().mockRejectedValue(new Error("blocked"));
      },
    );
    await expect(playVoice("home")).resolves.toBe(false);
  });

  it("afișează replica fără buton de redare manuală", async () => {
    const { voiceButton } = await import("../src/voices");

    const html = voiceButton("home");
    expect(html).not.toContain("<button");
    expect(html).toContain('id="voice-transcript-home"');
    expect(html).toContain("Bună dimineața!");
    const unavailable = voiceButton("bank");
    expect(unavailable).not.toContain("<button");
    expect(unavailable).toContain("Consilierul bancar:");
    expect(voiceButton("necunoscut")).toBe("");
  });
  it("pregătește sunetul la interacțiune și redă automat prin același context audio", async()=>{
    const source={buffer:null,connect:vi.fn(),start:vi.fn(),stop:vi.fn(),disconnect:vi.fn(),onended:null};
    class Context {state='suspended';destination={};resume=vi.fn(async()=>{this.state='running';});decodeAudioData=vi.fn(async()=>({}));createBufferSource=vi.fn(()=>source);}
    vi.stubGlobal('AudioContext',Context);
    vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})));
    const {primeVoices,playVoice,stopVoice}=await import('../src/voices');
    primeVoices();await expect(playVoice('home')).resolves.toBe(true);
    expect(source.start).toHaveBeenCalledOnce();expect(FakeAudio.instances).toHaveLength(0);
    stopVoice();expect(source.stop).toHaveBeenCalledOnce();
  });
  it("nu pornește o replică încărcată târziu după ce ai ieșit din conversație", async()=>{
    const start=vi.fn();let resolveDecode!:(buffer:AudioBuffer)=>void;
    class Context {state='running';destination={};resume=vi.fn(async()=>{});decodeAudioData=vi.fn(()=>new Promise<AudioBuffer>(resolve=>{resolveDecode=resolve;}));createBufferSource=vi.fn(()=>({connect:vi.fn(),start}));}
    vi.stubGlobal('AudioContext',Context);
    vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})));
    const {primeVoices,playVoice,stopVoice}=await import('../src/voices');
    primeVoices();const pending=playVoice('home');
    await vi.waitFor(()=>expect(resolveDecode).toBeTypeOf('function'));
    stopVoice();resolveDecode({} as AudioBuffer);
    await expect(pending).resolves.toBe(false);expect(start).not.toHaveBeenCalled();
  });

});
