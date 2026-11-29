import { PARENT_GRADE_BONUS, PARENT_GRADE_MIN, type GameState } from './engine';
import './school-grades.css';

const money = (bani: number) => new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 2 }).format(bani / 100) + ' lei';

export function gradeRulesNote(): string {
  return `<p class="fine">Misiunea oferă 3 lei pentru învățare. Pentru note de ${PARENT_GRADE_MIN}–10, părinții virtuali oferă încă ${money(PARENT_GRADE_BONUS)}. Poți greși și continua; bonusul se acordă o singură dată pe zi.</p>`;
}

export function gradeFeedback(game: GameState, proposedGrade: number): string {
  const completed = game.schoolDays.includes(game.day);
  const stored = game.schoolGrades.find(entry => entry.day === game.day);
  if (completed && !stored) return '<p class="fine">Exersezi în continuare. Recompensa acestei zile este deja acordată.</p>';
  const grade = stored?.grade ?? proposedGrade;
  const bonus = grade >= PARENT_GRADE_MIN;
  return `<section class="school-grade-feedback"><strong>Nota virtuală: ${grade}/10</strong><p>${completed
    ? bonus ? `Ai primit deja ${money(PARENT_GRADE_BONUS)} de la părinți. Exersarea nu acordă alt bonus.` : 'Misiunea este încheiată. Poți continua să exersezi.'
    : bonus ? `+3 lei pentru misiune și +${money(PARENT_GRADE_BONUS)} de la părinți, când închei provocarea.` : 'Primești 3 lei pentru încheierea misiunii. Un răspuns greșit nu blochează ziua.'}</p></section>`;
}

export function parentCongratulations(game: GameState): string {
  const result = game.schoolGrades.find(entry => entry.day === game.day);
  return result && result.grade >= PARENT_GRADE_MIN
    ? `<p class="parent-grade-note"><strong>Mara:</strong> Bravo pentru nota ${result.grade}! Cei ${money(PARENT_GRADE_BONUS)} de la noi sunt deja în portofel.</p>` : '';
}

export function gradeBook(game: GameState, reportId?: string): string {
  const report = reportId ? game.reports.find(item => item.id === reportId) : undefined;
  const entries = game.schoolGrades.filter(entry => !report || entry.day >= report.fromDay && entry.day <= report.toDay);
  if (!entries.length) return '';
  return `<section class="school-grade-book"><h3>Notele din provocări</h3><p class="fine">Note virtuale din joc. Pentru 8–10, părinții oferă ${money(PARENT_GRADE_BONUS)}, o singură dată pe zi.</p><ul>${entries.map(entry => `<li><span>Ziua ${entry.day}</span><strong>${entry.grade}/10</strong><span>${entry.grade >= PARENT_GRADE_MIN ? '+' + money(PARENT_GRADE_BONUS) + ' de la părinți' : 'Misiune încheiată'}</span></li>`).join('')}</ul></section>`;
}
