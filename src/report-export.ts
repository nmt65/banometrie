import {ONLINE_PRODUCTS,PLACE_NAMES,isPlaceId} from './transport';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  PageNumber,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import type { AssessmentResult } from "./assessment";
import {
  BUY_ITEMS,
  PARENT_GRADE_BONUS,
  PARENT_GRADE_MIN,
  available,
  formatHistoryEntry,
  type DecisionRecord,
  type GameState,
  type WeeklyReport,
} from "./engine";
import { readReflection, type Reflection } from "./preferences";

const COLORS = {
  ink: "17212B",
  muted: "5C6873",
  teal: "3B6F74",
  tealPale: "EAF3F2",
  bluePale: "EEF4F8",
  border: "D9D9D9",
  white: "FFFFFF",
} as const;

const border = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: COLORS.border,
};

const borders = { top: border, bottom: border, left: border, right: border };
type ReportHeadingLevel = (typeof HeadingLevel)["HEADING_1" | "HEADING_2"];

function money(cents: number): string {
  const value = Number.isFinite(cents) ? cents / 100 : 0;
  return `${new Intl.NumberFormat("ro-RO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)} lei`;
}

function dateLabel(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "dată indisponibilă";
  return new Intl.DateTimeFormat("ro-RO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Bucharest",
  }).format(parsed);
}

function text(value: string, options: { bold?: boolean; color?: string } = {}) {
  return new TextRun({
    text: value,
    bold: options.bold,
    color: options.color ?? COLORS.ink,
    size: 21,
  });
}

function body(value: string, options: { boldLead?: string } = {}) {
  const children: TextRun[] = [];
  if (options.boldLead) children.push(text(options.boldLead, { bold: true }));
  children.push(text(value));
  return new Paragraph({
    children,
    spacing: { after: 150, line: 300 },
  });
}

function heading(value: string, level: ReportHeadingLevel) {
  return new Paragraph({
    text: value,
    heading: level,
    keepNext: true,
    spacing: {
      before: level === HeadingLevel.HEADING_1 ? 340 : 220,
      after: 120,
    },
  });
}

function cell(
  value: string,
  options: {
    header?: boolean;
    width?: number;
    center?: boolean;
    shade?: string;
    compact?: boolean;
  } = {},
) {
  const header = options.header ?? false;
  return new TableCell({
    width: options.width
      ? { size: options.width, type: WidthType.PERCENTAGE }
      : undefined,
    borders,
    verticalAlign: VerticalAlign.CENTER,
    shading: options.shade
      ? { type: ShadingType.CLEAR, fill: options.shade, color: "auto" }
      : header
        ? { type: ShadingType.CLEAR, fill: COLORS.teal, color: "auto" }
        : undefined,
    margins: options.compact
      ? { top: 65, bottom: 65, left: 100, right: 100 }
      : { top: 110, bottom: 110, left: 130, right: 130 },
    children: [
      new Paragraph({
        alignment: options.center ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { after: 0, line: 260 },
        children: [
          new TextRun({
            text: value,
            bold: header,
            color: header ? COLORS.white : COLORS.ink,
            size: header ? 20 : options.compact ? 18 : 19,
          }),
        ],
      }),
    ],
  });
}

function table(headers: string[], rows: string[][], widths: number[], compact = false) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: widths,
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((value, index) =>
          cell(value, { header: true, width: widths[index], center: index > 0, compact }),
        ),
      }),
      ...rows.map(
        (row, rowIndex) =>
          new TableRow({
            children: row.map((value, index) =>
              cell(value, {
                width: widths[index],
                center: index > 0,
                shade: rowIndex % 2 === 1 ? COLORS.bluePale : undefined,
                compact,
              }),
            ),
          }),
      ),
    ],
  });
}

function metricTable(game: GameState) {
  return table(
    ["Indicator", "Valoare"],
    [
      ["Sold curent", money(game.balance)],
      ["Nevoi încă protejate", money(game.needs)],
      ["Rezervă", money(game.reserve)],
      ["Bani disponibili", money(available(game))],
      ["Experiență acumulată", `${game.xp} XP`],
    ],
    [64, 36],
  );
}

