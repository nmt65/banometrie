import { validateSave, type GameState } from "./engine";
import { postTest, preTest, transferTest, type AssessmentResult } from "./assessment";
import {getQuestion} from './content';

const GAME_KEY = "pana-vineri-v1";
const ASSESSMENTS_KEY = "pv-assessments";
const FOLLOWUP_KEY = "pv-followup";
const assessmentBanks = { pre: preTest, post: postTest, transfer: transferTest } as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAssessment(value: unknown): value is AssessmentResult {
  if (!isRecord(value) || (value.phase !== "pre" && value.phase !== "post" && value.phase !== "transfer")) return false;
  const questions = assessmentBanks[value.phase];
  if (!Array.isArray(value.answers) || value.answers.length !== questions.length) return false;
  if (!value.answers.every((answer, index) => Number.isInteger(answer) && answer >= 0 && answer < questions[index].options.length))
    return false;
  if (!Number.isInteger(value.total) || value.total !== questions.length) return false;
  const computedScore = value.answers.reduce(
    (score, answer, index) => score + Number(answer === questions[index].correct),
    0,
  );
  if (!Number.isInteger(value.score) || value.score !== computedScore) return false;
  if (typeof value.completedAt !== "string" || value.completedAt.length > 40) return false;
  const timestamp = Date.parse(value.completedAt);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString() === value.completedAt;
}

export function readGame(): GameState | null {
  try {
    const state=validateSave(JSON.parse(localStorage.getItem(GAME_KEY) || "null"));
    if(state)getQuestion(1,'Matematică',state.profile.grade);
    return state;
  } catch {
    return null;
  }
}

export function saveGame(state: GameState): boolean {
  try {
    if (!validateSave(state)) return false;
    localStorage.setItem(GAME_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearGame(): boolean {
  let success = true;
  for (const key of [GAME_KEY, ASSESSMENTS_KEY, FOLLOWUP_KEY]) {
    try {
      localStorage.removeItem(key);
    } catch {
      success = false;
    }
  }
  return success;
}

export function readAssessments(): AssessmentResult[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(ASSESSMENTS_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    const latest = new Map<AssessmentResult["phase"], AssessmentResult>();
    for (const candidate of parsed) {
      if (!isAssessment(candidate)) continue;
      const current = latest.get(candidate.phase);
      if (!current || candidate.completedAt > current.completedAt) {
        latest.set(candidate.phase, { ...candidate, answers: [...candidate.answers] });
      }
    }
    return [...latest.values()];
  } catch {
    return [];
  }
}

export function saveAssessments(results: AssessmentResult[]): boolean {
  try {
    if (!Array.isArray(results) || !results.every(isAssessment)) return false;
    if (new Set(results.map((result) => result.phase)).size !== results.length) return false;
    localStorage.setItem(ASSESSMENTS_KEY, JSON.stringify(results));
    return true;
  } catch {
    return false;
  }
}
