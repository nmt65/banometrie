import { describe, expect, it } from 'vitest';
import { applyAction, createGame, type Action, type GameState } from '../src/engine';
import { catalogSummary, schoolCatalog, subjectAverages } from '../src/school-grades';

const fresh = () => createGame({ nickname: 'Test', grade: 'VII', goal: 'concert', skin: 'warm', hair: 'bob', shirt: 'original', style: 0, accessory: 'none' });
function act(state: GameState, action: Action): GameState {
  const result = applyAction(state, action);
  expect(result.ok, result.message).toBe(true);
  return result.state;
}

describe('catalogul școlar', () => {
  it('nu inventează note sau bonusuri când catalogul este gol', () => {
    const state = fresh();
    expect(catalogSummary(state)).toEqual({ count: 0, average: null, parentBonus: 0 });
    expect(schoolCatalog(state)).toContain('Prima notă te așteaptă');
    expect(subjectAverages(state).every(entry => entry.count === 0 && entry.average === null)).toBe(true);
  });

  it('arată toate săptămânile și adună doar bonusurile parentale efectiv primite', () => {
    let state = act(fresh(), { type: 'start' });
    for (let day = 1; day <= 5; day++) {
      state = act(state, { type: 'school', grade: day === 1 ? 10 : 6 });
      if (day === 1) state = act(state, { type: 'chore' });
      state = act(state, { type: 'food', option: 'budget' });
      if (day === 5) state = act(state, { type: 'emergency', choice: 'repair' });
      state = act(state, { type: 'endDay' });
    }
    state = act(state, { type: 'freePlay' });
    state = act(state, { type: 'school', grade: 8 });
    const before = JSON.stringify(state);
    expect(catalogSummary(state)).toEqual({ count: 6, average: 7, parentBonus: 1000 });
    const html = schoolCatalog(state);
    expect(html).toContain('Săptămâna 1');
    expect(html).toContain('Săptămâna 2');
    expect(html).toContain('10 lei');
    expect(html).toContain('7,00');
    expect((html.match(/class="catalog-grade /g) ?? [])).toHaveLength(6);
    expect(JSON.stringify(state)).toBe(before);
  });
  it('calculează fiecare medie doar din notele acelei materii și separă notele vechi', () => {
    let state = act(fresh(), { type: 'start' });
    const results = [
      { grade: 10, subject: 'Matematică' },
      { grade: 6, subject: 'Matematică' },
      { grade: 8, subject: 'Geografie' },
      { grade: 9 },
    ];
    for (const result of results) {
      state = act(state, { type: 'school', ...result });
      state = act(state, { type: 'food', option: 'budget' });
      state = act(state, { type: 'endDay' });
    }
    const averages = subjectAverages(state);
    expect(averages.find(entry => entry.subject === 'Matematică')).toEqual({ subject: 'Matematică', count: 2, average: 8 });
    expect(averages.find(entry => entry.subject === 'Geografie')).toEqual({ subject: 'Geografie', count: 1, average: 8 });
    expect(averages.find(entry => entry.subject === 'Istorie')).toEqual({ subject: 'Istorie', count: 0, average: null });
    expect(catalogSummary(state).average).toBe(8.25);
    expect(schoolCatalog(state)).toContain('Materie neînregistrată');
  });
});