function weeklyRows(report: WeeklyReport): string[][] {
  return [
    ["Venituri", money(report.income)],
    ["Cheltuieli", money(report.spending)],
    ["Sold la încheiere", money(report.closingBalance)],
    ["Nevoi protejate", money(report.needs)],
    ["Rezervă", money(report.reserve)],
    ["Disponibil", money(report.available)],
    ["Depozit activ", money(report.depositPrincipal)],
  ];
}

function decisionLabel(decision: DecisionRecord): string {
  if (decision.kind === "purchase" && decision.choice in BUY_ITEMS) {
    return BUY_ITEMS[decision.choice as keyof typeof BUY_ITEMS].label;
  }
  const labels: Record<DecisionRecord["kind"], string> = {
    purchase: "Cumpărătură",
    defer: "Cumpărătură amânată",
    phone: "Decizie digitală",
    transport: "Cursă prin oraș",
    online: "Cumpărătură online",
    business: "Atelier virtual",
    emergency: "Situație neprevăzută",
    food: "Hrană",
  };
  return labels[decision.kind];
}

function choiceExplanation(decision: DecisionRecord): string {
  if (decision.kind === "transport") {
    const [provider, from, to] = decision.choice.split(':');
    const route = isPlaceId(from) && isPlaceId(to) ? `${PLACE_NAMES[from]} → ${PLACE_NAMES[to]}` : 'prin oraș';
    return `Cursa ${provider === 'uber' ? 'Uber' : 'Bolt'} ${route} a costat ${money(decision.amount)}. Mersul pe jos rămâne gratuit.`;
  }
  if (decision.kind === "online") {
    const product = ONLINE_PRODUCTS.find(item => item.id === decision.choice);
    return `${product?.name || 'Cumpărătura online'} a costat ${money(decision.amount)} în simulare. Banii pentru nevoi și rezervă au rămas protejați.`;
  }
  if (decision.kind === "purchase") {
    return decision.amount > 0
      ? `Alegerea a folosit ${money(decision.amount)} din banii disponibili.`
      : "Alegerea nu a produs o cheltuială.";
  }
  if (decision.kind === "defer")
    return "Amânarea a păstrat banii disponibili și a lăsat timp pentru comparație.";
  if (decision.kind === "food")
    return `Alegerea a acoperit o nevoie de bază cu un cost de ${money(decision.amount)}.`;
  if (decision.kind === "emergency")
    return decision.amount > 0
      ? `Soluția aleasă a costat ${money(decision.amount)}.`
      : "Soluția aleasă nu a avut cost financiar în simulare.";
  if (decision.kind === "phone")
    return decision.amount > 0
      ? `Decizia digitală a avut un cost de ${money(decision.amount)}.`
      : "Decizia digitală nu a redus soldul.";
  return decision.amount >= 0
    ? `Rezultatul financiar înregistrat a fost ${money(decision.amount)}.`
    : `Rezultatul financiar a redus soldul cu ${money(-decision.amount)}.`;
}

function decisionRows(game: GameState): string[][] {
  return game.decisions.map((decision) => [
    `Ziua ${decision.day}`,
    decisionLabel(decision),
    choiceExplanation(decision),
  ]);
}

function transactionRows(game: GameState): string[][] {
  return game.history.map((entry) => {
    const view = formatHistoryEntry(entry);
    const amount = view.internalTransfer
      ? money(view.displayAmount)
      : `${view.displayAmount > 0 ? "+" : ""}${money(view.displayAmount)}`;
    const effect = view.internalTransfer
      ? "Transfer intern: totalul banilor nu se schimbă"
      : view.displayAmount > 0
        ? "Intrare în portofel"
        : view.displayAmount < 0
          ? "Ieșire din portofel"
          : "Fără schimbare în portofel";
    return [`Ziua ${entry.day}`, view.category, view.label, amount, effect];
  });
}

