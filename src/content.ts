export type Question = {
  id: string;
  subject: string;
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
};

export const subjects = [
  'Matematică',
  'Geografie',
  'Istorie',
  'Educație financiară',
  'Siguranță online',
];

type Level = 'lower' | 'upper';

const q = (
  id: string,
  subject: string,
  prompt: string,
  options: string[],
  correct: number,
  explanation: string,
): Question => ({ id, subject, prompt, options, correct, explanation });

const lower: Record<string, Question[]> = {
  'Matematică': [
    q('m-l-1', 'Matematică', 'Ai 50 lei. Transportul costă 12 lei, iar gustarea 20 lei. Cât îți rămâne?', ['18 lei', '22 lei', '38 lei'], 0, 'Scazi ambele cheltuieli: 50 − 12 − 20 = 18 lei.'),
    q('m-l-2', 'Matematică', 'O carte costă 24 lei și are reducere 25%. Care este prețul nou?', ['6 lei', '18 lei', '20 lei'], 1, '25% din 24 lei înseamnă 6 lei; 24 − 6 = 18 lei.'),
    q('m-l-3', 'Matematică', 'Economisești câte 7 lei timp de 4 săptămâni. Cât strângi?', ['21 lei', '28 lei', '35 lei'], 1, '4 × 7 = 28 lei.'),
    q('m-l-4', 'Matematică', 'Trei caiete costă câte 6 lei. Plătești cu 20 lei. Ce rest primești?', ['2 lei', '6 lei', '14 lei'], 0, 'Caietele costă 3 × 6 = 18 lei, deci restul este 2 lei.'),
    q('m-l-5', 'Matematică', 'Împarți 60 lei astfel: jumătate pentru nevoi, un sfert pentru economii. Cât rămâne liber?', ['15 lei', '20 lei', '30 lei'], 0, '30 lei merg la nevoi și 15 la economii; rămân 15 lei.'),
  ],
  'Geografie': [
    q('g-l-1', 'Geografie', 'Care fluviu formează o mare parte din granița sudică a României?', ['Dunărea', 'Mureșul', 'Oltul'], 0, 'Dunărea curge de-a lungul unei mari părți a graniței sudice.'),
    q('g-l-2', 'Geografie', 'În ce punct cardinal se află Marea Neagră față de România?', ['Vest', 'Est', 'Nord'], 1, 'Litoralul românesc este în estul țării.'),
    q('g-l-3', 'Geografie', 'Ce formă de relief se află în centrul României?', ['Munții Carpați', 'Delta Dunării', 'Câmpia de Vest'], 0, 'Arcul Carpaților ocupă zona centrală a României.'),
    q('g-l-4', 'Geografie', 'Care oraș este capitala României?', ['Cluj-Napoca', 'Iași', 'București'], 2, 'București este capitala României.'),
    q('g-l-5', 'Geografie', 'Ce țară se învecinează cu România la nord?', ['Bulgaria', 'Ucraina', 'Grecia'], 1, 'Ucraina se află la nord și nord-est de România.'),
  ],
  'Istorie': [
    q('i-l-1', 'Istorie', 'În ce an a avut loc Marea Unire?', ['1859', '1877', '1918'], 2, 'Marea Unire este legată de anul 1918.'),
    q('i-l-2', 'Istorie', 'Cine a fost ales domnitor al Moldovei și al Țării Românești în 1859?', ['Alexandru Ioan Cuza', 'Carol I', 'Ferdinand I'], 0, 'Dubla alegere a lui Alexandru Ioan Cuza a realizat unirea Principatelor.'),
    q('i-l-3', 'Istorie', 'Cum se numeau locuitorii provinciei romane Dacia?', ['Daco-romani', 'Vikingi', 'Fenicieni'], 0, 'Amestecul populației locale cu romanii a format comunități daco-romane.'),
    q('i-l-4', 'Istorie', 'Independența României a fost proclamată în anul…', ['1600', '1877', '1947'], 1, 'România și-a proclamat independența în 1877.'),
    q('i-l-5', 'Istorie', 'Ce invenție a ajutat la răspândirea rapidă a cărților în Europa?', ['Tiparul', 'Busola', 'Telescopul'], 0, 'Tiparul cu litere mobile a făcut multiplicarea cărților mult mai rapidă.'),
  ],
  'Educație financiară': [
    q('f-l-1', 'Educație financiară', 'Care cheltuială este o nevoie de bază?', ['Mâncare pentru săptămână', 'Un skin în joc', 'A treia pereche de căști'], 0, 'Mâncarea este o nevoie; celelalte sunt dorințe opționale.'),
    q('f-l-2', 'Educație financiară', 'De ce păstrezi o rezervă?', ['Pentru o situație neașteptată', 'Ca să cheltui tot azi', 'Ca să plătești mai mult'], 0, 'Rezerva te ajută când apare o cheltuială importantă și neplanificată.'),
    q('f-l-3', 'Educație financiară', 'Vrei un obiect de 80 lei și economisești 10 lei pe săptămână. În câte săptămâni ajungi la sumă?', ['6', '8', '10'], 1, '80 ÷ 10 = 8 săptămâni.'),
    q('f-l-4', 'Educație financiară', 'Două magazine vând același produs cu 15 lei și 19 lei. Ce verifici înainte să alegi?', ['Doar culoarea etichetei', 'Prețul și dacă produsele sunt chiar comparabile', 'Alegi mereu primul magazin'], 1, 'O comparație bună verifică atât prețul, cât și cantitatea și calitatea.'),
    q('f-l-5', 'Educație financiară', 'Ce este un buget?', ['Un plan pentru venituri și cheltuieli', 'O listă de dorințe fără prețuri', 'Un împrumut automat'], 0, 'Bugetul este planul banilor care intră, se economisesc și se cheltuiesc.'),
  ],
  'Siguranță online': [
    q('s-l-1', 'Siguranță online', 'Primești un mesaj care îți cere parola. Ce faci?', ['Trimiți parola repede', 'Nu o trimiți și verifici expeditorul', 'O postezi într-un grup'], 1, 'Parolele nu se trimit prin mesaje; cererea poate fi o tentativă de fraudă.'),
    q('s-l-2', 'Siguranță online', 'Care parolă este mai puternică?', ['12345678', 'parola', 'Luna!Verde7Pod'], 2, 'O frază mai lungă, greu de ghicit și unică este mai sigură.'),
    q('s-l-3', 'Siguranță online', 'Un premiu online „garantat” cere datele cardului. Ce alegi?', ['Introduci datele', 'Închizi pagina și ceri ajutor unui adult de încredere', 'Trimiți linkul tuturor'], 1, 'Promisiunile urgente de premii pot ascunde fraude; nu oferi date financiare.'),
    q('s-l-4', 'Siguranță online', 'Ce adaugă autentificarea în doi pași?', ['O verificare suplimentară', 'O reclamă', 'O parolă publică'], 0, 'Al doilea pas reduce riscul ca o parolă furată să fie suficientă.'),
    q('s-l-5', 'Siguranță online', 'Ce informație nu ar trebui publicată într-un profil deschis?', ['Culoarea preferată', 'Adresa de acasă', 'Un hobby general'], 1, 'Adresa de acasă este o informație personală sensibilă.'),
  ],
};

