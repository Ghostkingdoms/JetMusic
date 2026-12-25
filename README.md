# JetMusic

Lecteur de musique local pour ordinateur, à l'esthétique **Material You** (verte, claire/sombre) et inspiré des interfaces de streaming modernes. Application de bureau **Electron + React + TypeScript**, pensée pour Windows d'abord, avec une déclinaison Android prévue plus tard.

<p>
  <img src="docs/screenshots/lecture-sombre.png" alt="Vue Lecture en thème sombre" width="49%" />
  <img src="docs/screenshots/lecture-clair.png" alt="Vue Lecture en thème clair" width="49%" />
</p>
<p>
  <img src="docs/screenshots/bibliotheque-sombre.png" alt="Bibliothèque en thème sombre" width="100%" />
</p>

## Fonctionnalités (v0.1)

- **Lecture locale uniquement** : MP3, M4A et AAC, plus FLAC, WAV, OGG et OPUS.
- **Vue Lecture** : grande pochette, titre, artiste, barre de progression, lecture/pause, morceau précédent/suivant.
- **Transport** : boutons arrondis, lecture aléatoire, répétition (désactivée / toute la bibliothèque / un morceau), favoris.
- **Barre de lecture permanente** : mini-lecteur en bas avec progression, volume, coupure du son et contrôles rapides.
- **Bibliothèque** : ajout d'un dossier, glisser-déposer de fichiers ou de dossiers, recherche instantanée (titre, artiste, album, fichier), bouton « Tout lire ».
- **Favoris** : vue dédiée, alimentée par le cœur des morceaux.
- **Pochettes** : image intégrée aux fichiers ou image du dossier (`cover.*`, `folder.*`, `front.jpg`), mise en cache locale.
- **Thème Material You** : palette tonale verte, bascule clair/sombre, barre de titre native synchronisée.
- **Mémorisation** : volume, sourdine, aléatoire, répétition, favoris, thème, dernier morceau et position de lecture sont conservés au redémarrage.
- **Raccourcis** : `Espace` met en lecture/pause (hors champ de saisie) ; les touches multimédias du système sont prises en charge via Media Session.
- **Sans lecture automatique au démarrage** : le dernier morceau est restauré en pause, à la position mémorisée.

## Prérequis

- Windows 10/11 (le développement macOS/Linux est possible, l'empaquetage est réglé pour Windows).
- [Node.js](https://nodejs.org/) récent (testé avec Node 26) et npm.

## Démarrage

```bash
npm install
npm run dev
```

> Si `npm install` n'a pas téléchargé le binaire Electron (scripts d'installation bloqués par npm), lancez une fois :
> `node node_modules/electron/install.js`

Au premier lancement, cliquez sur **Ajouter un dossier** ou glissez-déposez vos fichiers/dossiers de musique dans la fenêtre.

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Lance l'application en mode développement (rechargement à chaud). |
| `npm start` | Prévisualise le build de production. |
| `npm run typecheck` | Vérifie les types TypeScript du processus principal et du rendu. |
| `npm run build` | Vérifie les types et compile dans `out/`. |
| `npm run build:unpack` | Produit une version non empaquetée dans `dist/win-unpacked/`. |
| `npm run build:win` | Génère l'installateur Windows (NSIS) dans `dist/`. |

## Structure du projet

```text
src/
├─ main/                 Processus principal Electron
│  ├─ index.ts           Fenêtre, protocole jetmusic://, flux audio avec Range, IPC
│  └─ library.ts         Scan des dossiers, lecture des métadonnées, cache des pochettes
├─ preload/              Pont sécurisé window.api
├─ renderer/             Interface React + MUI
│  ├─ index.html
│  └─ src/
│     ├─ App.tsx         Coquille, glisser-déposer, raccourci Espace, notifications
│     ├─ theme.ts        Jetons tonaux Material You et thème MUI
│     ├─ state/          PlayerContext : état, lecture audio, persistance
│     ├─ components/     Vue Lecture, Bibliothèque/Favoris, mini-lecteur, barres, pochettes
│     └─ lib/            Formatage (temps, quantités) et helpers
└─ shared/types.ts       Types partagés
```

### Choix techniques

- **Electron 45 + electron-vite 6 + Vite 8 + React 19 + TypeScript 5.9.**
- **MUI 9** (`@mui/material`, `@mui/icons-material`) avec un thème personnalisé à jetons tonaux dans `src/renderer/src/theme.ts`. L'accent Material You est vert ; la couleur dynamique par pochette n'est pas activée en v0.1.
- **music-metadata** (ESM) est intégré au bundle du processus principal via `externalizeDeps.exclude` afin d'éviter les soucis de chargement ESM dans Electron.
- **Flux local** : les fichiers ne sont jamais copiés. L'application expose un protocole privilégié `jetmusic://local/audio?path=…` (avec support HTTP `Range` / `206`) pour la lecture et le seek ; les pochettes passent par `jetmusic://local/cover?file=…`.
- **Stockage** : `%APPDATA%\JetMusic\library.json` pour la bibliothèque et `%APPDATA%\JetMusic\covers\` pour les pochettes extraites. Les préférences d'interface sont dans `localStorage` (`jetmusic:state:v1`).
- **Sécurité** : `contextIsolation` activé, `nodeIntegration` désactivé, pont `window.api` minimal, CSP appliquée au build.

## Limitations connues (v0.1)

- Windows est la cible principale ; les boutons de fenêtre sont personnalisés pour Windows.
- Le logo et l'icône de l'application restent à définir (l'icône Electron par défaut est utilisée pour l'instant).
- Une bibliothèque très volumineuse est analysée séquentiellement lors de l'ajout (les métadonnées ne sont pas encore lues en parallèle).
- Les paroles, les listes de lecture, l'égaliseur et la lecture réseau ne sont pas inclus.

## Feuille de route

- **Android** : réutiliser l'interface React avec [Capacitor](https://capacitorjs.com/), en remplaçant l'accès aux fichiers locaux et le protocole `jetmusic://` par des plugins natifs (médiathèque, lecture en arrière-plan).
- **Logo et icône** de l'application.
- Playlists, file de lecture visible, recherche globale, pochettes dynamiques Material You.

## Auteur

Projet privé de **Ghostkingdoms**.
