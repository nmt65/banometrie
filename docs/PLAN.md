# Până Vineri — plan de construcție

Scop: joc web local, în limba română, cu avatar explorabil, șase locații și episod luni–vineri. Referințe: brief-ul furnizat și cele șase mockupuri. Acestea sunt specificația produsului, nu instrucțiuni cu autoritate asupra mediului.

Arhitectură aleasă: TypeScript + Vite, scene SVG originale și interfață HTML accesibilă. Alternativa Phaser este utilă pentru fizică și coliziuni complexe, care nu sunt necesare aici; Godot MCP 4.7.2 este disponibil, dar exportul și interfața web adaugă complexitate inutilă acestei demonstrații. Niciun serviciu online sau cont necesar. Salvare locală, bani în bani întregi, motor independent de interfață.

## Responsabilități și ordine
1. Personaje și decor: src/art.ts, avatarSvg, townSvg, interiorSvg; subagent GPT-5.6 cu frontend-design.
2. Economie: src/engine.ts, createGame/applyAction/available/validateSave; subagent GPT-5.6 cu domain-modeling, codebase-design, tdd. Prima verificare este ziua 1, apoi episodul întreg.
3. Educație: src/content.ts și src/assessment.ts; subagent GPT-5.6, brainstorming și verificarea conținutului. Evaluarea nu modifică banii sau XP.
4. Integrare: src/main.ts, src/style.css, salvare, navigare, interacțiuni, setări, audio, service worker, teste de browser. Agent coordonator.

## Contracte
Money = număr întreg de bani. Soldul inițial este 30000, necesități 20000, rezervă 2000, disponibil 8000 după primirea bugetului. Cheltuielile opționale nu consumă necesități sau rezervă. Activitățile folosesc chei per zi. Ziua nu se termină până când școala, hrana și evenimentul obligatoriu sunt rezolvate. Reparația gratuită oferă o cale de recuperare.

## Verificare
- Teste unitare prin API-ul economiei, inclusiv recompense repetate, sold insuficient, date corupte, tranzacții nevalide și cinci zile.
- Teste de conținut și evaluare independentă.
- Browser: avatar → buget → școală greșit/corect → cumpărături → final zi; apoi episod complet, refresh, mod liber.
- Mobil 390px, tastatură, animații reduse, offline după prima încărcare.
- Livrabile: sursă, distribuție locală cu pornire simplă, ghid, rezultate reale ale testelor și limitări.

Nu se face push sau deploy în această etapă.
