import catalog from "./voice-catalog.json";
import availableIds from "./voice-availability.json";

type VoiceEntry = {
  id: string;
  speaker: string;
  voice: string;
  text: string;
};

const AUDIO_ASSETS: Record<string,string> = {"avatar-0": "./voices/avatar-0-intro-v3.mp3", "avatar-1": "./voices/avatar-1-intro-v3.mp3", "avatar-2": "./voices/avatar-2-intro-v3.mp3", "avatar-3": "./voices/avatar-3-intro-v3.mp3", "avatar-4": "./voices/avatar-4-intro-v3.mp3", "avatar-5": "./voices/avatar-5-intro-v3.mp3", "home": "./voices/home.mp3", "school": "./voices/school.mp3", "bank": "./voices/bank.mp3", "market": "./voices/market.mp3", "clothes": "./voices/clothes-male-v2.mp3", "cinema": "./voices/cinema.mp3", "friday": "./voices/friday.mp3", "business": "./voices/business.mp3"};

const STORAGE_KEY = "pv-voices";
const voices = new Map(
  (catalog as VoiceEntry[]).map((entry) => [entry.id, entry]),
);
const available = new Set(availableIds as string[]);
let activeAudio: HTMLAudioElement | null = null;
let memoryEnabled = true;
let playbackEpoch = 0;
let voiceContext: AudioContext | null = null;
let activeSource: AudioBufferSourceNode | null = null;
const decodedClips = new Map<string, Promise<AudioBuffer>>();
let iosAudio: HTMLAudioElement | null = null;
let iosUnlocked = false;
let iosUnlock: Promise<void> | null = null;
const appleMobile = () => typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
function sharedIOSAudio(): HTMLAudioElement {
  iosAudio ??= new Audio('./voices/unlock-silence.wav');
  iosAudio.setAttribute?.('playsinline', '');
  if (typeof document !== 'undefined' && !iosAudio.isConnected) {
    iosAudio.hidden = true;
    document.body.append(iosAudio);
  }
  return iosAudio;
}
export function primeVoices(): void {
  if (!getVoicesEnabled()) return;
  try {
    try {
      const session = (globalThis.navigator as Navigator & { audioSession?: { type: string } } | undefined)?.audioSession;
      if (session && session.type !== 'playback') session.type = 'playback';
    } catch { /* Older Safari versions still use the media-element path below. */ }
    if (appleMobile()) {
      if (iosUnlocked || iosUnlock || activeAudio === iosAudio && iosAudio) return;
      const audio = sharedIOSAudio();
      const epoch = playbackEpoch;
      audio.src = './voices/unlock-silence.wav';
      audio.preload = 'auto';
      iosUnlock = new Promise<void>(resolve => {
        let settled = false;
        let deadline: ReturnType<typeof setTimeout>;
        const finish = (unlocked: boolean) => {
          if (settled) return;
          settled = true;
          clearTimeout(deadline);
          audio.removeEventListener?.('playing', onPlaying);
          audio.removeEventListener?.('ended', onPlaying);
          iosUnlocked = unlocked;
          if (unlocked && epoch === playbackEpoch && activeAudio !== audio) { audio.pause(); audio.currentTime = 0; }
          resolve();
        };
        const onPlaying = () => finish(true);
        audio.addEventListener?.('playing', onPlaying, { once: true });
        audio.addEventListener?.('ended', onPlaying, { once: true });
        deadline = setTimeout(() => finish(audio.currentTime > 0), 1200);
        try { void Promise.resolve(audio.play()).then(onPlaying, () => finish(false)); }
        catch { finish(false); }
      }).finally(() => { iosUnlock = null; });
      return;
    }
    const AudioContextConstructor = globalThis.AudioContext ?? (globalThis as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (typeof AudioContextConstructor !== 'function') return;
    voiceContext ??= new AudioContextConstructor();
    void voiceContext.resume().catch(()=>{});
  } catch { /* Transcript remains available if the device blocks sound. */ }
}

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>'"]/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        '"': "&quot;",
      })[character]!,
  );

export function getVoicesEnabled(): boolean {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === null ? memoryEnabled : stored !== "false";
  } catch {
    return memoryEnabled;
  }
}

export function setVoicesEnabled(enabled: boolean): void {
  memoryEnabled = enabled;
  if (!enabled) stopVoice();
  try {
    localStorage.setItem(STORAGE_KEY, String(enabled));
  } catch {
    // Voice playback stays optional when storage is unavailable.
  }
}

export function stopVoice(): void {
  playbackEpoch++;
  if(activeSource){try{activeSource.stop();activeSource.disconnect();}catch{}activeSource=null;}
  const audio = activeAudio;
  activeAudio = null;
  if (!audio) return;
  try {
    audio.pause();
    audio.currentTime = 0;
  } catch {
    // Some browsers expose audio but reject media operations.
  }
}

export async function playVoice(id: string): Promise<boolean> {
  if (!voices.has(id) || !available.has(id) || !getVoicesEnabled())
    return false;
  const AudioConstructor = globalThis.Audio;
  if (typeof AudioConstructor !== "function") return false;

  stopVoice();
  const epoch = playbackEpoch;
  if (voiceContext?.state === 'running') {
    const context = voiceContext;
    try {
      let decoded = decodedClips.get(id);
      if (!decoded) {
        decoded = fetch(AUDIO_ASSETS[id]).then(response=>{if(!response.ok)throw new Error('Audio unavailable');return response.arrayBuffer();}).then(bytes=>context.decodeAudioData(bytes));
        decodedClips.set(id,decoded);
      }
      const buffer = await decoded;
      if(epoch!==playbackEpoch || !getVoicesEnabled())return false;
      const source = context.createBufferSource();source.buffer=buffer;source.connect(context.destination);activeSource=source;
      source.onended=()=>{if(activeSource===source)activeSource=null;};source.start();return true;
    } catch { decodedClips.delete(id); if(epoch!==playbackEpoch)return false; }
  }
  let audio: HTMLAudioElement | null = null;
  try {
    if (appleMobile()) {
      if (iosUnlock) await iosUnlock;
      if (epoch !== playbackEpoch || !getVoicesEnabled()) return false;
      audio = sharedIOSAudio();
      audio.src = AUDIO_ASSETS[id];
    } else audio = new AudioConstructor(AUDIO_ASSETS[id]);
    audio.preload = "auto";
    activeAudio = audio;
    await Promise.resolve(audio.play());
    if (epoch !== playbackEpoch) return false;
    if (activeAudio !== audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // A newer clip, if any, remains active.
      }
      return false;
    }
    return true;
  } catch {
    if (epoch !== playbackEpoch) return false;
    if (appleMobile()) iosUnlocked = false;
    if (audio && activeAudio === audio) stopVoice();
    return false;
  }
}

export function voiceButton(id: string): string {
  const entry = voices.get(id);
  if (!entry) return "";
  const safeId = escapeHtml(entry.id);
  const speaker = escapeHtml(entry.speaker);
  const text = escapeHtml(entry.text);
  const transcriptId = `voice-transcript-${safeId}`;
  return `<div class="voice-prompt"><p class="voice-transcript" id="${transcriptId}"><strong>${speaker}:</strong> ${text}</p></div>`;
}
