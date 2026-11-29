# Până Vineri — Life Simulator Financiar

Un joc în limba română despre alegeri, buget și o mică afacere. Oraș pictat pentru ecrane de telefon, avatar personalizabil și progres salvat local, cu un cont opțional pentru sincronizare și fără bani reali.

## Pornire

```sh
npm ci
npm run dev
```

Pentru distribuția statică: `npm run build`. Directorul `dist` conține jocul web și service worker-ul. Jocul funcționează fără instalare. Pentru offline, deschide Setări → Descarcă pentru offline și așteaptă confirmarea finalizării; dimensiunea și progresul sunt afișate. Codul contului și al exportului Word se încarcă la cerere. Nu mai este generat un fișier HTML autonom.

## Ritmul jocului

Alegi o clasă între V și XII, un pseudonim și un avatar. Întrebările au două niveluri de dificultate: gimnaziu și liceu.

Săptămâna începe cu 300 lei fictivi: 200 lei pentru hrană, 20 lei rezervă și 80 lei disponibili. Școala, cumpărăturile și activitățile au explicații. Greșelile nu blochează învățarea. Urgența ghiozdanului apare vineri în aventurile noi; salvările vechi păstrează regulile episodului început.

Cumpărăturile opționale au o previzualizare înainte de confirmare. Poți amâna o dorință până a doua zi virtuală, compara un coș de produse, răspunde mesajelor prietenilor pe telefonul personal fictiv și încerca un atelier cu materiale, preț, cerere și profit.

Fiecare vineri virtuală se încheie cu un raport păstrat în arhivă. Comparația unei cumpărături arată diferența directă de cost, fără să rescrie aventura și fără să pretindă că simulează toate consecințele viitoare.

## Banca virtuală

Depozitul separă suma depusă de portofel. Minimum 10 lei, termen de două zile virtuale și dobândă fictivă de 1% pe întregul termen, rotunjită în jos la un ban. Retragerea înainte de scadență returnează principalul fără dobândă. Aceste reguli nu sunt o ofertă bancară reală.

## Cont și sincronizare

Jocul poate fi folosit în continuare fără cont. Autentificarea opțională folosește Supabase și sincronizează numai salvarea jocului. Dacă există simultan progres local și cloud, jucătorul alege explicit varianta continuată; aplicația nu suprascrie automat una dintre ele. Scrierile folosesc revizii și se opresc la conflict, iar jocul local continuă când conexiunea lipsește. Evaluările educaționale nu sunt încărcate separat în cloud.

Cheia din client este cheia publică publicabilă, iar accesul la salvări este limitat prin autentificare și politici pe rânduri. Pentru publicarea autentificării prin e-mail mai trebuie configurate în proiectul Supabase serviciul SMTP de producție și adresele de redirecționare autorizate pentru site și aplicația Android. Până la acea configurare, livrarea mesajelor de confirmare sau recuperare nu trebuie considerată verificată în producție.

## Comenzi și accesibilitate

Atinge aleile ori folosește joystickul, săgețile sau WASD. Selectează o clădire pentru a merge la ea; harta din meniu permite acces direct. Enter/E interacționează cu clădirea apropiată. Tab navighează controalele, Escape închide dialogul. Setările includ reducerea mișcării și sunete opționale.

## Verificare

```sh
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Testele de browser acoperă episodul, două săptămâni cu rapoarte, cumpărături, amânare, activități, salvare și ecrane de telefon. Rezultatele rularii curente sunt consemnate separat; comenzile de mai sus nu constituie dovada că toate verificările au trecut.

## Distribuție

Repository țintă: `nmt65/banometrie`. Workflow-ul Pages construiește și publică `dist` după teste. Configurația folosește căi relative pentru `/banometrie/`. Vezi `docs/GITHUB-PAGES.md` pentru configurare și `docs/ANDROID.md` pentru proiectul nativ opțional. Nu este furnizat un APK verificat.

## Limite

Un singur oraș și sezon; următoarele săptămâni reutilizează locațiile și întrebările. Personajele secundare din fundal sunt parte din ilustrație. Evaluările sunt separate de XP și nu reprezintă un studiu de impact. Nu există multiplayer, tranzacții reale sau notificări obligatorii. Ștergerea datelor browserului șterge salvarea locală; ștergerea contului cloud este o operație separată și confirmată explicit.

## Voci și acces fără cont

Butonul „Joacă fără cont” începe aventura locală. Sunt disponibile 14 înregistrări Gemini în română, cu transcriere. Vocile personajelor pornesc automat la intrare, iar alegerea unui avatar redă mostra sa. Vocile băieților și a stilistului sunt masculine; butonul „Ascultă” a fost eliminat. Vezi `docs/VOICES.md`. Configurarea Resend/Supabase este amânată; modul local este independent de aceasta.

## Conversații și activități

Personajele din locații apar frontal, cu replici în bule. Vocea pornește după o secundă la intrare și poate fi oprită din Setări. Fiecare activitate și lecție are propriul popup. Proba hainelor arată un avatar mare; culoarea ținutei apare și în mers.

Întrebările provin dintr-o bancă de 70 de itemi, cu variante pentru gimnaziu și liceu. Ordinea întrebărilor și a opțiunilor este stabilă în aventură și variază la un început nou. Misiunile fulger sunt opționale și recompensate o singură dată pe zi. Ceasul avansează odată cu activitățile; trecerea la ziua următoare este imediată după cerințele afișate.

Jurnalul tranzacțiilor este în Portofel. Atelierul se găsește Acasă. Exportul este un raport Word autentic, cu explicații și fără pseudonim sau e-mail.

## Orientare

Jocul este conceput exclusiv pentru orientare orizontală. În browser, pe un dispozitiv în portret apare invitația de rotire; butonul de ecran complet încearcă blocarea orientării dacă browserul o permite. Manifestul PWA folosește landscape, iar proiectul Android permite cele două orientări orizontale.

## Telefon și transport

Telefonul din partea de jos a hărții conține mesaje fictive, curse Bolt/Uber simulate, patru produse online, istoricul cheltuielilor și exerciții de siguranță. Invitația sau afișarea unui preț nu cheltuie bani. Fiecare cursă și cumpărătură cere confirmare; nevoile și rezerva sunt protejate. Mersul manual cu WASD/joystick rămâne gratuit. Telefonul permite folosirea meniului și a comenzilor orașului cât timp este deschis. Sunetele mașinii pot fi oprite separat din Setări.

## Publicare

Adresa principală: https://banometrie.howeconomicsworks.com/ . Vercel găzduiește distribuția statică; aliasurile vercel.app redirecționează spre adresa principală. DNS-ul este administrat manual de proprietarul domeniului. Nu se lansează manual workflow-uri GitHub.

Pe iPhone oferta de instalare apare la prima deschidere; comanda sistemului „Adaugă pe ecranul principal” trebuie confirmată din Safari. iOS nu oferă paginii un apel pentru deschiderea automată a acestei comenzi.
