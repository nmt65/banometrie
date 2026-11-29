# Vocile personajelor

Catalog: src/voice-catalog.json. Fișiere MP3 statice; cheia Gemini nu intră în joc sau GitHub.

Sunt disponibile 14 replici. Vocile băieților au fost regenerate cu Orus, Alnilam și Algenib; stilistul Alex folosește Rasalgethi. Fișierele masculine au URL-uri -male-v2 pentru a evita vechile versiuni din cache. Modele de generare: Gemini 2.5 Flash Preview TTS și Gemini 3.1 Flash TTS Preview. Audio normalizat la -16 LUFS și decodat fără erori de FFmpeg.

La prima interacțiune jocul pregătește contextul audio; la intrare în locație replica pornește automat. Nu există buton Ascultă. Setările păstrează oprirea vocilor. Transcrierea rămâne vizibilă.

Generatorul scripts/generate-voices.py citește GEMINI_API_KEY din mediu sau stdin, suportă --id / --ids și --force, --model. Înlocuirea este atomică: originalul rămâne dacă API-ul refuză cererea. Nu afișează cheia.

Referințe oficiale: https://docs.cloud.google.com/text-to-speech/docs/gemini-tts și https://ai.google.dev/gemini-api/docs/speech-generation . Lista oficială confirmă vocile masculine selectate. Pronunția și preferința timbrului rămân și o evaluare umană.

Safari pe iPhone folosește un element audio persistent, deblocat în gestul utilizatorului cu un fișier PCM silențios de 500 ms. Deblocarea se încheie prin playing/ended, promisiunea nativă sau un termen de 1,2 secunde; o promisiune WebKit rămasă în așteptare nu poate bloca toate vocile. O sesiune playback este cerută unde API-ul există. Anulările târzii ale unei replici nu opresc înregistrarea următoare. Referințe: https://bugs.webkit.org/show_bug.cgi?id=252746 și https://bugs.webkit.org/show_bug.cgi?id=178120 .

Avatarele au nume: Irina, Luca, Amira, Radu, Ilinca și Tudor. Fiecare se prezintă cu numele propriu și invită jucătorul să învețe gestionarea banilor ca adolescent. Cele șase replici Gemini sunt livrate din avatar-N-intro-v3.mp3, cu URL nou pentru evitarea cache-ului vechi. Toate cele șase fișiere au fost decodate în browser; selectarea schimbă numele implicit, păstrând pseudonimele personalizate. Generatorul acceptă --suffix pentru versiuni audio noi fără suprascrierea celor existente.
