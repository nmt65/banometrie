# Verificare curentă · 29 noiembrie 2026

262 teste unitare trecute. 26 scenarii distincte de browser au trecut: suita completă de 25 și verificarea separată a dialogurilor NPC. Include două săptămâni în Chromium și săptămâna completă în WebKit la dimensiuni de telefon; după corecția preluării de la bordură au trecut din nou cursele, sunetul și săptămâna WebKit. TypeScript și distribuția de producție sunt verificate. Descărcarea offline este explicită; anularea, lipsa de spațiu, reluarea și actualizarea fără întreruperea formularului au trecut. Aceste verificări de telefon folosesc browsere automatizate; nu reprezintă testare pe un iPhone fizic.

Telefonul are carcasă compactă, pictograme pictate, fundal de toamnă, aplicații în tonuri crem/prună și confirmări păstrate în interior. Panoul este nemodal: meniul, banii și mersul rămân accesibile. Sunetele motorului, portierei și frânării sunt verificate ca semnal audio în browser și au setare separată. Mașina este parcată vizibil pe hartă, vine la preluare, așteaptă urcarea, transportă personajul și rămâne parcată la sosire. Tarifele sunt confirmate înainte de plată; mersul manual este gratuit.

Personalizarea a fost verificată în Chromium și WebKit pentru toate cele șase personaje: culorile păstrează textura hainelor, miniaturile nu mai afișează stratul de mers peste portret, iar căștile folosesc imaginea pictată. Formularul la 844×280 păstrează pseudonimul și butonul de începere accesibile prin derulare internă; clasa V–XII, fără alegerea obiectivului.

Proiectul Vercel folosește adresa principală https://banometrie.howeconomicsworks.com/ . DNS-ul rămâne administrat manual de proprietar. Proiectul Vercel este publicat în producție; adresa principală răspunde cu HTTP 200, iar aliasul banometrie-seven.vercel.app redirecționează permanent către ea. Nu au fost pornite manual workflow-uri GitHub.

Transferul vechii adrese a fost verificat cu două origini: salvarea validă și seed-ul sunt preluate, progresul existent pe noua adresă nu este suprascris, fragmentul este eliminat, iar tokenurile de autentificare nu sunt transferate.

---

## Verificări anterioare (istoric)

# Verificare — 29 noiembrie 2026

- 173 teste unitare trecute: motor, salvare, întrebări, conturi, voce, geometrie, meniuri și export Word.
- TypeScript verificat. Build de producție verificat.
- Parcurgere independentă în browser, prin interfață, luni–vineri: personaj nou, buget, ajutor zilnic, școală, hrană, depozit de 20 lei, scadență, urgență, raport de vineri și descărcare Word. Zero erori JavaScript; un raport creat. Scriptul QA local a păstrat înregistrarea în outputs/parcurgere.
- Verificări vizuale: NPC frontal, text în bulă, provocări și lecții în popupuri separate; avatar complet la probă; nuanța ținutei în cadrele de mers.
- Versiunea finală este exclusiv orizontală. Aventură completă repetată la 844×390, fără erori. În portret apare invitația de rotire. Ferestrele lungi au derulare internă pe ecrane scunde.
- Exportul Word este un DOCX valid cu tabele și explicații, fără pseudonim sau e-mail. Verificarea structurală a arhivei și conținutului trece; randarea în LibreOffice nu a fost disponibilă în mediu.

Conturile publice și configurarea e-mailurilor sunt o etapă separată, amânată de utilizator. Nu s-au trimis mesaje reale de confirmare sau recuperare.

Verificare finală extinsă: cinci zile complete la 844×390, inclusiv proba gecii, amânarea cumpărăturii, cumpărarea căștilor, atelierul, mesajul OTP fictiv, biletul la cinema, coșul de cumpărături, depozitul, rezerva, urgența, evaluarea finală și raportul Word. Zero erori JavaScript. Ultima rulare completă: toate cele 13 scenarii Playwright au trecut, inclusiv rapoarte distincte pe două săptămâni.

Verificări suplimentare de browser, Chromium și WebKit: ecranul folosește înălțimea disponibilă când bara browserului se schimbă; harta păstrează proporțiile, cu o cameră mobilă pe ecrane scunde. La 844×280 și 852×300 meniul rămâne în ecran, iar lecțiile au antet fix și derulare internă. La 1366×768 lecția este centrată, 620×562 px; provocările și atelierul au lățime limitată și text lizibil. Acestea sunt simulări în browsere, nu teste pe un iPhone fizic.

Poligoanele clădirilor au fost verificate în 18 puncte de acoperiș/fațadă/intrare. Banca și magazinul de haine au ținte separate. WASD/săgețile funcționează cu butonul din HUD focalizat, se opresc la pierderea focalizării și nu interceptează câmpurile de text sau combinațiile de taste ale browserului.

Autoplay verificat în Chromium și WebKit: trei selecții de avatare masculine și intrarea în casă pornesc audio; zero butoane Ascultă. Cele 14 fișiere audio au fost decodate fără erori. Fundalul băncii a fost refăcut fără persoane, pentru a păstra doar personajul Andrei din dialog.

