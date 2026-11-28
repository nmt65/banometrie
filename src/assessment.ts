import type { Question } from './content';

const q = (
  id: string,
  prompt: string,
  options: string[],
  correct: number,
  explanation: string,
): Question => ({ id, subject: 'Educație financiară', prompt, options, correct, explanation });

export const preTest: Question[] = [
  q('pre-1', 'Ai 120 lei. Pui 30 lei deoparte și ai nevoie de 65 lei pentru transport și mâncare. Cât rămâne pentru dorințe?', ['15 lei', '25 lei', '55 lei'], 1, '120 − 30 − 65 = 25 lei.'),
  q('pre-2', 'Ce rol are un fond de rezervă?', ['Acoperă cheltuieli importante neprevăzute', 'Dubleză automat economiile', 'Înlocuiește orice buget'], 0, 'Rezerva protejează planul când apare o nevoie neașteptată.'),
  q('pre-3', 'Același produs costă 18 lei la 600 g și 24 lei la 1 kg. Care variantă este mai ieftină pe kilogram?', ['Pachetul de 600 g', 'Pachetul de 1 kg', 'Au același preț pe kilogram'], 1, 'Primul costă 30 lei/kg, al doilea 24 lei/kg.'),
  q('pre-4', 'Un magazin online necunoscut cere datele cardului ca să primești un premiu. Ce faci?', ['Le trimiți', 'Verifici sursa și nu oferi datele', 'Folosești cardul altcuiva'], 1, 'Premiile urgente pot ascunde fraude; datele financiare nu se oferă unei surse neverificate.'),
  q('pre-5', 'Care plan te ajută să cumperi peste 6 săptămâni un obiect de 90 lei?', ['Economisești 15 lei pe săptămână', 'Economisești 10 lei pe săptămână', 'Cheltuiești tot săptămânal'], 0, '6 × 15 = 90 lei.'),
];

export const postTest: Question[] = [
  q('post-1', 'Ai 150 lei. Rezervi 40 lei și ai nevoi de 75 lei. Cât poți folosi pentru dorințe?', ['25 lei', '35 lei', '75 lei'], 1, '150 − 40 − 75 = 35 lei.'),
  q('post-2', 'Când este potrivit să iei bani din rezervă?', ['Pentru o reparație necesară și neprevăzută', 'Pentru orice ofertă de moment', 'Ca să eviți compararea prețurilor'], 0, 'Rezerva este pentru nevoi importante care nu au fost planificate.'),
  q('post-3', 'Orezul costă 9 lei la 500 g sau 16 lei la 1 kg. Care are prețul mai mic pe kilogram?', ['Punga de 500 g', 'Punga de 1 kg', 'Au același preț'], 1, 'Punga mică înseamnă 18 lei/kg, iar cea mare 16 lei/kg.'),
  q('post-4', 'Primești o cerere neobișnuită de bani din contul unui coleg. Ce faci întâi?', ['Confirmi prin alt canal', 'Plătești imediat', 'Trimiți și parola ta'], 0, 'Verificarea prin alt canal te protejează dacă acel cont a fost compromis.'),
  q('post-5', 'Vrei să strângi 120 lei în 8 săptămâni. Ce sumă economisești săptămânal?', ['10 lei', '15 lei', '20 lei'], 1, '120 ÷ 8 = 15 lei.'),
];

export const transferTest: Question[] = [
  q('transfer-1', 'Într-o excursie ai 210 lei. Transportul și cazarea costă 150 lei, iar rezerva este 30 lei. Vezi un hanorac de 45 lei. Ce alegere păstrează planul sigur?', ['Îl cumperi din banii de cazare', 'Nu îl cumperi acum; ai doar 30 lei disponibili', 'Cheltuiești rezerva fără motiv'], 1, 'Disponibilul este 210 − 150 − 30 = 30 lei, sub prețul hanoracului.'),
  q('transfer-2', 'Un abonament costă 1 leu prima lună și 35 lei lunar după aceea, cu reînnoire automată. Ce faci înainte să accepți?', ['Verifici costul ulterior și cum se anulează', 'Te uiți doar la prima lună', 'Presupui că rămâne mereu 1 leu'], 0, 'O decizie informată include costul total viitor și condițiile de anulare.'),
];

export type AssessmentResult = {
  phase: 'pre' | 'post' | 'transfer';
  answers: number[];
  score: number;
  total: number;
  completedAt: string;
};

const banks = { pre: preTest, post: postTest, transfer: transferTest } as const;

export function scoreAssessment(
  phase: AssessmentResult['phase'],
  answers: number[],
): AssessmentResult {
  const questions = banks[phase];
  if (!questions) {
    throw new RangeError('Fază de evaluare necunoscută.');
  }
  if (!Array.isArray(answers) || answers.length !== questions.length) {
    throw new RangeError(`Evaluarea ${phase} necesită exact ${questions.length} răspunsuri.`);
  }
  answers.forEach((answer, index) => {
    if (!Number.isInteger(answer) || answer < 0 || answer >= questions[index].options.length) {
      throw new RangeError(`Răspuns invalid la întrebarea ${index + 1}.`);
    }
  });
  return {
    phase,
    answers: [...answers],
    score: answers.reduce((sum, answer, index) => sum + Number(answer === questions[index].correct), 0),
    total: questions.length,
    completedAt: new Date().toISOString(),
  };
}

export function exportAssessment(
  results: AssessmentResult[],
  followup?: { completedAt: string; answers: string[] },
): string {
  const knowledge = results
    .filter((result) => result.phase === 'pre' || result.phase === 'post')
    .map(({ phase, score, total, completedAt }) => ({ phase, score, total, completedAt }));
  const transfer = results
    .filter((result) => result.phase === 'transfer')
    .map(({ score, total, completedAt }) => ({ score, total, completedAt }));

  return JSON.stringify({
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    outcomes: {
      knowledge,
      transfer,
      selfReport: followup
        ? { completedAt: followup.completedAt, answers: [...followup.answers] }
        : null,
    },
    privacy: 'Export anonim: nu include pseudonim sau alți identificatori personali.',
  });
}
