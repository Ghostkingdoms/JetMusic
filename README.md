# JetMusic

**Version 2.0.0**

Lecteur de musique local pour ordinateur, à l'esthétique **Material You** (verte, claire/sombre) et inspiré des interfaces de streaming modernes. Application de bureau **Electron + React + TypeScript**, pensée pour Windows d'abord, avec une déclinaison Android prévue plus tard.

<p>
  <img src="resources/icon-dark.png" alt="Logo Note-jet de JetMusic en thème sombre" width="88" />
  <img src="resources/icon-light.png" alt="Logo Note-jet de JetMusic en thème clair" width="88" />
</p>

<p>
  <img src="docs/screenshots/lecture-sombre.png" alt="Vue Lecture en thème sombre, fond dégradé issu de la pochette" width="49%" />
  <img src="docs/screenshots/lecture-clair.png" alt="Vue Lecture en thème clair, fond dégradé issu de la pochette" width="49%" />
</p>
<p>
  <img src="docs/screenshots/bibliotheque-sombre.png" alt="Bibliothèque en thème sombre" width="49%" />
  <img src="docs/screenshots/playlists-sombre.png" alt="Détail d'une playlist en thème sombre" width="49%" />
</p>

## Nouveautés de la v2.0

- **Logo Note-jet adaptatif** : le logo de l'application (note filante sur pastille verte, affinée en nuance claire/sombre) remplace l'ancienne icône générique. Il s'adapte automatiquement au thème dans l'interface, dans la barre de titre, sur l'icône de la fenêtre et dans l'installateur Windows.
- **Vue « En cours de lecture » repensée** : la pochette est agrandie et l'arrière-plan prend les couleurs dominantes de la pochette du morceau en cours, sous forme de dégradé doux adapté au thème. Tous les boutons ont été retirés de cette vue : il n'y reste que la pochette, le titre, l'artiste, l'album et la barre de progression. Le transport (lecture/pause, précédent/suivant, aléatoire, répétition) vit désormais dans la barre de lecture permanente en bas.
- **Playlists personnalisées** : nouvelle section **Playlists** pour créer ses propres sélections à partir de la bibliothèque. On peut nommer une playlist, cocher des morceaux (avec recherche), en ajouter ou en retirer, la renommer, la supprimer et la lire d'un clic. La lecture, le morceau suivant/précédent, l'aléatoire et la répétition restent dans la file de la playlist ouverte.
- **Pochettes partagées corrigées** : l'image d'un dossier (`cover.jpg`, `folder.*`, `front.jpg`…) n'est plus appliquée qu'aux morceaux d'un dossier contenant un seul album (ou sans album tagué). Dans un dossier qui mélange plusieurs albums, les morceaux sans pochette intégrée n'affichent plus la pochette d'un autre album. Les bibliothèques existantes sont migrées automatiquement (version 2) au premier lancement, avec nettoyage des anciennes pochettes devenues orphelines.

## Fonctionnalités (v2.0)

- **Lecture locale uniquement** : MP3, M4A et AAC, plus FLAC, WAV, OGG et OPUS.
- **Vue Lecture** : grande pochette, titre, artiste, album, barre de progression, fond dégradé dynamique tiré de la pochette — sans aucun bouton.
- **Barre de lecture permanente** : mini-lecteur en bas avec pochette, titre, artiste, progression, lecture/pause, morceau précédent/suivant, lecture aléatoire, répétition (désactivée / toute la file / un morceau), favori, volume et coupure du son.
- **Bibliothèque** : ajout d'un dossier, glisser-déposer de fichiers ou de dossiers, recherche instantanée (titre, artiste, album, fichier), bouton « Tout lire ».
- **Favoris** : vue dédiée, alimentée par le cœur des morceaux ; la lecture des favoris reste limitée aux favoris.
- **Playlists** : création avec sélection de morceaux, mosaïque de pochettes, détail avec ajout/retrait de morceaux, renommage, suppression confirmée, lecture directe limitée à la playlist.
- **Pochettes** : image intégrée aux fichiers en priorité, sinon image du dossier uniquement pour un album unique, mise en cache locale.
- **Thème Material You** : palette tonale verte, bascule clair/sombre, barre de titre native et icône de fenêtre synchronisées.
- **Mémorisation** : volume, sourdine, aléatoire, répétition, favoris, playlists, thème, dernier morceau et position de lecture sont conservés au redémarrage.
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
| `npm run build:win` | Génère l'installateur Windows (NSIS) dans `dist/` (`jetmusic-2.0.0-setup.exe`). |

