# Publicarea jocului

Sursa jocului: https://github.com/nmt65/banometrie, ramura main.
Versiunea construită este pe ramura gh-pages; GitHub Pages citește rădăcina acesteia, cu fișier .nojekyll.
Adresa: https://nmt65.github.io/banometrie/

GitHub Actions a refuzat pornirea din cauza unei probleme de facturare a contului GitHub. Am configurat publicarea directă din gh-pages și solicitat construirea Pages separat. Workflow-ul din surse poate fi reutilizat după rezolvarea contului.

Pentru actualizare: npm ci, npm test, npm run build; publică întregul director dist pe gh-pages. Testele de browser se rulează cu npm run test:e2e după instalarea Chromium pentru Playwright. Nu publica cheia Gemini sau parole SMTP.