Publicarea autorizată se face direct din gh-pages, după verificarea locală. Workflow-ul proiectului nu se pornește.

Audit de coliziune pentru telefon/tabletă: 667×280, 740×280, 844×280, 852×300, 1024×768 și 1180×820. Zero intersecții între profil, obiectiv, zi, bani, meniu, joystick și interacțiune. Dialogurile NPC, lecțiile și provocările au fost verificate separat; comenzile vizibile au minimum 44 px. Testul depozitului a fost repetat pe build-ul final și a trecut.

Simplificarea parcurgerii: pauza are trei acțiuni, jurnalul grupează instrumentele, iar ziua nouă are confirmare proprie și primul pas. Atelierul și ajutorul acasă sunt opționale. Regresia primei zile verifică trecerea fără niciuna dintre ele. Școala afișează întâi întrebarea, cu materiile/mini-jocul într-o secțiune suplimentară. Banca are 110 întrebări; răspunsurile și materiile zilnice au ordine aleatorie stabilă pe aventură.

Interfața de laptop cu mouse este mărită automat la 150%; geometria orașului rămâne în coordonatele imaginii. iOS folosește fundal continuu și dimensiunile vizibile ale browserului. Mersul este 90 px/s manual; drumurile automate folosesc 100 px/s și 0,9–12 secunde. Misiunea fulger nu mai reia o întârziere de 8 secunde la fiecare închidere de dialog, iar întrebările sale funcționează și după prima săptămână.

Ultima verificare integrată: 173 teste unitare și toate cele 9 scenarii de browser au trecut. Parcurgere completă suplimentară pe laptop 1366×768 cu interfața de 150%, inclusiv opțiuni, depozit, rezervă, școală, hrană, urgență, raport, test final și descărcare Word: cinci zile, un raport, zero erori JavaScript. Verificarea comenzilor la 1024×600, 1280×720, 1366×768, 1536×864 și 1920×1080 nu a găsit intersecții sau butoane ieșite din ecran.

Ultimele regresii: WASD/joystick se mișcă în două dimensiuni pe lățimea pavajului; poziția este păstrată la redeschiderea orașului. Clicul pe clădire eliberează comenzile manuale, evitând două animații simultane. Misiunea fulger anunță disponibilitatea fără să întrerupă traseul cu un popup. Instalarea are ofertă nativă unde este disponibilă și ghid Safari pe iPhone. Safari mobil reutilizează un element media autorizat la prima atingere, cu deblocare prin evenimente și termen maxim, plus protecție contra anulărilor vechi. Verificarea efectivă a redării cu profil iPhone în Chromium și WebKit arată currentTime în creștere, paused=false și zero butoane Ascultă. Verificarea fizică pe iPhone rămâne la utilizator.

Bonus pentru note: 5 lei pentru nota virtuală 8–10, acordat atomic cu cei 3 lei ai misiunii. Repetarea sau îmbunătățirea după finalizare nu schimbă nota și nu dublează plata. Salvările vechi fără schoolGrades sunt acceptate fără recompense retroactive. Notele și bonusurile sunt afișate în joc și în raportul Word. Ultima verificare: 173 teste unitare, 13 scenarii de browser, plus verificare vizuală WebKit 844×280; nota 10 produce sold 308 lei din 300 și o singură intrare parentală de 5 lei.

Catalogul meu este accesibil din Școala → Catalogul meu. Afișează toate notele, grupate pe săptămâni, media și totalul bonusurilor parentale efectiv înregistrate în istoric. Bonusurile casnice nu intră în acest total. Catalogul nu modifică salvarea sau soldul. Verificări: 173 teste unitare, scenariul de browser pentru notă/bonus/salvare/catalog/întoarcere la școală trecut, verificări vizuale la 1366×768 și WebKit 844×280 cu șase note din două săptămâni, fără derulare orizontală sau erori.

Actualizare 29 noiembrie: 228 teste unitare trecute. Telefonul are aplicații în același cadru și nu blochează comenzile orașului. Mașina are motor, portiere și frânare cu setare separată; semnalul audio este verificat în Chromium. WebKit pentru Windows din această instalare nu expune WebAudio, deci verifică fallback-ul și setările, fără a simula o probă audio pe iPhone fizic. Șase nume și șase prezentări audio validate, inclusiv păstrarea pseudonimului personalizat; verificarea vizuală a celor șase avatare și a creatorului 844×280 a trecut în Chromium și WebKit.

Publicarea 8548a31 este verificată pe domeniul principal: trei scenarii publice (telefon, comenzi neblocate, semnal audio motor) trecute. Cele șase MP3 publice sunt identice cu sursele locale. Vechea adresă GitHub redirecționează efectiv către domeniul nou. Parcurgerea a cinci zile în WebKit și a două săptămâni în Chromium au trecut. Nu au fost pornite manual workflow-uri GitHub și nu a fost modificat DNS-ul.
