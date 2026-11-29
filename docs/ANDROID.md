# Android și instalare PWA

## Starea verificată pe acest laptop

La verificarea din 29 noiembrie 2026, proiectul are Node.js și npm compatibile cu Capacitor 8.6.3, dar laptopul nu are o comandă `java`, `JAVA_HOME` este gol, iar Android SDK nu există în locația Windows standard `C:\Users\nmt\AppData\Local\Android\Sdk`.

Din acest motiv, sursa Android poate fi generată și sincronizată, dar un APK nu poate fi compilat și verificat onest pe acest laptop până la instalarea Android Studio și Android SDK. Nu a fost descărcat automat un toolchain de mai mulți GB.

## Structura aleasă

- Capacitor: `@capacitor/core`, `@capacitor/android` și `@capacitor/cli` 8.6.3.
- Identificator Android: `ro.panavineri.lifesimulator`.
- Nume: `Până Vineri`.
- Conținut web nativ: directorul Vite `dist`.
- Orientare Android: orizontală (sensorLandscape), configurată în manifestul nativ.
- Fundal nativ: crem `#fff7e9`.
- PWA: `public/manifest.webmanifest`, ecran complet, orientare orizontală, iconuri PNG de 192 și 512 px și variantă maskable.
- Proiect Android: generat în `android\`, sincronizat cu build-ul web și personalizat cu icon și splash proprii.

Identificatorul aplicației trebuie confirmat înainte de prima publicare în Play Store; schimbarea lui după publicare creează o aplicație diferită.

## Pregătirea mediului Android

Capacitor 8 cere Node.js 22 sau mai nou și, pentru Android, Android Studio 2025.2.1 sau mai nou plus un Android SDK. Android Studio include JDK-ul potrivit. Instalează prin SDK Manager cel puțin un Android SDK Platform și Android SDK Build-Tools; Capacitor Android acceptă dispozitive API 24+.

După instalare, verifică într-un terminal nou:

```powershell
java -version
$env:JAVA_HOME
Test-Path "$env:LOCALAPPDATA\Android\Sdk"
```

Dacă `java` nu este în PATH, setează `JAVA_HOME` către JDK-ul inclus în Android Studio și redeschide terminalul.

## Sincronizare și rulare

Din rădăcina proiectului:

```powershell
npm install
npm run cap:sync
npm run android:open
```

`cap:sync` construiește mai întâi jocul, copiază `dist` în proiectul Android. În Android Studio selectează un telefon conectat sau un emulator API 24+ și folosește Run.

Pentru un APK de depanare, după instalarea toolchain-ului:

```powershell
npm run android:build:debug
```

Rezultatul standard este `android\app\build\outputs\apk\debug\app-debug.apk`. Este un APK de depanare, nesemnat pentru publicare; nu este un release Play Store.

## PWA instalabilă și offline

Manifestul PWA trebuie legat în `<head>`:

```html
<link rel="manifest" href="./manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
```

Build-ul existent generează `dist\sw.js`; aplicația trebuie să îl înregistreze din interfața web. Manifestul și cele trei iconuri PNG trebuie incluse în lista cache-ului service worker. PWA se servește prin HTTPS (sau localhost), se deschide o dată online, apoi poate fi instalată din browser și pornită offline.

Versiunea web folosește instalarea PWA și descărcarea explicită din Setări pentru offline. Pachetul Android folosește resursele din `dist`; nu există export separat într-un singur fișier HTML.

## Actualizarea jocului nativ

După fiecare schimbare a jocului:

```powershell
npm run cap:sync
```

Nu edita manual fișierele copiate sub `android\app\src\main\assets\public`; sunt regenerate de Capacitor din `dist`.

## Surse oficiale

- [Instalarea Capacitor într-o aplicație web existentă](https://capacitorjs.com/docs/getting-started)
- [Cerințele mediului Android](https://capacitorjs.com/docs/getting-started/environment-setup)
- [Adăugarea și rularea platformei Android](https://capacitorjs.com/docs/android)
