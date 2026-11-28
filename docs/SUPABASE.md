# Conturi și salvări Supabase

Proiect: Pana Vineri - Banometrie (`zqzpsmxnpujgcgevkagr`). Tabelul `game_saves` și funcțiile pentru salvare și ștergerea contului sunt definite în migrarea din `supabase/migrations` și au fost aplicate proiectului.

## Ce mai trebuie pentru conturile publice

1. În Supabase → Authentication → URL Configuration, setează Site URL la `https://nmt65.github.io/banometrie/` și permite aceeași adresă ca Redirect URL. Pentru verificarea locală se pot adăuga separat `http://127.0.0.1:4174/` și `http://127.0.0.1:4185/`.
2. În Authentication → Email → SMTP Settings, configurează un furnizor de e-mail: server, port, utilizator, parolă și adresă de expeditor verificată. Pentru un domeniu propriu, furnizorul indică înregistrările DNS necesare.
3. Păstrează confirmarea adresei activă. Verifică mesajul de confirmare, recuperarea parolei și întoarcerea în joc pe adresa publicată.
4. Testează două conturi distincte: fiecare trebuie să vadă numai propria salvare; autentificarea pe alt dispozitiv trebuie să ceară alegerea explicită când există și progres local.

Nu este necesară o cheie service-role în browser. Configurația publică din `src/supabase-config.ts` identifică proiectul; protecția datelor este asigurată de autentificare, politici RLS și funcțiile bazei de date. Parolele SMTP și cheile administrative nu se introduc în cod sau GitHub.

Modul fără cont rămâne disponibil și salvează progresul pe dispozitiv. Ștergerea datelor browserului elimină acea copie locală.

Verificare efectuată: cererile fără autentificare către tabel și funcția de salvare au fost respinse cu 401/42501. Fluxurile reale de e-mail și separarea a două conturi reale nu au fost încă verificate.
