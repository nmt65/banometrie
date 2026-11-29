import { validateSave } from "./engine";
import { readGame, saveAssessments, saveGame } from "./storage";

const TRANSFER_PREFIX = "#pv-transfer=";
const MAX_ENCODED_PAYLOAD_LENGTH = 512_000;
const MAX_SEED_LENGTH = 128;

type LegacyTransferPayload = {
  save?: unknown;
  seed?: unknown;
  assessments?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validSeed(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= MAX_SEED_LENGTH &&
    !/[\u0000-\u001f\u007f]/.test(value)
  );
}

export function restoreLegacyTransfer(): boolean {
  const hash = location.hash;
  if (!hash.startsWith(TRANSFER_PREFIX)) return false;

  history.replaceState(null, "", `${location.pathname}${location.search}`);

  const encoded = hash.slice(TRANSFER_PREFIX.length);
  if (!encoded || encoded.length > MAX_ENCODED_PAYLOAD_LENGTH || readGame()) return false;

  let payload: LegacyTransferPayload;
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(encoded));
    if (!isRecord(parsed)) return false;
    payload = parsed;
  } catch {
    return false;
  }

  const save = validateSave(payload.save);
  if (!save || !saveGame(save)) return false;

  if (validSeed(payload.seed)) {
    try {
      localStorage.setItem("pv-question-seed", payload.seed);
    } catch {
      // The valid game save remains useful when this optional value cannot be written.
    }
  }

  if (Array.isArray(payload.assessments)) {
    saveAssessments(payload.assessments);
  }

  return true;
}
