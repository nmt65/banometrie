# Verificare — 29 noiembrie 2026

- 137 teste unitare trecute: motor, salvare, întrebări, conturi, voce, geometrie și export Word.
- TypeScript verificat. Build de producție verificat.
- Parcurgere independentă în browser, prin interfață, luni–vineri: personaj nou, buget, ajutor zilnic, școală, hrană, depozit de 20 lei, scadență, urgență, raport de vineri și descărcare Word. Zero erori JavaScript; un raport creat. Scriptul QA local a păstrat înregistrarea în outputs/parcurgere.
- Verificări vizuale: NPC frontal, text în bulă, provocări și lecții în popupuri separate; avatar complet la probă; nuanța ținutei în cadrele de mers.
- Versiunea finală este exclusiv orizontală. Aventură completă repetată la 844×390, fără erori. În portret apare invitația de rotire. Ferestrele lungi au derulare internă pe ecrane scunde.
- Exportul Word este un DOCX valid cu tabele și explicații, fără pseudonim sau e-mail. Verificarea structurală a arhivei și conținutului trece; randarea în LibreOffice nu a fost disponibilă în mediu.

Conturile publice și configurarea e-mailurilor sunt o etapă separată, amânată de utilizator. Nu s-au trimis mesaje reale de confirmare sau recuperare.

Verificare finală extinsă: cinci zile complete la 844×390, inclusiv proba gecii, amânarea cumpărăturii, cumpărarea căștilor, atelierul, mesajul OTP fictiv, biletul la cinema, coșul de cumpărături, depozitul, rezerva, urgența, evaluarea finală și raportul Word. Zero erori JavaScript. Ultima rulare completă: toate cele 9 scenarii Playwright au trecut, inclusiv rapoarte distincte pe două săptămâni.

Verificări suplimentare de browser, Chromium și WebKit: ecranul folosește înălțimea disponibilă când bara browserului se schimbă; harta păstrează proporțiile, cu o cameră mobilă pe ecrane scunde. La 844×280 și 852×300 meniul rămâne în ecran, iar lecțiile au antet fix și derulare internă. La 1366×768 lecția este centrată, 620×562 px; provocările și atelierul au lățime limitată și text lizibil. Acestea sunt simulări în browsere, nu teste pe un iPhone fizic.

Poligoanele clădirilor au fost verificate în 18 puncte de acoperiș/fațadă/intrare. Banca și magazinul de haine au ținte separate. WASD/săgețile funcționează cu butonul din HUD focalizat, se opresc la pierderea focalizării și nu interceptează câmpurile de text sau combinațiile de taste ale browserului.

Autoplay verificat în Chromium și WebKit: trei selecții de avatare masculine și intrarea în casă pornesc audio; zero butoane Ascultă. Cele 14 fișiere audio au fost decodate fără erori. Fundalul băncii a fost refăcut fără persoane, pentru a păstra doar personajul Andrei din dialog.

Publicarea rămâne manuală: doar sursa se trimite în main. Nu se pornește workflow și nu se publică o versiune nouă a site-ului automat.

Audit de coliziune pentru telefon/tabletă: 667×280, 740×280, 844×280, 852×300, 1024×768 și 1180×820. Zero intersecții între profil, obiectiv, zi, bani, meniu, joystick și interacțiune. Dialogurile NPC, lecțiile și provocările au fost verificate separat; comenzile vizibile au minimum 44 px. Testul depozitului a fost repetat pe build-ul final și a trecut.
