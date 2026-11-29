import { describe, expect, it } from 'vitest';
import { exportAssessment, postTest, preTest, scoreAssessment, transferTest } from '../src/assessment';
import { days, getDailySubject, getFlashMission, getQuestion, goals, places, seasons, subjects } from '../src/content';

describe('conținutul săptămânii', () => {
  it('include cinci zile, toate materiile și locațiile funcționale', () => {
    expect(days).toHaveLength(5);
    expect(subjects).toEqual(['Matematică', 'Geografie', 'Istorie', 'Educație financiară', 'Siguranță online']);
    expect(places.map((place) => place.id)).toEqual(['home', 'school', 'market', 'clothes', 'bank', 'cinema']);
  });

  it('alege stabil toate cele cinci materii într-o săptămână, în ordine amestecată după aventură', () => {
    const firstWeek = [1, 2, 3, 4, 5].map((day) => getDailySubject(day, 'aventura-luca'));
    expect(firstWeek.every((subject) => subjects.includes(subject))).toBe(true);
    expect(new Set(firstWeek)).toEqual(new Set(subjects));
    expect([1, 2, 3, 4, 5].map((day) => getDailySubject(day, 'aventura-luca'))).toEqual(firstWeek);
    expect(getDailySubject(6, 'aventura-luca')).toBe(firstWeek[0]);
    expect(() => getDailySubject(0, 'aventura-luca')).toThrow(/pozitiv/i);
    expect(() => getDailySubject(1.5, 'aventura-luca')).toThrow(/întreg/i);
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

  it('păstrează aceeași întrebare pentru cheia sesiunii și variază banca financiar-antreprenorială', () => {
    const stable = getQuestion(3, 'Educație financiară', 'VII', 'sesiunea-lui-lumi');
    expect(getQuestion(3, 'Educație financiară', 'VII', 'sesiunea-lui-lumi')).toEqual(stable);

    const lowerIds = new Set(
      Array.from({ length: 40 }, (_, seed) =>
        getQuestion(3, 'Educație financiară', 'VII', `seed-${seed}`).id,
      ),
    );
    const upperIds = new Set(
      Array.from({ length: 40 }, (_, seed) =>
        getQuestion(3, 'Educație financiară', 'XI', `seed-${seed}`).id,
      ),
    );
    expect(lowerIds.size).toBeGreaterThanOrEqual(3);
    expect(upperIds.size).toBeGreaterThanOrEqual(3);
  });

  it('variază toate materiile fără repetare în ciclul de cinci zile', () => {
    for (const grade of ['VII', 'XI']) {
      for (const subject of subjects) {
        const questions = [1, 2, 3, 4, 5].map((day) =>
          getQuestion(day, subject, grade, `aventura-42:${day}`),
        );
        expect(new Set(questions.map((question) => question.id)).size).toBe(5);
        const variants = new Set(
          Array.from({ length: 30 }, (_, seed) =>
            getQuestion(3, subject, grade, `alta-aventura-${seed}:3`).id,
          ),
        );
        expect(variants.size).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('oferă cel puțin zece întrebări distincte pe nivel pentru fiecare materie nefinanciară', () => {
    const nonFinancial = subjects.filter((subject) => subject !== 'Educație financiară');
    for (const grade of ['VII', 'XI']) {
      for (const subject of nonFinancial) {
        const cycle = Array.from({ length: 10 }, (_, index) => {
          const sequenceDay = index + 1;
          return getQuestion((index % 5) + 1, subject, grade, `banca-extinsă:${sequenceDay}`);
        });
        expect(new Set(cycle.map((question) => question.id)).size, `${subject}, ${grade}`).toBe(10);
      }
    }
  });

  it('amestecă stabil opțiunile și remapează răspunsul corect fără a muta banca', () => {
    const legacyBefore = getQuestion(2, 'Matematică', 'VII');
    const expectedAnswer = legacyBefore.options[legacyBefore.correct];
    const keyed = getQuestion(2, 'Matematică', 'VII', 'ordine-optiuni:2');
    const repeated = getQuestion(2, 'Matematică', 'VII', 'ordine-optiuni:2');

    expect(repeated).toEqual(keyed);
    const answerById = new Map<string, string>();
    const optionOrders = new Set<string>();
    const ordersById = new Map<string, Set<string>>();
    for (let seed = 0; seed < 80; seed += 1) {
      const selected = getQuestion(2, 'Matematică', 'VII', `optiuni-${seed}:2`);
      const answer = selected.options[selected.correct];
      if (answerById.has(selected.id)) expect(answer).toBe(answerById.get(selected.id));
      answerById.set(selected.id, answer);
      optionOrders.add(selected.options.join('|'));
      const orders = ordersById.get(selected.id) ?? new Set<string>();
      orders.add(selected.options.join('|'));
      ordersById.set(selected.id, orders);
    }
    expect(answerById.size).toBeGreaterThanOrEqual(10);
    expect(optionOrders.size).toBeGreaterThan(10);
    expect([...ordersById.values()].some((orders) => orders.size > 1)).toBe(true);
    expect(getQuestion(2, 'Matematică', 'VII')).toEqual(legacyBefore);
    expect(legacyBefore.options[legacyBefore.correct]).toBe(expectedAnswer);
  });

  it('oferă misiuni flash stabile, potrivite nivelului și diferite de întrebarea zilei', () => {
    const lower = getFlashMission(2, 'VI', 'demo');
    const upper = getFlashMission(2, 'XII', 'demo');
    expect(getFlashMission(2, 'VI', 'demo')).toEqual(lower);
    expect(lower.id).not.toBe(upper.id);
    expect(lower.subject).toBe('Educație financiară');
    expect(lower.explanation.length).toBeGreaterThan(20);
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
