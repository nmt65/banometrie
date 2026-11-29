export type RideAudioPhase = "idle" | "pickup" | "boarding" | "driving" | "arrival";

export type RideAudioController = {
  start: () => void;
  phase: (phase: RideAudioPhase) => void;
  stop: (immediate?: boolean) => void;
  dispose: () => void;
};

type RideAudioOptions = {
  contextFactory?: () => AudioContext | null;
  isHidden?: () => boolean;
  onVisibilityChange?: (handler: () => void) => () => void;
};

const defaultContextFactory = () => {
  if (typeof window === "undefined") return null;
  const AudioContextConstructor = window.AudioContext
    ?? (window as typeof window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  return AudioContextConstructor ? new AudioContextConstructor() : null;
};

const defaultVisibilityListener = (handler: () => void) => {
  if (typeof document === "undefined") return () => undefined;
  document.addEventListener("visibilitychange", handler);
  return () => document.removeEventListener("visibilitychange", handler);
};

export function createRideAudio(options: RideAudioOptions = {}): RideAudioController {
  const contextFactory = options.contextFactory ?? defaultContextFactory;
  const isHidden = options.isHidden ?? (() => typeof document !== "undefined" && document.hidden);
  const onVisibilityChange = options.onVisibilityChange ?? defaultVisibilityListener;
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let engineLow: OscillatorNode | null = null;
  let engineMid: OscillatorNode | null = null;
  let engineHigh: OscillatorNode | null = null;
  let sources: AudioScheduledSourceNode[] = [];
  let nodes: AudioNode[] = [];
  let activeToken = 0;
  let activePhase: RideAudioPhase | null = null;
  let disposed = false;

  const disconnectGraph = () => {
    for (const source of sources) {
      try { source.stop(); } catch { /* The source may already have ended. */ }
    }
    for (const node of nodes) {
      try { node.disconnect(); } catch { /* A browser may have already disconnected it. */ }
    }
    sources = [];
    nodes = [];
    master = null;
    engineLow = null;
    engineMid = null;
    engineHigh = null;
  };

  const stop = (immediate = false) => {
    activeToken += 1;
    activePhase = null;
    if (!master || !context) {
      disconnectGraph();
      return;
    }
    const graphMaster = master;
    const token = activeToken;
    try {
      const now = context.currentTime;
      graphMaster.gain.cancelScheduledValues(now);
      graphMaster.gain.setValueAtTime(Math.max(0.0001, graphMaster.gain.value), now);
      graphMaster.gain.exponentialRampToValueAtTime(0.0001, now + (immediate ? 0.01 : 0.16));
    } catch { /* Cleanup below still releases every node. */ }
    if (immediate) disconnectGraph();
    else globalThis.setTimeout(() => {
      if (activeToken === token && master === graphMaster) disconnectGraph();
    }, 180);
  };

  const addNoise = (audio: AudioContext, lengthSeconds: number) => {
    const length = Math.max(1, Math.floor(audio.sampleRate * lengthSeconds));
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    sources.push(source);
    nodes.push(source);
    return source;
  };

  const createEngine = (audio: AudioContext) => {
    const now = audio.currentTime;
    const output = audio.createGain();
    output.gain.setValueAtTime(0.0001, now);
    output.gain.exponentialRampToValueAtTime(0.46, now + 0.18);
    output.connect(audio.destination);
    master = output;
    nodes.push(output);

    const bodyFilter = audio.createBiquadFilter();
    bodyFilter.type = "lowpass";
    bodyFilter.frequency.setValueAtTime(1400, now);
    bodyFilter.Q.setValueAtTime(0.7, now);
    bodyFilter.connect(output);
    nodes.push(bodyFilter);

    const low = audio.createOscillator();
    const lowGain = audio.createGain();
    low.type = "triangle";
    low.frequency.setValueAtTime(70, now);
    low.frequency.exponentialRampToValueAtTime(86, now + 0.24);
    lowGain.gain.setValueAtTime(0.08, now);
    low.connect(lowGain);
    lowGain.connect(bodyFilter);

    const mid = audio.createOscillator();
    const midGain = audio.createGain();
    mid.type = "sawtooth";
    mid.frequency.setValueAtTime(280, now);
    mid.frequency.exponentialRampToValueAtTime(344, now + 0.24);
    midGain.gain.setValueAtTime(0.14, now);
    mid.connect(midGain);
    midGain.connect(bodyFilter);

    const high = audio.createOscillator();
    const highGain = audio.createGain();
    high.type = "triangle";
    high.frequency.setValueAtTime(560, now);
    high.frequency.exponentialRampToValueAtTime(688, now + 0.24);
    highGain.gain.setValueAtTime(0.06, now);
    high.connect(highGain);
    highGain.connect(bodyFilter);

    const road = addNoise(audio, 0.7);
    const roadFilter = audio.createBiquadFilter();
    const roadGain = audio.createGain();
    road.loop = true;
    roadFilter.type = "bandpass";
    roadFilter.frequency.setValueAtTime(720, now);
    roadFilter.Q.setValueAtTime(0.7, now);
    roadGain.gain.setValueAtTime(0.03, now);
    road.connect(roadFilter);
    roadFilter.connect(roadGain);
    roadGain.connect(output);

    engineLow = low;
    engineMid = mid;
    engineHigh = high;
    sources.push(low, mid, high);
    nodes.push(low, lowGain, mid, midGain, high, highGain, roadFilter, roadGain);
    low.start();
    mid.start();
    high.start();
    road.start();
  };

  const doorFoley = () => {
    if (!context || !master) return;
    const now = context.currentTime;
    const thud = addNoise(context, 0.12);
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(620, now);
    filter.Q.setValueAtTime(0.75, now);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    thud.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    nodes.push(filter, gain);
    thud.start();
    thud.stop(now + 0.12);
  };

  const brakeFoley = () => {
    if (!context || !master) return;
    const now = context.currentTime;
    const brake = addNoise(context, 0.35);
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1180, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.32);
    filter.Q.setValueAtTime(1.6, now);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    brake.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    nodes.push(filter, gain);
    brake.start();
    brake.stop(now + 0.35);
  };

  const phase = (next: RideAudioPhase) => {
    if (!context || !master || !engineLow || !engineMid || !engineHigh || !activeToken) return;
    activePhase = next;
    try {
      const now = context.currentTime;
      const frequencies: Record<RideAudioPhase, [number, number, number]> = {
        idle: [70, 280, 560],
        pickup: [86, 344, 688],
        boarding: [72, 288, 576],
        driving: [112, 448, 896],
        arrival: [64, 256, 512],
      };
      const [low, mid, high] = frequencies[next];
      engineLow.frequency.setTargetAtTime(low, now, 0.12);
      engineMid.frequency.setTargetAtTime(mid, now, 0.1);
      engineHigh.frequency.setTargetAtTime(high, now, 0.12);
      if (next === "boarding") doorFoley();
      if (next === "arrival") {
        brakeFoley();
        const token = activeToken;
        globalThis.setTimeout(() => {
          if (activeToken === token) stop();
        }, 520);
      }
    } catch { /* Audio must never interfere with the trip. */ }
  };

  const start = () => {
    if (disposed || isHidden()) return;
    try {
      try {
        const session = (globalThis.navigator as Navigator & {audioSession?: {type: string}} | undefined)?.audioSession;
        if (session && session.type !== "playback") session.type = "playback";
      } catch { /* Older Safari versions do not expose a writable audio session. */ }
      context ??= contextFactory();
      if (!context) return;
      void context.resume().catch(() => undefined);
      disconnectGraph();
      activeToken += 1;
      createEngine(context);
      phase("idle");
      const token=activeToken;
      globalThis.setTimeout(()=>{if(activeToken===token&&activePhase==="idle")phase("pickup");},90);
    } catch {
      disconnectGraph();
    }
  };

  const removeVisibilityListener = onVisibilityChange(() => {
    if (!isHidden()) return;
    stop(true);
    if (context?.state === "running") void context.suspend().catch(() => undefined);
  });

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    removeVisibilityListener();
    stop(true);
  };

  return {start, phase, stop, dispose};
}

let sharedRideAudio: RideAudioController | null = null;

export function getSharedRideAudio() {
  sharedRideAudio ??= createRideAudio();
  return sharedRideAudio;
}
