# Publicarea jocului

Sursa: https://github.com/nmt65/banometrie, ramura main.
Adresa principală: https://banometrie.howeconomicsworks.com/ .

Vercel construiește și publică automat după push pe main. Verifică npm test, npm run build și scenariile relevante de browser înainte de publicare. DNS-ul este administrat de proprietar. Aliasul banometrie-seven.vercel.app redirecționează către adresa principală.

Vechea adresă https://nmt65.github.io/banometrie/ folosește ramura gh-pages numai pentru redirecționare și transferul salvării locale. Generator: node scripts/create-legacy-redirect.mjs. Publică numai index.html și sw.js generate, după ce importatorul de progres este disponibil pe Vercel; păstrează vechile resurse pentru clienții existenți. Nu porni manual workflow-uri GitHub.

Cheile Gemini, Resend, parolele SMTP și fișierele .env nu se publică. Baza de date și e-mailurile nu sunt configurate în această etapă.
