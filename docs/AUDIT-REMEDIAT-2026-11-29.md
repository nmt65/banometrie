# Remedierea auditului public din 29 noiembrie 2026

## Corecții implementate

| Audit | Rezultat |
|---|---|
| B01 | Transferurile în rezervă au sumă numerică separată de efectul nul asupra totalului. Jurnalul și Word afișează lei și categorii românești, inclusiv pentru istoricul vechi. |
| B02 | Preferințe versionate pentru sunete, mașină, narațiune și animații. Alegerea explicită are prioritate față de preferința sistemului. |
| B03 | Reflecția este restaurată imediat, după redeschidere și după reload; apare și în raportul Word. |
| B04/B05 | Meniu cu zone distincte pentru text, personaje și acțiuni. Comenzile orașului au spațiu separat; telefonul de laptop rămâne sub HUD. |
| B06 | Orașul și creatorul rămân landscape. Intrarea, ajutorul, setările și lectura sunt accesibile portrait. |
| B07/B08 | Formular semantic, Enter comun cu click, Escape și revenirea focusului la controlul de origine. |
| D01/D03 | Contrast coral măsurat 4,75:1 și 4,94:1; obiectivul spune suma lipsă ori confirmă suma necesară. |
| P01 | Imagini WebP, cont și DOCX încărcate la cerere, pachet offline explicit cu volum/progres/oprire/reluare. Actualizările nu întrerup formularele. |
| Distribuire | Metadate sociale, imagine de preview, robots.txt și sitemap.xml. DNS nemodificat. |

## Comenzi și dialoguri

După corecția utilizatorului, joystickul are aproximativ 1,4× diametrul inițial (redus cu circa 30% față de varianta dublată) și este mutat în sus și spre dreapta. Traseele au puncte suplimentare în curbe, alunecare pe bordură și opriri auto pe pavaj. Preluarea nu trimite mașina pe scări; personajul se apropie de bordură în faza de îmbarcare. Intrarea în clădiri este posibilă numai de aproape. Frecvențele motorului sunt adaptate difuzoarelor de telefon; reducerea animațiilor nu dezactivează sunetul.

NPC-urile au introducerea înregistrată la prima întâlnire și replici scurte contextuale la revenire. Zilele, activitățile încheiate, bugetul, rezerva și depozitul influențează textul. Replicile noi fără înregistrare sunt numai text; nu este redată o înregistrare care spune altceva.

## Cont și e-mail

Paginile din joc acoperă crearea contului, confirmarea și retrimiterea, recuperarea parolei, linkul expirat și schimbarea parolei. Erorile SMTP și limitele serviciului nu sunt prezentate ca trimitere reușită. Opt șabloane românești sunt pregătite în supabase/email-templates.

Resend confirmă domeniul howeconomicsworks.com verificat, iar autentificarea SMTP directă a reușit. Setările publice Supabase confirmă înscrierea prin e-mail și confirmarea obligatorie. Configurația SMTP privată și aplicarea șabloanelor în Supabase nu au fost verificate/aplicate: controlul browserului a fost refuzat automat deoarece adresa paginii nu a putut fi identificată sigur. Nu au fost trimise e-mailuri reale de test și nu a fost modificat DNS-ul. Ghidul operatorului este docs/SUPABASE-EMAILS.md.

## Verificări

262 teste unitare trecute. Raportul de exemplu cu cinci zile, note și reflecție a fost randat în Word desktop: trei pagini A4 lizibile, fără pagină finală aproape goală. Matricea meniului proaspăt/cu salvare a trecut la 844×280, 667×375, 681×468 și 1280×650, fără suprapuneri sau overflow.

Pachetul complet pentru offline are aproximativ 7,44 MB; codul inițial are aproximativ 225 KB necomprimat. Contul are fișiere JS/CSS separate, iar DOCX se încarcă la export. Verificarea offline acoperă descărcare explicită, anulare, lipsă de spațiu, reluare și actualizare fără pierderea formularului.

Au trecut 26 scenarii distincte de browser, inclusiv parcurgerea a două săptămâni, săptămâna WebKit și verificarea NPC fără reluarea introducerii. Pe ultimul build, 13 scenarii UI/cont/NPC și trei scenarii telefon/mașină au trecut din nou. Nu au fost trimise e-mailuri reale în aceste teste; cererile de cont sunt simulate controlat.

Verificarea vizuală finală a cursei cu buget real din joc a confirmat preluarea la (438,340) și oprirea la bancă la (1270,550), coordonate în ilustrația-sursă; mașina nu urcă la uși.