const glossary: ReadonlyArray<readonly [string, string]> = [
  [
    "Buget",
    "Un plan care arată ce bani intră, ce cheltuieli sunt necesare și ce sumă poate fi păstrată pentru alte obiective.",
  ],
  ["Nevoie", "O cheltuială importantă pentru viața de zi cu zi, cum ar fi hrana sau transportul."],
  ["Dorință", "Un lucru plăcut sau util care poate fi amânat atunci când nu încape încă în plan."],
  ["Rezervă", "Bani puși deoparte pentru o situație importantă și neprevăzută."],
  ["Disponibil", "Suma rămasă după ce din sold sunt protejate nevoile și rezerva."],
  ["Venit", "Banii care intră în buget dintr-o sursă identificată."],
  ["Cheltuială", "Banii folosiți pentru un produs, un serviciu sau o nevoie."],
  ["Economisire", "Păstrarea intenționată a unei sume pentru un obiectiv viitor."],
  ["Depozit", "O sumă separată pentru o perioadă stabilită, care nu mai este disponibilă imediat în portofel."],
  ["Dobândă", "Suma suplimentară calculată după o regulă procentuală pentru banii păstrați într-un depozit."],
  ["Cost", "Valoarea resurselor folosite pentru a realiza sau cumpăra ceva."],
  ["Profit", "Suma rămasă din venit după scăderea costurilor activității."],
];

function assessmentRows(assessments: AssessmentResult[]): string[][] {
  const labels: Record<AssessmentResult["phase"], string> = {
    pre: "Înainte de joc",
    post: "După episod",
    transfer: "Aplicare într-o situație nouă",
  };
  return assessments.map((result) => [
    labels[result.phase],
    `${result.score} din ${result.total}`,
    `${Math.round((result.score / result.total) * 100)}%`,
    dateLabel(result.completedAt),
  ]);
}

function reportChildren(
  game: GameState,
  assessments: AssessmentResult[],
  followup: Reflection | null,
) {
  const children: Array<Paragraph | Table> = [
    new Paragraph({
      text: "Raport educațional Până Vineri",
      heading: HeadingLevel.TITLE,
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: "Buget, decizii și învățare din aventura financiară",
          color: COLORS.teal,
          bold: true,
          size: 24,
        }),
      ],
      spacing: { after: 280 },
    }),
    body(
      "Acest raport reunește situația bugetului virtual, alegerile înregistrate și rezultatele evaluărilor educaționale. El ajută la explicarea efectului fiecărei decizii, fără a eticheta alegerile drept perfecte sau greșite.",
    ),
    body(
      "Documentul nu include pseudonimul avatarului, adresa de e-mail sau alte date de contact.",
      { boldLead: "Confidențialitate. " },
    ),
    heading("Privire de ansamblu", HeadingLevel.HEADING_1),
    metricTable(game),
    heading("Bugetul săptămânii", HeadingLevel.HEADING_1),
  ];

  if (game.reports.length === 0) {
    children.push(
      body(
        "Nu există încă un raport săptămânal încheiat. Tabelul va apărea după finalizarea unei săptămâni virtuale.",
      ),
    );
  } else {
    for (const report of game.reports) {
      children.push(
        heading(
          `Săptămâna ${report.week}  zilele ${report.fromDay} până la ${report.toDay}`,
          HeadingLevel.HEADING_2,
        ),
        table(["Componentă", "Sumă"], weeklyRows(report), [64, 36]),
      );
    }
  }

  children.push(
    heading("Jurnalul tranzacțiilor", HeadingLevel.HEADING_1),
  );
  if (game.history.length === 0) {
    children.push(body("Nu există încă tranzacții înregistrate."));
  } else {
    children.push(
      table(
        ["Moment", "Categorie", "Activitate", "Sumă", "Efect"],
        transactionRows(game),
        [12, 18, 25, 17, 28],
        true,
      ),
    );
  }

  children.push(
    heading("Deciziile mele și efectele lor", HeadingLevel.HEADING_1),
  );
  if (game.decisions.length === 0) {
    children.push(body("Nu există încă decizii financiare înregistrate."));
  } else {
    children.push(
      table(
        ["Moment", "Alegere", "Efect observat"],
        decisionRows(game),
        [16, 30, 54],
      ),
      body(
        "Efectul descrie schimbarea directă din simulare. O alternativă poate schimba și alte alegeri, de aceea raportul nu presupune automat cum ar fi arătat întreaga săptămână.",
      ),
    );
  }

  if (game.schoolGrades.length) {
    children.push(
      heading("Note virtuale din provocări", HeadingLevel.HEADING_1),
      body("Notele provin din activitățile jocului și sunt separate de evaluarea inițială și finală. Pentru note de 8–10, familia virtuală oferă un bonus de 5 lei, o singură dată pe zi."),
      table(["Ziua", "Materia", "Nota", "Bonus de la părinți"], game.schoolGrades.map(entry => [
        String(entry.day), entry.subject ?? "Materie neînregistrată", `${entry.grade}/10`, money(entry.grade >= PARENT_GRADE_MIN ? PARENT_GRADE_BONUS : 0),
      ]), [15, 35, 20, 30]),
    );
  }
  children.push(
    heading("Evaluare și reflecție", HeadingLevel.HEADING_1),
    heading("Evaluare de cunoștințe", HeadingLevel.HEADING_2),
    body(
      "Pretestul, posttestul și exercițiul de transfer verifică răspunsuri la întrebări cu soluții corecte. Punctajele arată ce idei au fost recunoscute în momentul evaluării; ele nu sunt note școlare și nu definesc valoarea jucătorului.",
    ),
  );
  if (assessments.length === 0) {
    children.push(body("Nu există încă rezultate de evaluare salvate."));
  } else {
    children.push(
      table(
        ["Etapă", "Punctaj", "Procent", "Data"],
        assessmentRows(assessments),
        [40, 18, 16, 26],
      ),
    );
  }
  children.push(
    heading("Reflecție personală", HeadingLevel.HEADING_2),
    body(
      "Reflecția personală este diferită de evaluarea de cunoștințe: nu are răspuns corect, nu primește punctaj și descrie doar ce a observat jucătorul despre propriile obiceiuri.",
    ),
    ...(followup
      ? [
          body(`${followup.answer}`, { boldLead: "Reflecție salvată pe dispozitiv. " }),
          body(`Salvată la ${dateLabel(followup.completedAt)}.`),
        ]
      : [body("Nu există încă o reflecție personală salvată; raportul nu inventează una.")]),
    heading("Glosar financiar", HeadingLevel.HEADING_1),
    table(
      ["Termen", "Explicație"],
      glossary.map(([term, explanation]) => [term, explanation]),
      [25, 75],
      true,
    ),
    heading("Un pas următor", HeadingLevel.HEADING_1),
    body(
      "Alege o decizie din raport și explică în cuvintele tale ce bani a protejat, ce a costat și ce ai compara înainte de o alegere asemănătoare în viața reală.",
    ),
  );
  return children;
}

