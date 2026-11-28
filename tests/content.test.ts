import { describe, expect, it } from 'vitest';
import { exportAssessment, postTest, preTest, scoreAssessment, transferTest } from '../src/assessment';
import { days, getQuestion, goals, places, seasons, subjects } from '../src/content';

describe('conținutul săptămânii', () => {
  it('include cinci zile, toate materiile și locațiile funcționale', () => {
    expect(days).toHaveLength(5);
    expect(subjects).toEqual(['Matematică', 'Geografie', 'Istorie', 'Educație financiară', 'Siguranță online']);
    expect(places.map((place) => place.id)).toEqual(['home', 'school', 'market', 'clothes', 'bank', 'cinema']);
  });

  it('folosește întrebări diferite pentru cele două niveluri', () => {
    const lower = getQuestion(2, 'Matematică', 'V–VIII');
    const upper = getQuestion(2, 'Matematică', 'IX–XII');
    expect(lower.id).toBe('m-l-2');
    expect(lower.options[lower.correct]).toBe('18 lei');
    expect(upper.id).toBe('m-u-2');
    expect(upper.options[upper.correct]).toBe('15%');
  });

  it('respinge ziua, materia și clasa din afara domeniului', () => {
    expect(() => getQuestion(0, 'Matematică', 'V')).toThrow();
    expect(() => getQuestion(1, 'Biologie', 'V')).toThrow();
    expect(() => getQuestion(1, 'Matematică', 'IV')).toThrow();
  });

  it('oferă 50 de itemi valizi și unici pentru combinațiile din episod', () => {
    const questions = ['V–VIII', 'IX–XII'].flatMap((grade) =>
      subjects.flatMap((subject) =>
        [1, 2, 3, 4, 5].map((day) => getQuestion(day, subject, grade)),
      ),
    );
    expect(questions).toHaveLength(50);
    expect(new Set(questions.map((question) => question.id)).size).toBe(50);
    for (const question of questions) {
      expect(question.options.length).toBeGreaterThanOrEqual(3);
      expect(question.correct).toBeGreaterThanOrEqual(0);
      expect(question.correct).toBeLessThan(question.options.length);
      expect(question.explanation.length).toBeGreaterThan(10);
    }
  });

  it('păstrează prețurile obiectivelor în bani și configurează sezoanele', () => {
    expect(goals.find((goal) => goal.id === 'concert')?.price).toBe(9000);
    expect(goals.find((goal) => goal.id === 'reserve')?.price).toBe(5000);
    expect(goals.every((goal) => ['concert', 'sneakers', 'reserve'].includes(goal.id))).toBe(true);
    expect(seasons.autumn.description).toContain('episodului');
    expect(Object.keys(seasons)).toEqual(expect.arrayContaining(['autumn', 'winter', 'spring', 'summer']));
  });
});

describe('evaluarea educațională', () => {
  it('are forme comparabile de pre și post-test și un test separat de transfer', () => {
    expect(preTest).toHaveLength(5);
    expect(postTest).toHaveLength(5);
    expect(transferTest).toHaveLength(2);
  });

  it.each([
    ['pre', [1, 0, 1, 1, 0], 5],
    ['post', [1, 0, 1, 0, 1], 5],
    ['transfer', [1, 0], 2],
  ] as const)('notează corect faza %s', (phase, answers, expected) => {
    const result = scoreAssessment(phase, [...answers]);
    expect(result.score).toBe(expected);
    expect(result.total).toBe(answers.length);
    expect(result.phase).toBe(phase);
    expect(new Date(result.completedAt).toISOString()).toBe(result.completedAt);
  });

  it('respinge evaluările incomplete și răspunsurile inexistente', () => {
    expect(() => scoreAssessment('pre', [1])).toThrow(/exact 5/);
    expect(() => scoreAssessment('transfer', [1, 3])).toThrow(/invalid/i);
    expect(() => scoreAssessment('post', [1, 0, 1, 0, 1.5])).toThrow(/invalid/i);
    expect(() => scoreAssessment('quiz' as never, [])).toThrow(/necunoscută/i);
  });

  it('exportă separat rezultatele, fără răspunsurile brute sau pseudonim', () => {
    const pre = scoreAssessment('pre', [1, 0, 1, 1, 0]);
    const transfer = scoreAssessment('transfer', [1, 0]);
    const json = exportAssessment([pre, transfer], {
      completedAt: '2026-12-28T12:00:00.000Z',
      answers: ['Fac un buget mai des.'],
    });
    const exported = JSON.parse(json);

    expect(exported.outcomes.knowledge).toHaveLength(1);
    expect(exported.outcomes.transfer).toHaveLength(1);
    expect(exported.outcomes.selfReport.answers).toEqual(['Fac un buget mai des.']);
    expect(json).not.toContain('nickname');
    expect(exported.outcomes.knowledge[0]).not.toHaveProperty('answers');
  });
});
