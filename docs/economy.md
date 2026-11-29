# Economia jocului „Până Vineri”

Motorul economic este un modul determinist, fără acces la interfață, ceas sau stocare. Interfața sa publică este `createGame`, `available`, `applyAction` și `validateSave`. Aceeași stare și aceeași acțiune produc întotdeauna același rezultat.

## Vocabular

- **Sold**: toți banii personajului.
- **Necesități**: partea din sold planificată pentru hrană. În poveste pornește de la 200 lei și scade cu 40 lei în fiecare zi hrănită, indiferent dacă jucătorul alege varianta de 40 sau 30 lei.
- **Rezervă**: bani puși deoparte, inițial 20 lei. Un transfer în/din rezervă schimbă doar destinația banilor, nu soldul.
- **Disponibil**: `sold − necesități − rezervă`. Numai această sumă poate finanța achiziții opționale.
- **BANI**: unitatea întreagă folosită în cod; 100 BANI = 1 leu. Nu există calcule cu zecimale.

Bugetul inițial de 300 lei, hrana planificată de 200 lei și rezerva de 20 lei sunt reguli fictive ale familiei virtuale, nu recomandări pentru familiile reale.

## Reguli ale episodului

Starea creată nu conține încă bani. Acțiunea `start` acordă o singură dată bugetul inițial. Școala acordă 3 lei, sarcina casnică 2 lei, iar întrebarea surpriză 2 lei, cel mult o dată pe zi. Răspunsurile și explicațiile sunt gestionate de joc; motorul acordă recompensa la finalizarea misiunii, astfel încât o încercare greșită nu blochează progresul.

Hrana standard costă 40 lei. Varianta economică costă 30 lei, dar satisface aceeași necesitate planificată de 40 lei, eliberând 10 lei ca bani disponibili. Produsele opționale nu pot fi cumpărate dacă prețul depășește banii disponibili și fiecare produs poate intra o singură dată în inventar.

O zi din poveste se poate încheia numai după școală și hrană. În ziua 3 trebuie rezolvată și urgența ghiozdanului:

- `reserve`: plătește până la 30 lei din rezervă, apoi diferența din disponibil;
- `available`: plătește 30 lei din disponibil și păstrează rezerva;
- `repair`: reparație proprie gratuită, fără recompensă financiară.

La finalul zilei 5, episodul este marcat drept terminat. `freePlay` deschide ziua 6. În modul liber școala nu este obligatorie la încheierea zilei, dar hrana este. Motorul planifică pentru hrană până la 40 lei, fără să atingă rezerva: `min(40 lei, sold − rezervă)`. Astfel, planificarea nu produce disponibil negativ chiar dacă jucătorul intră în modul liber cu puțini bani.

Dacă banii neprotejați nu acoperă nici varianta economică de 30 lei, acțiunea `recovery` devine disponibilă. Ea reprezintă o scurtă misiune la o masă comunitară și asigură hrana zilei **în natură**: nu adaugă bani, XP sau obiecte, iar istoricul primește o decizie cu valoarea zero. Recuperarea este refuzată cât timp jucătorul poate plăti varianta economică. Acest traseu împiedică blocarea zilei fără să fabrice automat un ajutor financiar și fără să consume rezerva.

## Istoric și idempotență

`claimed` păstrează chei stabile: `school:zi`, `chore:zi`, `surprise:zi`, `food:zi`, `recovery:zi`, `buy:produs` și `emergency:3`. Acestea fac recompensele, recuperările și achizițiile idempotente după salvare/restaurare. `inventory` păstrează identificatorii produselor.

În istoric, intrările de venit au `amount` pozitiv, plățile au `amount` negativ, iar deciziile fără mișcare de sold au zero. Transferurile rezervei au zero fiindcă soldul total nu se schimbă; suma transferată este inclusă explicit în etichetă.

## Depozitul la termen virtual

Banca virtuală permite un singur depozit activ. Suma minimă este 10 lei și poate proveni numai din banii disponibili; necesitățile și rezerva rămân protejate. Deschiderea scade principalul din soldul lichid, iar `deposit.principal` îl păstrează separat. De aceea, averea totală afișată poate fi calculată ca `sold + principal depozitat`, în timp ce formula banilor disponibili rămâne neschimbată și include numai soldul lichid.

Termenul fix este de două zile virtuale, iar dobânda este **fictivă: 1% pentru întregul termen**, nu dobândă anuală și nu ofertă financiară reală. Închiderea este întotdeauna manuală:

- înainte de ziua scadenței revine numai principalul;
- în ziua scadenței sau după ea revine principalul plus `floor(principal × 1%)` BANI;
- după închidere, depozitul devine `null`, deci plata nu poate fi repetată.

Depozitul poate fi deschis inclusiv joi sau vineri; în acest caz scadența poate fi atinsă în modul liber. Un depozit deja matur poate fi închis și din starea finală a poveștii, înainte de continuarea în modul liber. Salvările v1 mai vechi, care nu au câmpul `deposit`, sunt citite compatibil ca `deposit: null`.

## Restaurarea unei salvări

`validateSave` validează salvări v2 și migrează structura v1. Pentru salvările v2 vechi, absența listei `schoolGrades` este interpretată ca listă goală, fără bonusuri retroactive. Valorile existente invalide nu sunt șterse sau corectate: sunt respinse. Soldul, cheile zilnice, notele și intrările de recompensă trebuie să se reconcilieze exact.

## Bonusuri de la părinții virtuali

Finalizarea școlii păstrează recompensa de 3 lei. O notă virtuală între 8 și 10 acordă suplimentar 5 lei, în aceeași tranzacție. Plata se acordă automat o singură dată pe zi; refacerea întrebării sau a mini-jocului nu modifică nota deja înregistrată. Bonusul apare ca venit în jurnal și raportul săptămânal. Notele din provocări sunt separate de pretest și posttest.