function createReportDocument(
  game: GameState,
  assessments: AssessmentResult[],
): Document {
  return new Document({
    creator: "Până Vineri",
    title: "Raport educațional Până Vineri",
    description: "Raport despre bugetul virtual, decizii și evaluări educaționale.",
    styles: {
      default: {
        document: { run: { font: "Aptos", size: 21, color: COLORS.ink } },
        title: {
          run: { font: "Aptos Display", size: 52, bold: true, color: "000000" },
          paragraph: { spacing: { after: 120 } },
        },
        heading1: {
          run: { font: "Aptos Display", size: 34, bold: true, color: "000000" },
          paragraph: { spacing: { before: 340, after: 120 } },
        },
        heading2: {
          run: { font: "Aptos", size: 25, bold: true, color: "000000" },
          paragraph: { spacing: { before: 220, after: 100 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            // A4 is the expected paper size for the Romanian school context.
            // Slightly reduced vertical margins keep the compact glossary and
            // its following prompt together without reducing readable type.
            size: { width: 11_906, height: 16_838 },
            margin: { top: 900, right: 1_000, bottom: 900, left: 1_000 },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: "Până Vineri  •  Raport educațional  •  Pagina ", color: COLORS.muted, size: 17 }),
                  new TextRun({ children: [PageNumber.CURRENT], color: COLORS.muted, size: 17 }),
                ],
              }),
            ],
          }),
        },
        children: reportChildren(game, assessments, readReflection()),
      },
    ],
  });
}

export async function exportWord(
  game: GameState,
  assessments: AssessmentResult[],
): Promise<void> {
  const documentFile = createReportDocument(game, assessments);
  const blob = await Packer.toBlob(documentFile);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "pana-vineri-raport-educational.docx";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
