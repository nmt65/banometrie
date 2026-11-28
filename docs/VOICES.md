# Vocile personajelor

Replicile și distribuția vocilor sunt în `src/voice-catalog.json`. Fișierele finale sunt MP3 statice în `public/voices`; jocul nu trimite cheia Gemini și nu generează audio în browser.

Generatorul `scripts/generate-voices.py` citește cheia din variabila de mediu `GEMINI_API_KEY` sau de la intrarea standard, fără a o scrie pe disc. Necesită Python și FFmpeg. Rulează `python scripts/generate-voices.py` într-un mediu care are cheia configurată, apoi `npm run build`.

Fiecare voce este generată în limba română cu Gemini 2.5 Flash Preview TTS și normalizată la -16 LUFS. Generatorul păstrează fișierele deja existente și actualizează `src/voice-availability.json`. Ascultarea manuală rămâne necesară pentru pronunție, identitate și ritm înainte de publicare. Nu marca un fișier disponibil fără verificare.

Starea curentă: sunt generate 12 fișiere Gemini: șase avatare și cele șase locații. Replicile suplimentare pentru raportul de vineri și mentorul atelierului au rămas text, fiindcă s-a epuizat cota zilnică. Redarea și decodarea sunt verificate tehnic; evaluarea umană completă a pronunției rămâne deschisă.

Documentație: https://ai.google.dev/gemini-api/docs/speech-generation
