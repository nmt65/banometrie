import { describe, expect, it } from "vitest";
import { lessonFor, type Lesson } from "../src/lessons";

const tasks = [
  "budget",
  "school",
  "chore",
  "surprise",
  "food",
  "clothes",
  "concert",
  "reserve",
  "deposit",
  "emergency",
  "endDay",
] as const;

function expectComplete(lesson: Lesson) {
  expect(lesson.id).toMatch(/^[a-z-]+-\d+$/);
  expect(lesson.title.length).toBeGreaterThan(3);
  expect(lesson.idea.match(/[.!?](?:\s|$)/g)).toHaveLength(2);
  expect(lesson.example).toMatch(/\d/);
  expect(lesson.options).toHaveLength(2);
  expect(lesson.correct).toBeGreaterThanOrEqual(0);
  expect(lesson.correct).toBeLessThan(lesson.options.length);
  expect(lesson.question.length).toBeGreaterThan(10);
  expect(lesson.explanation.length).toBeGreaterThan(10);
}

describe("lessonFor", () => {
  it.each(tasks)("oferă un card complet pentru %s", (task) => {
    expectComplete(lessonFor(task, 1));
  });

  it("este determinist și normalizează ziua în intervalul de cinci zile", () => {
    expect(lessonFor("chore", 1)).toEqual(lessonFor("chore", 6));
    expect(lessonFor("chore", 0)).toEqual(lessonFor("chore", 1));
    expect(lessonFor("chore", Number.NaN)).toEqual(lessonFor("chore", 1));
  });

  it("variază lecția de antreprenoriat a sarcinii în fiecare zi", () => {
    const lessons = [1, 2, 3, 4, 5].map((day) => lessonFor("chore", day));
    expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(5);
    expect(lessons.map((lesson) => lesson.title)).toEqual([
      "Inventarul pe înțeles",
      "Costul unei activități",
      "Valoarea pentru client",
      "Întrebări înainte de lucru",
      "Venit nu înseamnă profit",
    ]);
  });

  it("explică simplu diferența dintre venit și profit", () => {
    const lesson = lessonFor("chore", 5);
    expect(lesson.options[lesson.correct]).toBe("15 lei");
    expect(lesson.explanation).toContain("25 − 10 = 15");
  });

  it("prezintă depozitul ca regulă fictivă și păstrează lichiditatea distinctă", () => {
    const lesson = lessonFor("deposit", 2);
    expect(`${lesson.idea} ${lesson.example} ${lesson.explanation}`).toMatch(/fictiv/i);
    expect(`${lesson.idea} ${lesson.explanation}`).toMatch(/disponibil/i);
    expect(lesson.example).toContain("1%");
    expect(lesson.example).toContain("2 zile");
  });

  it("folosește o lecție de bază sigură pentru o cheie necunoscută", () => {
    expect(lessonFor("necunoscut", 3)).toEqual(lessonFor("budget", 3));
  });
});
