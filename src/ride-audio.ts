export type RideAudioPhase = "pickup" | "boarding" | "driving" | "arrival";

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
  let engineHigh: OscillatorNode | null = null;
  let sources: AudioScheduledSourceNode[] = [];
  let nodes: AudioNode[] = [];
  let activeToken = 0;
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
    engineHigh = null;
  };

  const stop = (immediate = false) => {
    activeToken += 1;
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
    output.gain.exponentialRampToValueAtTime(0.15, now + 0.22);
    output.connect(audio.destination);
    master = output;
    nodes.push(output);

    const bodyFilter = audio.createBiquadFilter();
    bodyFilter.type = "lowpass";
    bodyFilter.frequency.setValueAtTime(320, now);
    bodyFilter.Q.setValueAtTime(1.2, now);
    bodyFilter.connect(output);
    nodes.push(bodyFilter);

    const low = audio.createOscillator();
    const lowGain = audio.createGain();
    low.type = "triangle";
    low.frequency.setValueAtTime(52, now);
    low.frequency.exponentialRampToValueAtTime(64, now + 0.28);
    lowGain.gain.setValueAtTime(0.15, now);
    low.connect(lowGain);
    lowGain.connect(bodyFilter);

    const high = audio.createOscillator();
    const highGain = audio.createGain();
    high.type = "sine";
    high.frequency.setValueAtTime(104, now);
    high.frequency.exponentialRampToValueAtTime(128, now + 0.28);
    highGain.gain.setValueAtTime(0.06, now);
    high.connect(highGain);
    highGain.connect(bodyFilter);

    const road = addNoise(audio, 0.7);
    const roadFilter = audio.createBiquadFilter();
    const roadGain = audio.createGain();
    road.loop = true;
    roadFilter.type = "bandpass";
    roadFilter.frequency.setValueAtTime(180, now);
    roadFilter.Q.setValueAtTime(0.8, now);
    roadGain.gain.setValueAtTime(0.02, now);
    road.connect(roadFilter);
    roadFilter.connect(roadGain);
    roadGain.connect(output);

    engineLow = low;
    engineHigh = high;
    sources.push(low, high);
    nodes.push(low, lowGain, high, highGain, roadFilter, roadGain);
    low.start();
    high.start();
    road.start();
  };

  const doorFoley = () => {
    if (!context || !master) return;
    const now = context.currentTime;
    const thud = addNoise(context, 0.12);
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, now);
    gain.gain.setValueAtTime(0.1, now);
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
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.32);
    filter.Q.setValueAtTime(2.2, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    brake.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    nodes.push(filter, gain);
    brake.start();
    brake.stop(now + 0.35);
  };

  const phase = (next: RideAudioPhase) => {
    if (!context || !master || !engineLow || !engineHigh || !activeToken) return;
    try {
      const now = context.currentTime;
      const frequencies: Record<RideAudioPhase, [number, number]> = {
        pickup: [64, 128],
        boarding: [48, 96],
        driving: [78, 156],
        arrival: [44, 88],
      };
      const [low, high] = frequencies[next];
      engineLow.frequency.setTargetAtTime(low, now, 0.12);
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
      phase("pickup");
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
