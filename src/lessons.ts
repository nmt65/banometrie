export type Lesson = {
  id: string;
  title: string;
  idea: string;
  example: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
};

const lesson = (
  id: string,
  title: string,
  idea: string,
  example: string,
  question: string,
  options: [string, string],
  correct: 0 | 1,
  explanation: string,
): Lesson => ({ id, title, idea, example, question, options, correct, explanation });

const lessons: Record<string, Lesson[]> = {
  budget: [
    lesson(
      "budget-1",
      "Banii primesc un plan",
      "Un buget împarte banii între lucrurile de care ai nevoie și cele pe care le dorești. Planul se poate schimba când afli informații noi.",
      "Ai 100 lei, planifici 60 lei pentru nevoi și 15 lei pentru rezervă; rămân 25 lei disponibili.",
      "Dacă o dorință costă 30 lei, ce păstrează planul de acum?",
      ["Aștepți sau cauți o variantă sub 25 lei", "Folosești automat cei 60 lei pentru nevoi"],
      0,
      "Disponibilul este 100 − 60 − 15 = 25 lei, deci dorința de 30 lei nu încape încă în plan.",
    ),
  ],
  school: [
    lesson(
      "school-1",
      "Înțelegerea înaintea recompensei",
      "O greșeală poate arăta ce parte merită explicată din nou. Recompensa jocului marchează finalizarea lecției, nu perfecțiunea.",
      "La 4 întrebări, rezolvi 3 și verifici explicația celei greșite înainte să continui.",
      "Care pas te ajută să folosești ideea și într-o problemă nouă?",
      ["Citești explicația și refaci calculul", "Memorezi doar litera răspunsului"],
      0,
      "Refacerea calculului arată de ce răspunsul funcționează, nu doar ce opțiune a fost corectă.",
    ),
  ],
  chore: [
    lesson(
      "chore-1",
      "Inventarul pe înțeles",
      "Inventarul este lista lucrurilor disponibile pentru o activitate. Numărarea lor înainte de lucru evită cumpărăturile inutile și opririle neașteptate.",
      "Pentru 6 felicitări ai nevoie de 6 cartoane, iar în cutie sunt doar 4; lipsesc 2.",
      "Ce verifici înainte să promiți cele 6 felicitări?",
      ["Dacă ai sau poți obține încă 2 cartoane", "Doar culoarea primei felicitări"],
      0,
      "Inventarul arată diferența simplă: 6 necesare − 4 disponibile = 2 cartoane lipsă.",
    ),
    lesson(
      "chore-2",
      "Costul unei activități",
      "Costul include resursele consumate ca să realizezi ceva. Dacă îl calculezi înainte, poți compara ideile fără să confunzi încasarea cu banii rămași.",
      "Hârtia costă 6 lei, panglica 3 lei și ambalajul 1 leu; costul total este 10 lei.",
      "Dacă ai doar 9 lei pentru materiale, ce variantă este realistă?",
      ["Cauți un plan care costă cel mult 9 lei", "Începi planul de 10 lei fără materiale suficiente"],
      0,
      "Un plan poate începe când resursele îl acoperă; aici lipsește 1 leu din costul de 10 lei.",
    ),
    lesson(
      "chore-3",
      "Valoarea pentru client",
      "Valoarea este folosul pe care cineva îl primește dintr-un produs sau serviciu. Nu vine doar din preț, ci și din calitate, timp economisit și potrivire cu nevoia.",
      "Două semne de carte costă 8 lei fiecare, dar unul este gata azi și are numele dorit de client.",
      "Ce informație explică mai bine valoarea celui personalizat?",
      ["Este util persoanei și gata la timp", "Are mai multe culori, chiar dacă nu sunt dorite"],
      0,
      "Personalizarea și livrarea la timp răspund unei nevoi concrete; numărul de culori nu garantează folosul.",
    ),
    lesson(
      "chore-4",
      "Întrebări înainte de lucru",
      "Un client este persoana pentru care rezolvi o nevoie, chiar și într-un exercițiu fictiv. Întrebările clare reduc munca refăcută și așteptările greșite.",
      "Ai 2 modele de afiș și 3 zile la dispoziție; întrebi ce format și ce termen sunt necesare.",
      "Care întrebare trebuie pusă înainte să începi?",
      ["Ce dimensiune și ce termen dorești?", "Pot alege orice fără să îți arăt?"],
      0,
      "Dimensiunea și termenul schimbă munca necesară, deci trebuie cunoscute înainte de realizare.",
    ),
    lesson(
      "chore-5",
      "Venit nu înseamnă profit",
      "Venitul este suma încasată, iar profitul rămâne după scăderea costurilor activității. Acest exemplu simplu nu include taxe sau toate regulile unei afaceri reale.",
      "Încasezi 25 lei pentru un obiect și materialele au costat 10 lei; profitul simplificat este 15 lei.",
      "Cât rămâne după costul materialelor?",
      ["15 lei", "25 lei"],
      0,
      "Profitul simplificat este venitul minus costul: 25 − 10 = 15 lei.",
    ),
  ],
  surprise: [
    lesson(
      "surprise-1",
      "Verifică înainte să alegi",
      "O ofertă surprinzătoare merită verificată înainte să trimiți bani sau date. Compară sursa, prețul total și condițiile, fără grabă.",
      "Un mesaj promite un premiu de 200 lei, dar cere imediat o taxă de 20 lei și datele cardului.",
      "Care este primul pas mai sigur?",
      ["Nu plătești și verifici sursa prin alt canal", "Trimiți repede taxa ca să nu pierzi premiul"],
      0,
      "Cererea urgentă de bani și date este un semnal de risc; verificarea nu cere să divulgi informații sensibile.",
    ),
  ],
  food: [
    lesson(
      "food-1",
      "Compară costul și cantitatea",
      "Un preț mai mic pe ambalaj nu înseamnă mereu un preț mai mic pentru aceeași cantitate. Compară și cât primești, apoi alege ce se potrivește planului tău.",
      "Un pachet de 500 g costă 9 lei, iar unul de 1 kg costă 16 lei; al doilea are prețul mai mic pe kilogram.",
      "Care variantă costă mai puțin pentru 1 kg?",
      ["Pachetul de 1 kg la 16 lei", "Două pachete de 500 g, în total 18 lei"],
      0,
      "Două pachete mici costă 2 × 9 = 18 lei, cu 2 lei mai mult decât pachetul de 1 kg.",
    ),
  ],
  clothes: [
    lesson(
      "clothes-1",
      "O dorință poate aștepta",
      "O cumpărătură opțională folosește bani care nu mai pot merge spre alt plan. A aștepta nu înseamnă că produsul este rău, ci că alegi momentul potrivit pentru tine.",
      "Ai 70 lei disponibili și compari adidași de 70 lei cu un obiectiv de 90 lei pentru luna viitoare.",
      "Ce alegere păstrează obiectivul de 90 lei mai aproape?",
      ["Păstrezi cei 70 lei și mai economisești", "Cheltuiești cei 70 lei și spui că obiectivul nu se schimbă"],
      0,
      "După cumpărare ar rămâne 0 lei pentru obiectiv; dacă păstrezi suma, mai lipsesc doar 20 lei.",
    ),
  ],
  concert: [
    lesson(
      "concert-1",
      "Experiențele intră în buget",
      "O experiență poate avea valoare chiar dacă nu rămâne un obiect. Decizia devine mai clară când compari costul cu banii disponibili și cu alte planuri.",
      "Ai 100 lei disponibili, iar biletul costă 90 lei; după cumpărare rămân 10 lei disponibili.",
      "Dacă mai ai un plan opțional de 30 lei, ce este adevărat?",
      ["Nu le poți plăti pe ambele acum", "Biletul face automat să apară încă 20 lei"],
      0,
      "Cele două planuri costă 90 + 30 = 120 lei, peste cei 100 lei disponibili.",
    ),
  ],
  reserve: [
    lesson(
      "reserve-1",
      "Rezerva păstrează opțiuni",
      "Rezerva este o parte din bani pusă deoparte pentru un eveniment important și neprevăzut. Mărimea potrivită diferă între persoane și situații, deci jocul nu dă o sumă universală.",
      "Din 80 lei disponibili muți 20 lei în rezervă; soldul total nu se schimbă, dar pentru dorințe rămân 60 lei.",
      "Ce se întâmplă când muți bani în rezervă?",
      ["Se schimbă destinația lor, nu soldul total", "Primești automat încă 20 lei"],
      0,
      "Transferul protejează 20 lei din suma existentă; nu este un venit nou.",
    ),
  ],
  deposit: [
    lesson(
      "deposit-1",
      "Depozit și bani disponibili",
      "În simulare, un depozit mută bani din portofel pentru un termen fictiv și reduce lichiditatea disponibilă imediat. Rezerva rămâne separată pentru situații neprevăzute și nu trebuie confundată cu depozitul.",
      "Regula fictivă spune că 50 lei depuși timp de 2 zile primesc 1%, adică 0,50 lei la termen.",
      "Ce sumă este disponibilă imediat din cei 50 lei cât depozitul este activ?",
      ["0 lei din principalul depus", "50,50 lei înainte de termen"],
      0,
      "Principalul de 50 lei nu mai este disponibil în portofel până la închidere; dobânda fictivă apare doar la termen.",
    ),
  ],
  emergency: [
    lesson(
      "emergency-1",
      "Mai multe soluții, costuri diferite",
      "O problemă neașteptată poate avea o soluție plătită și una care cere timp sau ajutor. Compararea lor arată ce bani și ce resurse păstrează fiecare alegere.",
      "O reparație costă 30 lei, iar o soluție făcută acasă costă 0 lei în joc, dar cere un moment de lucru.",
      "Care variantă păstrează cei 30 lei, dacă este sigură și posibilă?",
      ["Soluția de acasă din poveste", "Plata de 30 lei"],
      0,
      "În scenariul jocului, soluția de acasă are cost financiar 0, deci păstrează suma pentru alt plan.",
    ),
  ],
  endDay: [
    lesson(
      "end-day-1",
      "Jurnalul arată efectul alegerilor",
      "O decizie se înțelege mai bine când vezi ce s-a schimbat înainte și după ea. Jurnalul te ajută să observi tipare, nu să etichetezi o zi drept perfectă sau greșită.",
      "Dimineața aveai 40 lei disponibili, ai economisit 10 lei la hrană și seara ai 50 lei disponibili.",
      "Ce explică diferența de 10 lei?",
      ["Alegerea a costat cu 10 lei mai puțin decât planul", "Soldul s-a dublat fără tranzacție"],
      0,
      "Diferența vine din costul mai mic cu 10 lei, iar jurnalul păstrează tranzacția care o explică.",
    ),
  ],
};

export function lessonFor(task: string, day = 1): Lesson {
  const group = lessons[task] ?? lessons.budget;
  const normalizedDay = Number.isFinite(day) && day > 0 ? ((Math.floor(day) - 1) % 5) + 1 : 1;
  const selected = group.length === 1 ? group[0] : group[(normalizedDay - 1) % group.length];
  return { ...selected, options: [...selected.options] };
}
