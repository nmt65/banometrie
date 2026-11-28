import catalog from "./voice-catalog.json";
import availableIds from "./voice-availability.json";

type VoiceEntry = {
  id: string;
  speaker: string;
  voice: string;
  text: string;
};

const AUDIO_ASSETS: Record<string,string> = {"avatar-0": "./voices/avatar-0.mp3", "avatar-1": "./voices/avatar-1.mp3", "avatar-2": "./voices/avatar-2.mp3", "avatar-3": "./voices/avatar-3.mp3", "avatar-4": "./voices/avatar-4.mp3", "avatar-5": "./voices/avatar-5.mp3", "home": "./voices/home.mp3", "school": "./voices/school.mp3", "bank": "./voices/bank.mp3", "market": "./voices/market.mp3", "clothes": "./voices/clothes.mp3", "cinema": "./voices/cinema.mp3", "friday": "./voices/friday.mp3", "business": "./voices/business.mp3"};

const STORAGE_KEY = "pv-voices";
const voices = new Map(
  (catalog as VoiceEntry[]).map((entry) => [entry.id, entry]),
);
const available = new Set(availableIds as string[]);
let activeAudio: HTMLAudioElement | null = null;
let memoryEnabled = true;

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
  let audio: HTMLAudioElement | null = null;
  try {
    audio = new AudioConstructor(AUDIO_ASSETS[id]);
    audio.preload = "none";
    activeAudio = audio;
    await Promise.resolve(audio.play());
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
  const button = available.has(id)
    ? `<button class="btn text-btn voice-button" type="button" data-action="voice" data-voice="${safeId}" aria-label="Ascultă ${speaker}" aria-describedby="${transcriptId}">Ascultă</button>`
    : "";
  return `<div class="voice-prompt">${button}<p class="voice-transcript" id="${transcriptId}"><strong>${speaker}:</strong> ${text}</p></div>`;
}
