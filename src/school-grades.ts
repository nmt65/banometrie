import { PARENT_GRADE_BONUS, PARENT_GRADE_MIN, type GameState } from './engine';
import { days } from './content';
import './school-grades.css';

const money = (bani: number) => new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 2 }).format(bani / 100) + ' lei';

function parentBonusReceived(game: GameState, day: number): number {
  return game.history.filter(entry => entry.day === day && entry.kind === 'reward'
    && entry.label.startsWith('Recompensă părinți · nota ')).reduce((total, entry) => total + entry.amount, 0);
}

export function catalogSummary(game: GameState) {
  const count = game.schoolGrades.length;
  return {
    count,
    average: count ? game.schoolGrades.reduce((total, entry) => total + entry.grade, 0) / count : null,
    parentBonus: game.schoolGrades.reduce((total, entry) => total + parentBonusReceived(game, entry.day), 0),
  };
}

export function schoolCatalog(game: GameState): string {
  const summary = catalogSummary(game);
  const average = summary.average === null ? '—' : new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(summary.average);
  const weeks = [...new Set(game.schoolGrades.map(entry => Math.ceil(entry.day / 5)))].sort((a, b) => b - a);
  return `<section class="school-catalog"><p>Toate notele tale virtuale și banii primiți de la părinți. Exersarea nu modifică notele deja înregistrate.</p><div class="catalog-summary"><div><span>Note înregistrate</span><strong>${summary.count}</strong></div><div><span>Media notelor</span><strong>${average}</strong></div><div><span>Bonusuri de la părinți</span><strong>${money(summary.parentBonus)}</strong></div></div>${weeks.length
    ? weeks.map(week => `<section class="catalog-week"><h3>Săptămâna ${week}</h3><table><caption class="sr-only">Notele și bonusurile din săptămâna ${week}</caption><thead><tr><th scope="col">Ziua</th><th scope="col">Nota</th><th scope="col">De la părinți</th></tr></thead><tbody>${game.schoolGrades.filter(entry => Math.ceil(entry.day / 5) === week).map(entry => `<tr><td>${days[(entry.day - 1) % 5].name}<small>Ziua ${entry.day}</small></td><td><strong class="catalog-grade ${entry.grade >= PARENT_GRADE_MIN ? 'is-good' : ''}">${entry.grade}/10</strong></td><td>${money(parentBonusReceived(game, entry.day))}</td></tr>`).join('')}</tbody></table></section>`).join('')
    : '<div class="catalog-empty"><h3>Prima notă te așteaptă</h3><p>Încheie o provocare la școală. Nota și bonusul primit vor apărea automat aici.</p></div>'}${game.schoolDays.length > game.schoolGrades.length ? '<p class="fine">Misiunile mai vechi, fără o notă înregistrată, nu sunt incluse în medie.</p>' : ''}<button class="btn secondary" data-action="place" data-place="school">Înapoi la școală</button></section>`;
}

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
  return `<section class="school-grade-book"><h3>Notele din provocări</h3><p class="fine">Note virtuale din joc. Pentru 8–10, părinții oferă ${money(PARENT_GRADE_BONUS)}, o singură dată pe zi.</p><ul>${entries.map(entry => `<li><span>Ziua ${entry.day}</span><strong>${entry.grade}/10</strong><span>${parentBonusReceived(game, entry.day) ? '+' + money(parentBonusReceived(game, entry.day)) + ' de la părinți' : 'Misiune încheiată'}</span></li>`).join('')}</ul></section>`;
}
