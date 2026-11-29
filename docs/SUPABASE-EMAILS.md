# E-mailurile contului Până Vineri

## Stare verificată la 29 noiembrie 2026

- Domeniul `howeconomicsworks.com` este verificat în Resend, regiunea `eu-west-1`.
- Autentificarea directă la SMTP Resend și comanda SMTP `NOOP` au răspuns cu succes. Nu a fost trimis niciun mesaj de test.
- Setările publice Supabase indică faptul că autentificarea prin e-mail este activă, înscrierea este permisă, iar confirmarea adresei este obligatorie.
- Nu există în acest mediu o sesiune Management API Supabase cu care să poată fi citită configurația SMTP privată. Prin urmare, legătura Supabase → Resend și activarea șabloanelor de mai jos nu sunt încă verificate.

## Configurația SMTP în Supabase

În Supabase Dashboard, deschide **Authentication → SMTP Settings**, activează SMTP personalizat și completează:

| Câmp | Valoare |
| --- | --- |
| Sender email | `pana-vineri@howeconomicsworks.com` |
| Sender name | `Până Vineri` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | cheia API Resend, introdusă numai în Dashboard |

Nu salva cheia API în repository, în codul client sau în capturi. Nu modifica DNS: domeniul este deja verificat.

După salvare, verifică în **Authentication → URL Configuration**:

- Site URL să fie adresa publică exactă a jocului.
- Redirect URLs să includă adresa publică exactă și variantele de preview folosite pentru testare.
- Confirm email să rămână activ.
- Tracking-ul linkurilor să fie dezactivat în Resend; rescrierea linkurilor poate invalida URL-urile Supabase.

## Șabloane și subiecte

Fișierele sunt în `supabase/email-templates/`. Copiază conținutul fiecărui fișier în slotul corespunzător din **Authentication → Email Templates**.

| Slot Supabase | Fișier | Subiect recomandat |
| --- | --- | --- |
| Confirm signup | `confirmation.html` | `Confirmă contul Până Vineri` |
| Reset password | `recovery.html` | `Resetează parola Până Vineri` |
| Invite user | `invite.html` | `Ai fost invitat în Până Vineri` |
| Change email address | `email-change.html` | `Confirmă noua adresă Până Vineri` |
| Magic link | `magic-link.html` | `Linkul tău de conectare Până Vineri` |
| Reauthentication | `reauthentication.html` | `{{ .Token }} este codul tău Până Vineri` |
| Password changed notification | `password-changed.html` | `Parola contului Până Vineri a fost schimbată` |
| Email changed notification | `email-changed.html` | `Adresa contului Până Vineri a fost schimbată` |

Șabloanele de notificare se trimit numai dacă notificările respective sunt activate în proiect.

## Verificare fără e-mailuri nesolicitate

1. Salvează SMTP și șabloanele în Supabase.
2. Folosește numai o adresă de test controlată de proprietarul proiectului.
3. Creează un cont din joc și verifică pagina „Verifică adresa de e-mail”.
4. Retrimite confirmarea o singură dată și verifică faptul că mesajul nu dezvăluie dacă o adresă arbitrară există.
5. Cere recuperarea parolei și verifică pagina generică „Verifică mesajele primite”.
6. Deschide linkul, alege parola nouă și verifică pagina de succes din joc.
7. Refolosește linkul consumat și verifică pagina „Linkul nu mai este valabil”.

## Integrarea callbackurilor în aplicația gazdă

`AccountHooks` acceptă opțional `showAccount()`. Aplicația gazdă trebuie să îl implementeze prin deschiderea modalului `account`, astfel încât evenimentul Supabase `PASSWORD_RECOVERY` și erorile de link să fie vizibile imediat.

La pornire, modulul de cont trebuie încărcat și dacă URL-ul conține `error`, `error_code` sau `error_description`, nu doar `access_token`, `type=recovery` ori `code`. După ce Supabase a consumat callbackul, parametrii de autentificare trebuie eliminați din bara de adresă fără reîncărcarea paginii.

## Surse oficiale

- Supabase: `https://supabase.com/docs/guides/auth/auth-smtp`
- Supabase: `https://supabase.com/docs/guides/auth/auth-email-templates`
- Supabase JS resend: `https://supabase.com/docs/reference/javascript/auth-resend`
- Resend SMTP pentru Supabase: `https://resend.com/docs/send-with-supabase-smtp`