## Structure du projet

```text
build/                    Icône de l'application (icon.ico, icon.png, icon.svg)
resources/                Icônes Note-jet sombre/clair (fenêtre et interface)
src/
├─ main/                  Processus principal Electron
│  ├─ index.ts            Fenêtre, protocole jetmusic:// (CORS, flux audio Range), IPC, icônes thémées
│  └─ library.ts          Scan des dossiers, métadonnées, pochettes, migration v1 → v2
├─ preload/               Pont sécurisé window.api
├─ renderer/              Interface React + MUI
│  ├─ index.html
│  └─ src/
│     ├─ App.tsx          Coquille, glisser-déposer, raccourci Espace, notifications
│     ├─ theme.ts         Jetons tonaux Material You et thème MUI
│     ├─ state/           PlayerContext : état, lecture audio, file active, playlists, persistance
│     ├─ components/      NowPlaying, PlaylistsView, Bibliothèque/Favoris, MiniPlayer, JetLogo, CoverArt…
│     └─ lib/             Formatage, extraction de palette des pochettes (coverPalette.ts)
└─ shared/types.ts        Types partagés (Track, Playlist, Library…)
```

## Choix techniques

- **Electron 45 + electron-vite 6 + Vite 8 + React 19 + TypeScript 5.9.**
- **MUI 9** (`@mui/material`, `@mui/icons-material`) avec un thème personnalisé à jetons tonaux dans `src/renderer/src/theme.ts`. L'accent Material You est vert.
- **Fond dynamique** : dans le renderer, la pochette est redimensionnée en 40 × 40 sur un canvas puis regroupée en 4 clusters (k-means) pour extraire les couleurs dominantes ; le résultat est mis en cache par pochette et composé en dégradés adaptés au thème clair ou sombre. Le protocole `jetmusic://` est déclaré avec `corsEnabled` et renvoie `Access-Control-Allow-Origin: *` pour autoriser la lecture des pixels.
- **Logo Note-jet** : symbole SVG intégré dans l'interface (`JetLogo.tsx`) avec palettes jour/nuit, et déclinaisons PNG/ICO générées depuis la même source pour la fenêtre et l'installateur.
- **music-metadata** (ESM) est intégré au bundle du processus principal via `externalizeDeps.exclude` afin d'éviter les soucis de chargement ESM dans Electron.
- **Lecture et protocole** : les fichiers ne sont jamais copiés. L'application expose un protocole privilégié `jetmusic://local/audio?path=…` (avec support HTTP `Range` / `206`) pour la lecture et le seek ; les pochettes passent par `jetmusic://local/cover?file=…`.
- **Stockage** : `%APPDATA%\JetMusic\library.json` (version 2) pour la bibliothèque et `%APPDATA%\JetMusic\covers\` pour les pochettes extraites. Les préférences d'interface, les favoris et les playlists sont dans `localStorage` (`jetmusic:state:v1`).
- **Sécurité** : `contextIsolation` activé, `nodeIntegration` désactivé, pont `window.api` minimal, CSP appliquée au build.

## Mise à jour depuis la v0.1

Aucune action manuelle n'est nécessaire : au premier lancement, la bibliothèque existante est réanalysée et passée en version 2. Les pochettes de dossier abusivement partagées entre plusieurs albums sont retirées, celles des dossiers à album unique sont conservées, et les fichiers de pochettes devenus inutiles sont supprimés.

## Limitations connues

- Windows est la cible principale ; les boutons de fenêtre sont personnalisés pour Windows.
- Une bibliothèque très volumineuse est analysée séquentiellement lors de l'ajout (les métadonnées ne sont pas encore lues en parallèle).
- Les paroles, l'égaliseur et la lecture réseau ne sont pas inclus.
- Les playlists sont stockées localement avec les préférences de l'application (pas encore d'import/export M3U).

## Feuille de route

- **Android** : réutiliser l'interface React avec [Capacitor](https://capacitorjs.com/), en remplaçant l'accès aux fichiers locaux et le protocole `jetmusic://` par des plugins natifs (médiathèque, lecture en arrière-plan).
- File de lecture visible, recherche globale, égaliseur, paroles et import/export de playlists (M3U).

## Auteur

Projet de **Ghostkingdoms**.