const upper: Record<string, Question[]> = {
  'Matematică': [
    q('m-u-1', 'Matematică', 'Un buget de 320 lei crește cu 12,5%. Care este noua sumă?', ['332 lei', '350 lei', '360 lei'], 2, '12,5% este o optime; 320 ÷ 8 = 40, deci totalul este 360 lei.'),
    q('m-u-2', 'Matematică', 'Un produs scade de la 160 lei la 136 lei. Care este reducerea procentuală?', ['12%', '15%', '24%'], 1, 'Reducerea este 24 lei, iar 24 ÷ 160 = 0,15, adică 15%.'),
    q('m-u-3', 'Matematică', 'Depui 1.000 lei cu dobândă simplă de 6% pe an. Cât ai după un an?', ['1.006 lei', '1.060 lei', '1.600 lei'], 1, '6% din 1.000 lei este 60 lei; totalul devine 1.060 lei.'),
    q('m-u-4', 'Matematică', 'Venitul este 900 lei, iar cheltuielile sunt 35%, 20% și 15% din venit. Cât rămâne?', ['270 lei', '300 lei', '630 lei'], 0, 'Se cheltuie 70%, deci rămân 30% din 900 lei: 270 lei.'),
    q('m-u-5', 'Matematică', 'Prețul unui bilet crește cu 10%, apoi scade cu 10%. Față de prețul inițial este…', ['egal', 'cu 1% mai mic', 'cu 1% mai mare'], 1, '1,10 × 0,90 = 0,99, deci prețul final este cu 1% mai mic.'),
  ],
  'Geografie': [
    q('g-u-1', 'Geografie', 'Care factor explică temperaturile mai scăzute la altitudini mari?', ['Scăderea temperaturii cu altitudinea', 'Apropierea de Ecuator', 'Creșterea presiunii cu altitudinea'], 0, 'În troposferă, temperatura scade în general pe măsură ce altitudinea crește.'),
    q('g-u-2', 'Geografie', 'Ce coridor european de transport este legat de Dunăre?', ['Rin–Main–Dunăre', 'Sena–Tamisa', 'Volga–Don exclusiv'], 0, 'Legătura Rin–Main–Dunăre conectează navigabil Marea Nordului de Marea Neagră.'),
    q('g-u-3', 'Geografie', 'O hartă are scara 1:100.000. Un centimetru pe hartă reprezintă…', ['100 m', '1 km', '10 km'], 1, '100.000 cm în teren înseamnă 1 km.'),
    q('g-u-4', 'Geografie', 'Ce proces determină formarea deltelor?', ['Depunerea sedimentelor la vărsare', 'Topirea nucleului terestru', 'Eroziunea glaciară exclusivă'], 0, 'Râul încetinește la vărsare și depune aluviuni, construind delta.'),
    q('g-u-5', 'Geografie', 'Care este un efect probabil al urbanizării rapide fără planificare?', ['Presiune mai mare pe locuințe și transport', 'Dispariția completă a navetei', 'Reducerea sigură a poluării'], 0, 'Creșterea rapidă poate suprasolicita locuințele, transportul și serviciile.'),
  ],
  'Istorie': [
    q('i-u-1', 'Istorie', 'Ce document din 1215 a limitat puterea regelui Angliei?', ['Magna Carta', 'Pacea de la Westfalia', 'Edictul de la Milano'], 0, 'Magna Carta a impus limite puterii regale și obligații față de lege.'),
    q('i-u-2', 'Istorie', 'Care a fost o cauză importantă a Revoluției Industriale în Marea Britanie?', ['Resurse de cărbune și capital disponibil', 'Interzicerea tuturor invențiilor', 'Dispariția comerțului'], 0, 'Resursele, capitalul, piețele și inovațiile au favorizat industrializarea.'),
    q('i-u-3', 'Istorie', 'Constituția României din 1866 a instituit în principal…', ['o monarhie constituțională', 'o republică sovietică', 'un imperiu colonial'], 0, 'Constituția din 1866 a organizat statul ca monarhie constituțională ereditară.'),
    q('i-u-4', 'Istorie', 'Războiul Rece a opus în principal…', ['blocul occidental și blocul sovietic', 'Imperiul Roman și Grecia antică', 'Dacia și Egiptul'], 0, 'După al Doilea Război Mondial, SUA și aliații lor s-au confruntat politic cu URSS și aliații săi.'),
    q('i-u-5', 'Istorie', 'Care este rolul unei surse istorice primare?', ['Oferă mărturie directă din epoca studiată', 'Garantează o interpretare fără părtinire', 'Înlocuiește orice comparație de surse'], 0, 'O sursă primară provine din epocă, dar trebuie analizată critic și comparată.'),
  ],
  'Educație financiară': [
    q('f-u-1', 'Educație financiară', 'Ai venit lunar 1.200 lei, nevoi de 700 lei și economii planificate de 200 lei. Cât poți aloca dorințelor?', ['300 lei', '500 lei', '700 lei'], 0, '1.200 − 700 − 200 = 300 lei.'),
    q('f-u-2', 'Educație financiară', 'Ce indică DAE la un credit?', ['Costul anual total exprimat procentual', 'Doar rata dobânzii de bază', 'Numărul de plăți efectuate'], 0, 'DAE ajută la compararea costului total anual, incluzând dobânda și anumite costuri.'),
    q('f-u-3', 'Educație financiară', 'Inflația este 8%, iar economiile fără dobândă rămân 1.000 lei. Puterea lor de cumpărare…', ['crește', 'scade', 'rămâne sigur identică'], 1, 'Când prețurile cresc și suma rămâne aceeași, poți cumpăra mai puțin.'),
    q('f-u-4', 'Educație financiară', 'Care alegere reduce riscul unei singure investiții?', ['Diversificarea', 'Investirea întregii sume într-un singur activ', 'Ignorarea comisioanelor'], 0, 'Diversificarea distribuie expunerea, fără a elimina complet riscul.'),
    q('f-u-5', 'Educație financiară', 'Înainte de un abonament „gratuit” 30 de zile, ce verifici?', ['Reînnoirea automată și costul ulterior', 'Doar culoarea aplicației', 'Numărul de reclame văzute'], 0, 'Termenii de reînnoire arată dacă și când începe plata.'),
  ],
  'Siguranță online': [
    q('s-u-1', 'Siguranță online', 'Un e-mail bancar te grăbește să intri printr-un link. Care este reacția sigură?', ['Deschizi aplicația oficială separat și verifici', 'Răspunzi cu PIN-ul', 'Descarci atașamentul'], 0, 'Accesarea separată a canalului oficial evită linkurile de phishing.'),
    q('s-u-2', 'Siguranță online', 'De ce este riscantă reutilizarea aceleiași parole?', ['O breșă poate compromite mai multe conturi', 'Parola devine automat publică după o zi', 'Încetinește internetul'], 0, 'Atacatorii încearcă adesea datele furate și pe alte servicii.'),
    q('s-u-3', 'Siguranță online', 'Ce protecție oferă cel mai bine un manager de parole?', ['Parole unice și lungi pentru fiecare cont', 'Aceeași parolă scurtă memorată peste tot', 'Publicarea parolelor într-un document'], 0, 'Managerul poate genera și păstra parole distincte, reducând reutilizarea.'),
    q('s-u-4', 'Siguranță online', 'Primești o cerere de plată de la un prieten, dar mesajul pare neobișnuit. Ce faci?', ['Confirmi prin alt canal înainte de plată', 'Plătești imediat', 'Trimiți și datele cardului'], 0, 'Conturile pot fi compromise; verificarea prin alt canal confirmă identitatea.'),
    q('s-u-5', 'Siguranță online', 'Ce date sunt suficiente pentru o demonstrație locală a jocului?', ['Pseudonim și clasă, fără date reale inutile', 'Adresă completă și CNP', 'Parola contului de e-mail'], 0, 'Minimizarea datelor înseamnă colectarea doar a informațiilor necesare.'),
  ],
};

