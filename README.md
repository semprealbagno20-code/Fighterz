# STREAMERS FIGHTERS — David Rubino vs GrenBaud

Picchiaduro arcade 2D in pixel art, progettato per Android in orizzontale. Questa versione usa i due sprite PNG trasparenti generati per il progetto, disegnati direttamente sul canvas con `image-rendering: pixelated`.

## Contenuto della build 0.2.0

- David Rubino e GrenBaud come PNG sprite separati con canale alpha.
- Schermata di selezione personaggio.
- Combattimento 1 giocatore contro CPU.
- Pugno, calcio, difesa, salto e super-attacco.
- Barra vita, energia, timer, collisioni, stun, knockback ed effetti d'impatto.
- Arena arcade in pixel art con skyline e insegne neon.
- Controlli touch e tastiera.
- Wrapper Android WebView nativo, modalità landscape e schermo immersivo.
- GitHub Actions per compilare e allegare l'APK.

## Giocare subito nel browser

Aprire `game/index.html` con un browser moderno. Per il test più fedele usare un server statico locale/HTTPS e orientare il telefono in orizzontale. I file sono tutti locali: il gioco non richiede librerie CDN.

## Generare l'APK con GitHub

1. Crea un repository GitHub vuoto e carica tutto il contenuto di questa cartella nella sua root.
2. Apri la scheda **Actions** e abilita le GitHub Actions, se richiesto.
3. Avvia **Build Android APK** con **Run workflow**, oppure fai un push su `main`/`master`.
4. Quando il workflow termina, apri la run e scarica l'artefatto **Streamers-Fighters-Android-APK**.
5. Estrai lo ZIP dell'artefatto: contiene `Streamers-Fighters-debug.apk`, installabile su Android abilitando l'installazione da quella sorgente.

Per creare anche un GitHub Release pubblico con l'APK allegato, crea e pubblica un tag che inizi con `v`, per esempio `v0.2.0`. Il workflow crea la release e allega il file APK.

## Build locale con Android Studio

Apri la cartella `android-wrapper` in Android Studio e lancia `app > Tasks > build > assembleDebug`. È richiesto JDK 17 e Android SDK 35; Gradle 8.9 viene usato dal workflow GitHub.

## Struttura

```text
.
├── game/                         # versione browser
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── assets/sprites/           # PNG dei due combattenti
├── android-wrapper/              # progetto Android WebView
│   └── app/src/main/...
└── .github/workflows/
    └── android-apk.yml           # build APK su GitHub Actions
```

## Comandi

- Touch: ◀ ▶ per muoversi, ⬆ per saltare, DIFESA, PUGNO, CALCIO, SUPER.
- Tastiera: A/D o frecce, W/Spazio, J, K, L, U.

## Nota sui personaggi

Le immagini sono illustrazioni pixel-art stilizzate create per questo prototipo, non scansioni fotografiche né ricostruzioni ufficiali dei creator.

## Pubblicare anche la demo giocabile su GitHub Pages

Dopo aver caricato il repository, vai in **Settings > Pages**, scegli **Deploy from a branch**, seleziona `main` (o `master`) e la cartella `/ (root)`. La pagina iniziale inoltra a `game/index.html`. La demo browser e l'APK Android sono due uscite dello stesso progetto.
