import {afterEach, describe, expect, it, vi} from "vitest";
import {createRideAudio} from "../src/ride-audio";
import {rideArrivalDelay} from "../src/world";

class FakeParam {
  value = 0;
  events: Array<[string, number, number]> = [];
  cancelScheduledValues(time: number) { this.events.push(["cancel", 0, time]); }
  setValueAtTime(value: number, time: number) { this.value = value; this.events.push(["set", value, time]); }
  linearRampToValueAtTime(value: number, time: number) { this.value = value; this.events.push(["linear", value, time]); }
  exponentialRampToValueAtTime(value: number, time: number) { this.value = value; this.events.push(["exponential", value, time]); }
  setTargetAtTime(value: number, time: number, constant: number) { this.value = value; this.events.push(["target", value, time + constant]); }
}

class FakeNode {
  connections: unknown[] = [];
  disconnected = false;
  connect(node: unknown) { this.connections.push(node); return node; }
  disconnect() { this.disconnected = true; }
}

class FakeGain extends FakeNode { gain = new FakeParam(); }
class FakeFilter extends FakeNode {
  type: BiquadFilterType = "lowpass";
  frequency = new FakeParam();
  Q = new FakeParam();
}
class FakeSource extends FakeNode {
  type: OscillatorType = "sine";
  frequency = new FakeParam();
  detune = new FakeParam();
  buffer: unknown = null;
  loop = false;
  started = false;
  stopped = false;
  start() { this.started = true; }
  stop() { this.stopped = true; }
}

function fakeContext() {
  const gains: FakeGain[] = [];
  const filters: FakeFilter[] = [];
  const sources: FakeSource[] = [];
  const calls: string[] = [];
  const context = {
    currentTime: 3,
    state: "suspended",
    destination: new FakeNode(),
    resume: vi.fn(async () => { calls.push("resume"); context.state = "running"; }),
    suspend: vi.fn(async () => { context.state = "suspended"; }),
    createGain: () => { const node = new FakeGain(); gains.push(node); return node; },
    createBiquadFilter: () => { const node = new FakeFilter(); filters.push(node); return node; },
    createOscillator: () => { const node = new FakeSource(); const start=node.start.bind(node);node.start=()=>{calls.push("start");start();};sources.push(node); return node; },
    createBuffer: (_channels: number, length: number) => ({getChannelData: () => new Float32Array(length)}),
    createBufferSource: () => { const node = new FakeSource(); const start=node.start.bind(node);node.start=()=>{calls.push("start");start();};sources.push(node); return node; },
    sampleRate: 8000,
  };
  return {context, gains, filters, sources, calls};
}

afterEach(() => vi.useRealTimers());

