import { describe, expect, it } from 'vitest';
import {
  answerSort,
  createSortGame,
  getSortCard,
  isSortFinished,
  nextSort,
  renderSortGame,
} from '../src/minigame';

describe('mini-jocul nevoi și dorințe', () => {
  it('pornește de la prima situație fără scor sau feedback', () => {
    const state = createSortGame();
    expect(state).toEqual({ index: 0, correct: 0, feedback: null, answered: false });
    expect(getSortCard(state)).toEqual(expect.objectContaining({ title: 'Masa pentru azi', kind: 'need', icon: 'meal' }));
    expect(isSortFinished(state)).toBe(false);
  });

  it('notează răspunsul fără să modifice starea primită', () => {
    const initial = createSortGame();
    const answered = answerSort(initial, 'want');

    expect(initial).toEqual({ index: 0, correct: 0, feedback: null, answered: false });
    expect(answered.answered).toBe(true);
    expect(answered.correct).toBe(0);
    expect(answered.feedback).toContain('masa de azi');
  });

  it('nu permite punctarea repetată a aceleiași situații', () => {
    const answered = answerSort(createSortGame(), 'need');
    const duplicate = answerSort(answered, 'need');
    expect(answered.correct).toBe(1);
    expect(duplicate).toEqual(answered);
  });

  it('avansează numai după un răspuns și termină după trei decizii', () => {
    let state = createSortGame();
    expect(nextSort(state)).toEqual(state);

    for (const choice of ['need', 'want', 'need'] as const) {
      state = answerSort(state, choice);
      state = nextSort(state);
    }

    expect(state).toEqual({ index: 3, correct: 3, feedback: null, answered: false });
    expect(isSortFinished(state)).toBe(true);
    expect(() => getSortCard(state)).toThrow(/încheiat/);
  });

  it('prezintă cele trei contexte fără a transforma dorințele în alegeri rele', () => {
    let state = createSortGame();
    const first = getSortCard(state);
    state = nextSort(answerSort(state, first.kind));
    const second = getSortCard(state);
    const concertFeedback = answerSort(state, second.kind).feedback;
    state = nextSort(answerSort(state, second.kind));
    const third = getSortCard(state);

    expect(second).toEqual(expect.objectContaining({ title: 'Bilet la concert', kind: 'want' }));
    expect(concertFeedback).toContain('nu ceva rău');
    expect(third).toEqual(expect.objectContaining({ title: 'Geacă pentru vreme rece', kind: 'need' }));
  });

  it('randează controale accesibile și finalizarea distinctă', () => {
    const playing = renderSortGame(createSortGame());
    expect(playing).toContain('class="sort-game"');
    expect(playing).toContain('class="sort-card"');
    expect(playing).toContain('class="sort-progress"');
    expect(playing).toContain('data-action="sort-answer" data-choice="need"');
    expect(playing).toContain('data-action="sort-answer" data-choice="want"');
    expect(playing).toContain('<svg');
    expect(playing).not.toContain('sort-finish');

    const answered = renderSortGame(answerSort(createSortGame(), 'need'));
    expect(answered).toContain('class="sort-feedback" role="status" aria-live="polite"');
    expect(answered).toContain('data-action="sort-next"');
    expect(answered).toContain('<fieldset disabled>');

    const complete = renderSortGame({ index: 3, correct: 2, feedback: null, answered: false });
    expect(complete).toContain('2 din 3 contexte');
    expect(complete).toContain('data-action="sort-finish"');
  });
});