function levelForGrade(grade: string): Level {
  const normalized = grade.trim().toUpperCase().replace(/^CLASA\s+(A\s+)?/, '');
  if (/^V\s*[–-]\s*VIII$/.test(normalized)) return 'lower';
  if (/^IX\s*[–-]\s*XII$/.test(normalized)) return 'upper';
  const roman: Record<string, number> = { V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
  const parsed = roman[normalized] ?? Number.parseInt(normalized, 10);
  if (!Number.isInteger(parsed) || parsed < 5 || parsed > 12) {
    throw new RangeError('Clasa trebuie să fie între V și XII.');
  }
  return parsed <= 8 ? 'lower' : 'upper';
}

export function getQuestion(day: number, subject: string, grade: string): Question {
  if (!Number.isInteger(day) || day < 1 || day > 5) {
    throw new RangeError('Ziua trebuie să fie un număr întreg între 1 și 5.');
  }
  if (!subjects.includes(subject)) {
    throw new RangeError(`Materia necunoscută: ${subject}.`);
  }
  const bank = levelForGrade(grade) === 'lower' ? lower : upper;
  return bank[subject][day - 1];
}

export const days: {
  name: string;
  title: string;
  intro: string;
  parent: string;
  chore: string;
  surprise: Question;
}[] = [
  {
    name: 'Luni',
    title: 'Planul de buzunar',
    intro: 'Începe o săptămână de toamnă. Ai un buget fictiv și un obiectiv ales de tine.',
    parent: 'În familia noastră virtuală, cei 300 lei trebuie să ajungă până vineri. Hai să-i împărțim cu grijă.',
    chore: 'Așază cumpărăturile în cămară.',
    surprise: q('surprise-1', 'Educație financiară', 'Din 300 lei, 200 sunt pentru hrană și 20 pentru rezervă. Cât este disponibil?', ['60 lei', '80 lei', '100 lei'], 1, 'Disponibilul este 300 − 200 − 20 = 80 lei.'),
  },
  {
    name: 'Marți',
    title: 'Două etichete',
    intro: 'La magazin găsești oferte care par asemănătoare. Azi compari înainte să alegi.',
    parent: 'Un preț mic nu spune totul. Uită-te și la cantitate, apoi hotărăște.',
    chore: 'Pregătește lista pentru micul dejun.',
    surprise: q('surprise-2', 'Educație financiară', 'Un suc de 500 ml costă 6 lei, iar unul de 1 litru costă 10 lei. Care are prețul mai mic pe litru?', ['Cel de 500 ml', 'Cel de 1 litru', 'Au același preț'], 1, 'Primul costă 12 lei/litru, iar al doilea 10 lei/litru.'),
  },
  {
    name: 'Miercuri',
    title: 'Ce alegi să trăiești?',
    intro: 'Prietenii te invită la concert. Compari experiența cu celelalte planuri pentru banii tăi.',
    parent: 'O experiență poate merita. Important este să vezi ce alte opțiuni lași pentru mai târziu.',
    chore: 'Sortează hainele pentru spălat.',
    surprise: q('surprise-3', 'Educație financiară', 'Reparația costă 18 lei, iar un ghiozdan nou 95 lei. Dacă reparația este sigură, ce variantă păstrează mai mult din buget?', ['Reparația', 'Ghiozdanul nou', 'Ambele costă la fel'], 0, '18 lei este mai puțin decât 95 lei; merită verificată întâi soluția sigură și mai ieftină.'),
  },
  {
    name: 'Joi',
    title: 'Mesajul prea urgent',
    intro: 'Un mesaj anunță un premiu și cere date de plată. Graba lui este primul semn de întrebare.',
    parent: 'Când cineva te grăbește să trimiți date, oprește-te și verifică printr-un canal oficial.',
    chore: 'Udă plantele de la fereastră.',
    surprise: q('surprise-4', 'Siguranță online', 'Un link promite un voucher, dar cere PIN-ul cardului. Ce faci?', ['Introduci PIN-ul', 'Închizi linkul și verifici oferta oficial', 'Trimiți linkul unui coleg'], 1, 'PIN-ul nu se comunică. Verifică întotdeauna oferta direct la sursa oficială.'),
  },
  {
    name: 'Vineri',
    title: 'Până Vineri, cu un plan',
    intro: 'Ghiozdanul cere o reparație. Rezolvi neprevăzutul, apoi deschizi raportul săptămânii tale.',
    parent: 'Nu există un singur obiectiv bun. Important este ca alegerea să se potrivească planului tău.',
    chore: 'Pregătește masa pentru seara de film.',
    surprise: q('surprise-5', 'Educație financiară', 'Ți-au rămas 40 lei disponibili. Care alegere respectă cel mai bine un obiectiv de 90 lei?', ['Economisești cei 40 lei și continui planul', 'Cheltuiești 90 lei acum, deși nu îi ai', 'Iei din banii pentru hrană fără să refaci planul'], 0, 'Economisirea sumei disponibile apropie obiectivul fără sold negativ sau consumarea nevoilor.'),
  },
];

export const places: { id: string; name: string; description: string }[] = [
  { id: 'home', name: 'Casa', description: 'Planifici săptămâna, vorbești cu familia virtuală și alegi treburi.' },
  { id: 'school', name: 'Școala', description: 'Rezolvi misiuni scurte, primești explicații și câștigi XP.' },
  { id: 'market', name: 'Supermarketul', description: 'Compari produse și protejezi bugetul pentru hrană.' },
  { id: 'clothes', name: 'Magazinul de haine', description: 'Probezi articole și decizi dacă se potrivesc obiectivului tău.' },
  { id: 'bank', name: 'Banca virtuală', description: 'Vezi economiile, rezerva, obiectivul și istoricul alegerilor.' },
  { id: 'cinema', name: 'Cinema și concerte', description: 'Descoperi evenimente opționale și planifici biletele.' },
];

export const goals: { id: string; name: string; price: number }[] = [
  { id: 'concert', name: 'Bilet la concert', price: 9000 },
  { id: 'sneakers', name: 'O pereche de adidași', price: 7000 },
  { id: 'reserve', name: 'Fond de rezervă', price: 5000 },
];

export const seasons: Record<string, { name: string; description: string; colors: string[] }> = {
  autumn: {
    name: 'Toamna',
    description: 'Sezonul complet al episodului: frunze arămii, început de școală, ploi scurte și târgul de vineri.',
    colors: ['#F3B77B', '#D97862', '#8AAE92', '#75639B'],
  },
  winter: {
    name: 'Iarna',
    description: 'Configurat pentru evenimente de iarnă și alegeri despre energie, cadouri și haine călduroase.',
    colors: ['#D9F0F2', '#AFCBFF', '#8C82B8', '#FFF4DD'],
  },
  spring: {
    name: 'Primăvara',
    description: 'Configurat pentru plimbări, reparații de bicicletă și evenimente în parc.',
    colors: ['#CDE8B5', '#F7C5CC', '#FFE39A', '#92C9B1'],
  },
  summer: {
    name: 'Vara',
    description: 'Configurat pentru vacanță, festivaluri locale și planuri de călătorie.',
    colors: ['#FFE08A', '#7DD5D2', '#FF9C8F', '#7BA7D9'],
  },
};