describe("ride audio", () => {
  it("reserves an arrival tail whenever ride sound is enabled", () => {
    expect(rideArrivalDelay(true, false)).toBe(400);
    expect(rideArrivalDelay(false, false)).toBe(0);
    expect(rideArrivalDelay(true, true)).toBe(400);
  });

  it("creates audio only for a started ride and reuses its context on later rides", () => {
    const graph = fakeContext();
    const factory = vi.fn(() => graph.context);
    const audio = createRideAudio({contextFactory: factory, isHidden: () => false});

    expect(factory).not.toHaveBeenCalled();
    audio.start();
    audio.stop(true);
    audio.start();

    expect(factory).toHaveBeenCalledTimes(1);
    expect(graph.context.resume).toHaveBeenCalledTimes(2);
    expect(graph.sources.filter((source) => source.started).length).toBeGreaterThanOrEqual(4);
    expect(graph.calls.indexOf("resume")).toBeLessThan(graph.calls.indexOf("start"));
  });

  it("selects the playback audio session before resuming a ride", () => {
    const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
    const navigatorValue = {audioSession: {type: "auto"}};
    Object.defineProperty(globalThis, "navigator", {configurable: true, value: navigatorValue});
    try {
      const graph = fakeContext();
      const audio = createRideAudio({contextFactory: () => graph.context, isHidden: () => false});
      audio.start();
      expect(navigatorValue.audioSession.type).toBe("playback");
      audio.dispose();
    } finally {
      if (originalNavigator) Object.defineProperty(globalThis, "navigator", originalNavigator);
      else delete (globalThis as {navigator?: unknown}).navigator;
    }
  });

  it("puts useful engine energy in the 250–1200 Hz range without overpowering narration", () => {
    vi.useFakeTimers();
    const graph = fakeContext();
    const audio = createRideAudio({contextFactory: () => graph.context, isHidden: () => false});

    audio.start();
    audio.phase("idle");
    audio.phase("boarding");
    audio.phase("driving");
    audio.phase("arrival");

    const scheduledFrequencies = graph.sources.flatMap((source) => source.frequency.events.map((event) => event[1]));
    const phoneAudibleFrequencies = scheduledFrequencies.filter((frequency) => frequency >= 250 && frequency <= 1200);
    expect(phoneAudibleFrequencies.length).toBeGreaterThanOrEqual(6);
    expect(Math.max(...phoneAudibleFrequencies)).toBeGreaterThanOrEqual(700);
    expect(graph.sources.some(source=>source.frequency.events.some(event=>event[0]==="target"&&event[1]===280))).toBe(true);
    const peak = (gain: FakeGain) => Math.max(...gain.gain.events.map((event) => event[1]));
    const masterPeak = peak(graph.gains[0]);
    const engineFundamentalPeak = masterPeak * peak(graph.gains[1]);
    const combinedSourcePeak = graph.gains.slice(1).reduce((sum, gain) => sum + masterPeak * peak(gain), 0);
    expect(engineFundamentalPeak).toBeGreaterThanOrEqual(0.008);
    expect(engineFundamentalPeak).toBeLessThanOrEqual(0.04);
    expect(combinedSourcePeak).toBeLessThanOrEqual(0.3);
    vi.advanceTimersByTime(750);
    expect(graph.sources.every((source) => source.stopped)).toBe(true);
  });

  it("stops and suspends when the page becomes hidden", () => {
    const graph = fakeContext();
    let visibilityHandler = () => undefined;
    const audio = createRideAudio({
      contextFactory: () => graph.context,
      isHidden: () => true,
      onVisibilityChange: (handler) => { visibilityHandler = handler; return () => undefined; },
    });

    audio.start();
    expect(graph.sources).toHaveLength(0);

    // Start while visible, then hide the page.
    audio.dispose();
    let hidden = false;
    const active = createRideAudio({
      contextFactory: () => graph.context,
      isHidden: () => hidden,
      onVisibilityChange: (handler) => { visibilityHandler = handler; return () => undefined; },
    });
    active.start();
    hidden = true;
    visibilityHandler();

    expect(graph.sources.every((source) => source.stopped)).toBe(true);
    expect(graph.context.suspend).toHaveBeenCalled();
  });

  it("fails silently when Web Audio is unavailable or throws", () => {
    const missing = createRideAudio({contextFactory: () => null, isHidden: () => false});
    const broken = createRideAudio({contextFactory: () => { throw new Error("blocked"); }, isHidden: () => false});

    expect(() => {
      missing.start();
      missing.phase("driving");
      missing.stop();
      broken.start();
      broken.dispose();
    }).not.toThrow();
  });

  it("does not let an old arrival timer stop a newly started ride", () => {
    vi.useFakeTimers();
    const graph = fakeContext();
    const audio = createRideAudio({contextFactory: () => graph.context, isHidden: () => false});

    audio.start();
    audio.phase("arrival");
    vi.advanceTimersByTime(100);
    audio.start();
    const freshSources = graph.sources.slice(-3);
    vi.advanceTimersByTime(1000);

    expect(freshSources.some((source) => !source.stopped)).toBe(true);
  });
});
