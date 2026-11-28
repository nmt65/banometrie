# Publicare în `nmt65/banometrie`

## Repository

Repository: [`nmt65/banometrie`](https://github.com/nmt65/banometrie). GitHub Pages este configurat să publice prin GitHub Actions la adresa `https://nmt65.github.io/banometrie/`. Verifică rezultatul ultimului workflow înainte de distribuirea adresei.

## Ce publică workflow-ul

`.github/workflows/pages.yml` pornește la fiecare push pe `main` sau manual. El:

1. instalează exact dependențele din `package-lock.json` cu Node.js 22;
2. rulează toate testele;
3. construiește aplicația cu `npm run build`;
4. încarcă numai directorul static `dist`;
5. îl publică în mediul protejat `github-pages`.

Acțiunile GitHub sunt fixate la SHA-uri complete ale versiunilor oficiale verificate, nu la etichete mutabile.

## Prima publicare

1. Copiază în repository sursa proiectului, inclusiv `package-lock.json`, `public`, `scripts`, `src`, `tests`, `index.html`, `vite.config.ts` și workflow-ul.
2. În GitHub, deschide **Settings → Pages**.
3. La **Build and deployment → Source**, selectează **GitHub Actions**.
4. Fă push pe `main` sau pornește manual workflow-ul **Publică jocul pe GitHub Pages** din fila Actions.
5. Verifică ambele joburi, `build` și `deploy`, înainte de a distribui linkul.

Adresa așteptată este `https://nmt65.github.io/banometrie/`. Configurația Vite folosește căi relative, astfel încât resursele, manifestul PWA și service worker-ul funcționează sub subdirectorul `/banometrie/`.

## Permisiuni și siguranță

Workflow-ul are numai permisiunile cerute de GitHub Pages: citire conținut, scriere Pages și emiterea tokenului de identitate pentru deployment. Nu primește secrete de publicare, nu construiește APK-ul Android și nu publică fișierele sursă ca site.

`concurrency` păstrează o singură publicare activă și anulează o versiune veche dacă apare un push nou. Un build cu teste eșuate nu ajunge la jobul de publicare.

## Revenire și diagnostic

- Pentru o corecție, fă un commit nou pe `main`; workflow-ul publică din nou automat.
- Pentru a opri publicarea automată, dezactivează workflow-ul din fila Actions sau schimbă sursa Pages din Settings.
- Dacă `configure-pages` raportează că Pages nu este activ, selectează mai întâi sursa **GitHub Actions** în Settings → Pages.
- Dacă build-ul nu găsește dependențele, verifică faptul că `package.json` și `package-lock.json` sunt ambele în rădăcina repository-ului.

## Documentație oficială

- [Workflow-uri personalizate pentru GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Configurarea sursei de publicare](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
