# JetMusic

**Version 3.0.0**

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
  <img src="docs/screenshots/file-attente-sombre.png" alt="File d'attente réorganisable par glisser-déposer" width="49%" />
  <img src="docs/screenshots/menu-morceau-sombre.png" alt="Menu trois points d'un morceau de la bibliothèque" width="49%" />
</p>
<p>
  <img src="docs/screenshots/paroles-sombre.png" alt="Paroles synchronisées affichées à la place de la vue Lecture" width="49%" />
  <img src="docs/screenshots/paroles-clair.png" alt="Paroles synchronisées en thème clair" width="49%" />
</p>
<p>
  <img src="docs/screenshots/bibliotheque-sombre.png" alt="Bibliothèque en thème sombre" width="49%" />
  <img src="docs/screenshots/playlists-sombre.png" alt="Détail d'une playlist en thème sombre" width="49%" />
</p>

## Télécharger

### Dernière version — v3.0.0

- [**Dernière version (Latest)**](https://github.com/Ghostkingdoms/JetMusic/releases/latest) : la page « Latest » de GitHub Releases pointe toujours vers la version la plus récente.
- Installateur Windows : [**jetmusic-3.0.0-setup.exe**](https://github.com/Ghostkingdoms/JetMusic/releases/latest/download/jetmusic-3.0.0-setup.exe)

### Versions précédentes

Les versions antérieures restent disponibles dans la section [**Previous versions / Versions précédentes**](https://github.com/Ghostkingdoms/JetMusic/releases) de GitHub Releases.

| Version | Statut | Installateur Windows |
| --- | --- | --- |
| **v3.0.0** | **Latest** — file d'attente, paroles, menu morceau | [jetmusic-3.0.0-setup.exe](https://github.com/Ghostkingdoms/JetMusic/releases/download/v3.0.0/jetmusic-3.0.0-setup.exe) |
| v2.0.0 | Version précédente — logo Note-jet, fond dynamique, playlists | [jetmusic-2.0.0-setup.exe](https://github.com/Ghostkingdoms/JetMusic/releases/download/v2.0.0/jetmusic-2.0.0-setup.exe) |

> JetMusic n'étant pas signé par un certificat commercial, Windows SmartScreen peut afficher un avertissement au premier lancement de l'installateur (« Informations complémentaires » → « Exécuter quand même »).

## Nouveautés de la v3.0

- **File d'attente réorganisable** : nouvelle section **File d'attente** listant les morceaux à jouer. Ajoutez un morceau avec le menu ⋮ de la bibliothèque, remplissez la file avec toute la collection en un clic, retirez un morceau ou **glissez-déposez les lignes** pour changer l'ordre de lecture. Le dépôt se fait avant ou après la ligne survolée (un indicateur montre la position d'insertion). Une file vide laisse la lecture suivre l'ordre de la bibliothèque ; une file personnalisée est conservée au redémarrage.
- **Menu « trois points » par morceau** : chaque ligne de la bibliothèque, des favoris, des playlists et de la file d'attente propose un menu : **Lire**, **Ajouter aux favoris / Retirer des favoris**, **Ajouter à la file d'attente**, **Suivant** (lire juste après le morceau en cours) et **Infos** (titre, artiste, album, durée, fichier et chemin complet).
- **Paroles** : le bouton paroles du lecteur permanent remplace la zone « En cours de lecture » par un panneau de paroles centré, à la typographie du titre. JetMusic détecte d'abord les **paroles intégrées au fichier** (LRC/USLT, synchronisées ou statiques). Si elles sont synchronisées, il les affiche telles quelles ; si elles sont statiques, il cherche des **paroles synchronisées en ligne** via **LRCLIB** (sans clé) puis, en option, **Musixmatch**, et conserve les paroles intégrées si rien n'est trouvé. Les paroles synchronisées défilent automatiquement, la ligne active est mise en avant et un clic sur une ligne déplace la lecture. Un éditeur permet d'**ajouter ou modifier des paroles manuelles** au format LRC ou en texte simple, de les supprimer pour revenir aux paroles d'origine, et de relancer une recherche.
- **Distribution GitHub** : la page [Releases](https://github.com/Ghostkingdoms/JetMusic/releases) expose la dernière version dans **Latest** et les paquets des versions antérieures dans **Previous versions**. Un workflow GitHub Actions (`.github/workflows/release.yml`) construit et publie automatiquement l'installateur Windows à chaque tag `v*` poussé, en le marquant comme « Latest ».

## Fonctionnalités (v3.0)

- **Lecture locale uniquement** : MP3, M4A et AAC, plus FLAC, WAV, OGG et OPUS.
- **Vue Lecture** : grande pochette, titre, artiste, album, barre de progression, fond dégradé dynamique tiré de la pochette — sans aucun bouton.
- **Barre de lecture permanente** : mini-lecteur en bas avec pochette, titre, artiste, progression, lecture/pause, morceau précédent/suivant, lecture aléatoire, répétition (désactivée / toute la file / un morceau), favori, **paroles**, volume et coupure du son.
- **Bibliothèque** : ajout d'un dossier, glisser-déposer de fichiers ou de dossiers, recherche instantanée (titre, artiste, album, fichier), bouton « Tout lire », menu ⋮ par morceau.
- **File d'attente** : file explicite réorganisable par glisser-déposer, ajout/retrait, « Suivant », « Tout lire », « Vider la file » ; repli sur l'ordre de la bibliothèque quand elle est vide.
- **Paroles** : intégrées (synchronisées ou statiques), LRCLIB, Musixmatch en option, édition manuelle LRC/texte, re-recherche, mise en cache locale.
- **Favoris** : vue dédiée, alimentée par le cœur des morceaux ou le menu ⋮ ; la lecture des favoris reste limitée aux favoris.
- **Playlists** : création avec sélection de morceaux, mosaïque de pochettes, détail avec ajout/retrait de morceaux, renommage, suppression confirmée, lecture directe limitée à la playlist.
- **Pochettes** : image intégrée aux fichiers en priorité, sinon image du dossier uniquement pour un album unique, mise en cache locale.
- **Thème Material You** : palette tonale verte, bascule clair/sombre appliquée aussi au panneau de paroles, barre de titre native et icône de fenêtre synchronisées.
- **Mémorisation** : volume, sourdine, aléatoire, répétition, favoris, playlists, **file d'attente**, thème, dernier morceau et position de lecture sont conservés au redémarrage.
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

### Paroles en ligne

- **LRCLIB** fonctionne sans configuration (connexion Internet requise pour la recherche en ligne).
- **Musixmatch** est facultatif et nécessite une clé d'API : définissez la variable d'environnement `JETMUSIC_MUSIXMATCH_KEY` (ou `MUSIXMATCH_API_KEY`) avant de lancer JetMusic. Sans clé, Musixmatch est simplement ignoré et LRCLIB reste la source en ligne.

  ```powershell
  $env:JETMUSIC_MUSIXMATCH_KEY = "votre-clé"
  npm run dev
  ```

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Lance l'application en mode développement (rechargement à chaud). |
| `npm start` | Prévisualise le build de production. |
| `npm run typecheck` | Vérifie les types TypeScript du processus principal et du rendu. |
| `npm run build` | Vérifie les types et compile dans `out/`. |
| `npm run build:unpack` | Produit une version non empaquetée dans `dist/win-unpacked/`. |
| `npm run build:win` | Génère l'installateur Windows (NSIS) dans `dist/` (`jetmusic-3.0.0-setup.exe`). |

## Publier une version

Le workflow [`.github/workflows/release.yml`](.github/workflows/release.yml) se déclenche à chaque tag `v*` poussé :

1. il vérifie que le tag correspond à la `version` de `package.json` ;
2. il construit l'installateur Windows (`npm run build:win`) ;
3. il crée la release GitHub (ou met à jour la release existante) avec l'installateur, son `.blockmap` et `latest.yml`, et la marque **Latest**.

```bash
npm version 3.1.0 --no-git-tag-version   # ou modifiez "version" dans package.json
git commit -am "chore(release): v3.1.0"
git tag v3.1.0
git push origin main --follow-tags
```

Pour publier une version plus ancienne sans qu'elle devienne « Latest », créez la release avec `gh release create vX.Y.Z ... --latest=false` : elle apparaîtra dans **Previous versions** aux côtés des releases plus récentes.

## Structure du projet

```text
.github/workflows/        Workflow de release (tag v* → installateur + release GitHub)
build/                    Icône de l'application (icon.ico, icon.png, icon.svg)
resources/                Icônes Note-jet sombre/clair (fenêtre et interface)
src/
├─ main/                  Processus principal Electron
│  ├─ index.ts            Fenêtre, protocole jetmusic:// (CORS, flux audio Range), IPC, icônes thémées
│  ├─ library.ts          Scan des dossiers, métadonnées, pochettes, migration v1 → v2
│  └─ lyrics.ts           Paroles intégrées, LRCLIB/Musixmatch, parsing LRC, cache et paroles manuelles
├─ preload/               Pont sécurisé window.api
├─ renderer/              Interface React + MUI
│  ├─ index.html
│  └─ src/
│     ├─ App.tsx          Coquille, glisser-déposer, raccourci Espace, notifications
│     ├─ theme.ts         Jetons tonaux Material You et thème MUI
│     ├─ state/           PlayerContext : état, lecture audio, file d'attente, paroles, playlists, persistance
│     ├─ components/      NowPlaying, LyricsPanel, QueueView, TrackActionsMenu, PlaylistsView, Bibliothèque/Favoris, MiniPlayer, JetLogo, CoverArt…
│     └─ lib/             Formatage, typographie des paroles, extraction de palette des pochettes (coverPalette.ts)
└─ shared/types.ts        Types partagés (Track, Playlist, Library, LyricsResult…)
```

## Choix techniques

- **Electron 45 + electron-vite 6 + Vite 8 + React 19 + TypeScript 5.9.**
- **MUI 9** (`@mui/material`, `@mui/icons-material`) avec un thème personnalisé à jetons tonaux dans `src/renderer/src/theme.ts`. L'accent Material You est vert.
- **Fond dynamique** : dans le renderer, la pochette est redimensionnée en 40 × 40 sur un canvas puis regroupée en 4 clusters (k-means) pour extraire les couleurs dominantes ; le résultat est mis en cache par pochette et composé en dégradés adaptés au thème clair ou sombre. Le protocole `jetmusic://` est déclaré avec `corsEnabled` et renvoie `Access-Control-Allow-Origin: *` pour autoriser la lecture des pixels.
- **Logo Note-jet** : symbole SVG intégré dans l'interface (`JetLogo.tsx`) avec palettes jour/nuit, et déclinaisons PNG/ICO générées depuis la même source pour la fenêtre et l'installateur.
- **music-metadata** (ESM) est intégré au bundle du processus principal via `externalizeDeps.exclude` afin d'éviter les soucis de chargement ESM dans Electron. Il sert aussi à lire les paroles intégrées (`common.lyrics`, `lyricsToLrc`).
- **File d'attente** : la file explicite est une liste d'identifiants persistée dans `localStorage`. Tant qu'elle est vide, la lecture suit l'ordre de la bibliothèque (comportement v2) ; une file qui reflète exactement la bibliothèque suit automatiquement les morceaux ajoutés. Le glisser-déposer HTML5 calcule la position d'insertion (avant/après la ligne survolée) puis convertit l'index après retrait du morceau déplacé.
- **Paroles** : la résolution se fait dans le processus principal (pas de problème CORS) : paroles manuelles → cache → paroles intégrées synchronisées → recherche LRCLIB (API publique `lrclib.net`, sans clé, avec score titre/artiste/durée/album et priorité au synchronisé) → Musixmatch si une clé est fournie → paroles intégrées statiques conservées en dernier recours. Les résultats sont mis en cache et les paroles manuelles stockées dans `%APPDATA%\JetMusic\lyrics.json`.
- **Lecture et protocole** : les fichiers ne sont jamais copiés. L'application expose un protocole privilégié `jetmusic://local/audio?path=…` (avec support HTTP `Range` / `206`) pour la lecture et le seek ; les pochettes passent par `jetmusic://local/cover?file=…`.
- **Stockage** : `%APPDATA%\JetMusic\library.json` (version 2) pour la bibliothèque, `%APPDATA%\JetMusic\covers\` pour les pochettes extraites et `%APPDATA%\JetMusic\lyrics.json` pour les paroles manuelles et le cache des paroles. Les préférences d'interface, favoris, playlists et la file d'attente sont dans `localStorage` (`jetmusic:state:v1`).
- **Sécurité** : `contextIsolation` activé, `nodeIntegration` désactivé, pont `window.api` minimal, CSP appliquée au build.
- **Distribution** : releases GitHub créées par Actions sur tag `v*` (installateur NSIS + `.blockmap` + `latest.yml`), la plus récente marquée « Latest ».

## Mise à jour depuis les versions précédentes

- **Depuis la v2.0** : aucune action manuelle. Au premier lancement, la file d'attente est vide et la lecture reprend sur le dernier morceau en pause, à la position mémorisée, en suivant l'ordre de la bibliothèque. Le reste (favoris, playlists, thème, volume, pochettes) est conservé.
- **Depuis la v0.1** : au premier lancement, la bibliothèque existante est réanalysée et passée en version 2. Les pochettes de dossier abusivement partagées entre plusieurs albums sont retirées, celles des dossiers à album unique sont conservées, et les fichiers de pochettes devenus inutiles sont supprimés.

## Limitations connues

- Windows est la cible principale ; les boutons de fenêtre sont personnalisés pour Windows.
- Une bibliothèque très volumineuse est analysée séquentiellement lors de l'ajout (les métadonnées ne sont pas encore lues en parallèle).
- Les paroles en ligne nécessitent une connexion Internet ; Musixmatch nécessite une clé d'API (non fournie) et reste donc optionnel, LRCLIB étant la source par défaut.
- Le cache des paroles en ligne n'est pas invalidé automatiquement : le bouton « Rechercher à nouveau les paroles » relance la recherche.
- Les playlists sont stockées localement avec les préférences de l'application (pas encore d'import/export M3U) ; l'égaliseur et la lecture réseau ne sont pas inclus.
- L'installateur n'est pas signé par un certificat commercial (avertissement SmartScreen possible).

## Feuille de route

- **Android** : réutiliser l'interface React avec [Capacitor](https://capacitorjs.com/), en remplaçant l'accès aux fichiers locaux et le protocole `jetmusic://` par des plugins natifs (médiathèque, lecture en arrière-plan).
- Recherche globale, égaliseur, import/export de playlists (M3U), paroles en temps réel mot à mot.

## Auteur

Projet de **Ghostkingdoms**.
