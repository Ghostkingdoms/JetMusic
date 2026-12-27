# JetMusic

**Version 3.2.1**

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
  <img src="docs/screenshots/epingle-sombre.png" alt="Fenêtre épingle compacte : pochette seule, puis HUD de lecture révélé au survol" width="22%" />
  <img src="docs/screenshots/epingle-clair.png" alt="Fenêtre épingle compacte en thème clair" width="22%" />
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
  <img src="docs/screenshots/folders-sombre.png" alt="Onglet Dossiers : sources de musique et sauvegarde en thème sombre" width="49%" />
</p>
<p>
  <img src="docs/screenshots/suppression-dialog-sombre.png" alt="Confirmation de suppression définitive d'un morceau" width="49%" />
  <img src="docs/screenshots/playlists-sombre.png" alt="Détail d'une playlist en thème sombre" width="49%" />
</p>

## Télécharger

### Dernière version — v3.2.1

- [**Dernière version (Latest)**](https://github.com/Ghostkingdoms/JetMusic/releases/latest) : la page « Latest » de GitHub Releases pointe toujours vers la version la plus récente.
- Installateur Windows : [**jetmusic-3.2.1-setup.exe**](https://github.com/Ghostkingdoms/JetMusic/releases/latest/download/jetmusic-3.2.1-setup.exe)

### Versions précédentes

Les versions antérieures restent disponibles dans la section [**Previous versions / Versions précédentes**](https://github.com/Ghostkingdoms/JetMusic/releases) de GitHub Releases.

| Version | Statut | Installateur Windows |
| --- | --- | --- |
| **v3.2.1** | **Latest** — actualisation de la bibliothèque, bouton cible vers le morceau en cours | [jetmusic-3.2.1-setup.exe](https://github.com/Ghostkingdoms/JetMusic/releases/download/v3.2.1/jetmusic-3.2.1-setup.exe) |
| v3.2.0 | Version précédente — stockage robuste et sauvegardes, onglet Dossiers, suppression définitive | [jetmusic-3.2.0-setup.exe](https://github.com/Ghostkingdoms/JetMusic/releases/download/v3.2.0/jetmusic-3.2.0-setup.exe) |
| v3.1.0 | Version précédente — raccourcis Lecture, tri de la bibliothèque, fenêtre épingle | [jetmusic-3.1.0-setup.exe](https://github.com/Ghostkingdoms/JetMusic/releases/download/v3.1.0/jetmusic-3.1.0-setup.exe) |
| v3.0.0 | Version précédente — file d'attente, paroles, menu morceau | [jetmusic-3.0.0-setup.exe](https://github.com/Ghostkingdoms/JetMusic/releases/download/v3.0.0/jetmusic-3.0.0-setup.exe) |
| v2.0.0 | Version précédente — logo Note-jet, fond dynamique, playlists | [jetmusic-2.0.0-setup.exe](https://github.com/Ghostkingdoms/JetMusic/releases/download/v2.0.0/jetmusic-2.0.0-setup.exe) |

> JetMusic n'étant pas signé par un certificat commercial, Windows SmartScreen peut afficher un avertissement au premier lancement de l'installateur (« Informations complémentaires » → « Exécuter quand même »).

## Nouveautés de la v3.2.1

- **Actualiser la bibliothèque sans redémarrer** : l'en-tête de la Bibliothèque propose un bouton **Actualiser** (icône en forme de flèche circulaire). Il réanalyse tous les dossiers déjà ajoutés et intègre les nouveaux fichiers audio trouvés, sans perdre les favoris, playlists, pochettes ni la file d'attente. Une notification indique le nombre de morceaux ajoutés ou signale qu'aucun nouveau morceau n'a été trouvé ; relancer l'actualisation ne crée pas de doublon.
- **Revenir au morceau en cours** : un bouton **Cible** (icône de localisation) dans l'en-tête de la Bibliothèque fait défiler la liste jusqu'au morceau en cours de lecture. Si une recherche le masque, elle est effacée automatiquement ; la ligne ciblée est mise en évidence un court instant. Le bouton est désactivé lorsqu'aucun morceau n'est chargé.

## Nouveautés de la v3.2

- **Stockage robuste et sauvegardes automatiques** : les favoris, playlists, file d'attente, dernier morceau, position, thème, volume et tri quittent `localStorage` pour un fichier `%APPDATA%\JetMusic\state.json` géré par le processus principal, aux côtés de `library.json`. Les écritures sont atomiques (fichier temporaire puis renommage), chaque fichier conserve une copie `.bak` et des **sauvegardes horodatées** dans `%APPDATA%\JetMusic\backups\` (jusqu'à 20 par fichier, plus une copie quotidienne au démarrage). Si un fichier est corrompu ou manquant, JetMusic le **restaure automatiquement** depuis la sauvegarde valide la plus récente. L'installateur NSIS ne touche jamais aux données utilisateur lors d'une mise à jour (`deleteAppDataOnUninstall: false`), et les tests E2E utilisent désormais un profil isolé (`JETMUSIC_USER_DATA`).
- **Onglet Dossiers** : la barre latérale propose une section **Dossiers** listant chaque dossier de musique ajouté, son chemin et son nombre de morceaux, avec un bouton **Ajouter un dossier**. Le bouton **Retirer** écarte un dossier de la bibliothèque (ainsi que ses morceaux, favoris, playlists et file) **sans supprimer aucun fichier du disque**, après confirmation.
- **Sauvegarde exportable** : depuis l'onglet Dossiers, **Exporter** enregistre un fichier JSON contenant la bibliothèque complète et l'état du lecteur ; **Importer** restaure une sauvegarde après confirmation (une copie de sécurité de l'état courant est conservée automatiquement dans `backups`).
- **Suppression définitive d'un morceau** : le menu ⋮ de chaque morceau propose désormais **Supprimer définitivement**. Après un dialogue de confirmation rappelant le chemin du fichier, le morceau est retiré de la bibliothèque, des favoris, des playlists et de la file d'attente, sa pochette et ses paroles en cache sont nettoyées, et **le fichier audio est supprimé du disque**. Si le morceau supprimé était en cours de lecture, la lecture s'arrête et bascule sur le premier morceau restant.
- **Guide « Ajoutez votre musique » masqué** : la carte d'accueil de la barre latérale disparaît dès qu'au moins un dossier (ou un morceau) est présent dans la bibliothèque, et réapparaît quand la bibliothèque est entièrement vidée.
- **Retour à Lecture depuis le lecteur permanent** : cliquer sur la pochette, le titre ou l'artiste du mini-lecteur en bas de fenêtre ramène immédiatement à l'onglet **Lecture**, depuis n'importe quelle vue.

## Nouveautés de la v3.1

- **Raccourcis clavier de l'écran Lecture** : sur la vue Lecture, `Espace` met en lecture/pause, `←` / `→` reculent ou avancent de 5 secondes (maintenir la touche pour répéter le saut), `L` affiche ou masque les paroles, `A` active/désactive la lecture aléatoire et `R` fait défiler les modes de répétition (désactivée → toute la file → un morceau). Ces raccourcis sont ignorés dans les champs de saisie, les curseurs et les dialogues ; `Espace` reste global hors champs de saisie et boutons sur les autres vues.
- **Tri de la bibliothèque et en-tête fixe** : un sélecteur permet de trier la collection par **Titre (A→Z)** (par défaut), **Artiste (A→Z)**, **Album (A→Z)**, **Durée (croissante)** ou **Ordre d'ajout**. Le tri s'applique aussi aux Favoris, au bouton « Tout lire » et à la file lancée depuis la liste, et le critère choisi est mémorisé au redémarrage. L'en-tête « Bibliothèque » (titre, recherche, tri, bouton « Tout lire ») reste fixe pendant que la liste défile.
- **Fenêtre épingle** : le bouton épingle de la barre supérieure réduit JetMusic à une petite carte compacte toujours au-dessus des autres fenêtres, n'affichant que la pochette du morceau en cours. Au survol de la souris, un HUD apparaît avec le titre, l'artiste, la progression, les commandes précédent / lecture-pause / suivant et un bouton pour revenir à la fenêtre principale (`Échap` referme aussi l'épingle). La carte se déplace en la faisant glisser ; la fenêtre principale est masquée pendant ce temps mais la lecture et l'état sont conservés.

## Nouveautés de la v3.0

- **File d'attente réorganisable** : nouvelle section **File d'attente** listant les morceaux à jouer. Ajoutez un morceau avec le menu ⋮ de la bibliothèque, remplissez la file avec toute la collection en un clic, retirez un morceau ou **glissez-déposez les lignes** pour changer l'ordre de lecture. Le dépôt se fait avant ou après la ligne survolée (un indicateur montre la position d'insertion). Une file vide laisse la lecture suivre l'ordre de la bibliothèque ; une file personnalisée est conservée au redémarrage.
- **Menu « trois points » par morceau** : chaque ligne de la bibliothèque, des favoris, des playlists et de la file d'attente propose un menu : **Lire**, **Ajouter aux favoris / Retirer des favoris**, **Ajouter à la file d'attente**, **Suivant** (lire juste après le morceau en cours) et **Infos** (titre, artiste, album, durée, fichier et chemin complet).
- **Paroles** : le bouton paroles du lecteur permanent remplace la zone « En cours de lecture » par un panneau de paroles centré, à la typographie du titre. JetMusic détecte d'abord les **paroles intégrées au fichier** (LRC/USLT, synchronisées ou statiques). Si elles sont synchronisées, il les affiche telles quelles ; si elles sont statiques, il cherche des **paroles synchronisées en ligne** via **LRCLIB** (sans clé) puis, en option, **Musixmatch**, et conserve les paroles intégrées si rien n'est trouvé. Les paroles synchronisées défilent automatiquement, la ligne active est mise en avant et un clic sur une ligne déplace la lecture. Un éditeur permet d'**ajouter ou modifier des paroles manuelles** au format LRC ou en texte simple, de les supprimer pour revenir aux paroles d'origine, et de relancer une recherche.
- **Distribution GitHub** : la page [Releases](https://github.com/Ghostkingdoms/JetMusic/releases) expose la dernière version dans **Latest** et les paquets des versions antérieures dans **Previous versions**. Un workflow GitHub Actions (`.github/workflows/release.yml`) construit et publie automatiquement l'installateur Windows à chaque tag `v*` poussé, en le marquant comme « Latest ».

## Fonctionnalités (v3.2.1)

- **Lecture locale uniquement** : MP3, M4A et AAC, plus FLAC, WAV, OGG et OPUS.
- **Vue Lecture** : grande pochette, titre, artiste, album, barre de progression, fond dégradé dynamique tiré de la pochette — sans aucun bouton ; raccourcis clavier `Espace`, `←`/`→` (±5 s, maintien), `L` (paroles), `A` (aléatoire), `R` (répétition).
- **Fenêtre épingle** : bouton épingle dans la barre supérieure, carte compacte toujours au-dessus affichant uniquement la pochette, HUD au survol (titre, artiste, progression, précédent / lecture-pause / suivant, retour), déplacement par glisser-déposer, fermeture par `Échap`.
- **Barre de lecture permanente** : mini-lecteur en bas avec pochette, titre, artiste (cliquables pour revenir à **Lecture**), progression, lecture/pause, morceau précédent/suivant, lecture aléatoire, répétition (désactivée / toute la file / un morceau), favori, **paroles**, volume et coupure du son.
- **Bibliothèque** : ajout d'un dossier, glisser-déposer de fichiers ou de dossiers, **actualisation** des dossiers ajoutés sans redémarrage, recherche instantanée (titre, artiste, album, fichier), **tri** (Titre par défaut, Artiste, Album, Durée, Ordre d'ajout), bouton **Cible** pour rejoindre le morceau en cours, en-tête fixe pendant le défilement, bouton « Tout lire », menu ⋮ par morceau (dont **Supprimer définitivement**).
- **Dossiers** : liste des dossiers sources avec chemin et nombre de morceaux, ajout, retrait sans suppression des fichiers, et carte **Sauvegarde** (export/import JSON).
- **File d'attente** : file explicite réorganisable par glisser-déposer, ajout/retrait, « Suivant », « Tout lire », « Vider la file » ; repli sur l'ordre de la bibliothèque (trié) quand elle est vide.
- **Paroles** : intégrées (synchronisées ou statiques), LRCLIB, Musixmatch en option, édition manuelle LRC/texte, re-recherche, mise en cache locale.
- **Favoris** : vue dédiée, alimentée par le cœur des morceaux ou le menu ⋮, triée avec le même critère que la bibliothèque ; la lecture des favoris reste limitée aux favoris.
- **Playlists** : création avec sélection de morceaux, mosaïque de pochettes, détail avec ajout/retrait de morceaux, renommage, suppression confirmée, lecture directe limitée à la playlist.
- **Pochettes** : image intégrée aux fichiers en priorité, sinon image du dossier uniquement pour un album unique, mise en cache locale.
- **Thème Material You** : palette tonale verte, bascule clair/sombre appliquée aussi au panneau de paroles, à la fenêtre épingle, à la barre de titre native et à l'icône de fenêtre synchronisées.
- **Mémorisation robuste** : volume, sourdine, aléatoire, répétition, favoris, playlists, **file d'attente**, **tri de la bibliothèque**, thème, dernier morceau et position de lecture sont enregistrés dans `state.json` avec copies `.bak` et sauvegardes horodatées, et restaurés automatiquement en cas d'altération.
- **Raccourcis** : raccourcis clavier de l'écran Lecture (`Espace`, `←`/`→`, `L`, `A`, `R`), `Espace` global hors champs de saisie et boutons sur les autres vues ; les touches multimédias du système sont prises en charge via Media Session.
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
| `npm run build:win` | Génère l'installateur Windows (NSIS) dans `dist/` (`jetmusic-3.2.1-setup.exe`). |

Pour lancer JetMusic avec un profil de données isolé (tests, essais sans toucher aux données réelles) : définissez la variable d'environnement `JETMUSIC_USER_DATA` avec un chemin de dossier avant le lancement.

## Publier une version

Le workflow [`.github/workflows/release.yml`](.github/workflows/release.yml) se déclenche à chaque tag `v*` poussé :

1. il vérifie que le tag correspond à la `version` de `package.json` ;
2. il construit l'installateur Windows (`npm run build:win`) ;
3. il crée la release GitHub (ou met à jour la release existante) avec l'installateur, son `.blockmap` et `latest.yml`, et la marque **Latest**.

```bash
npm version 3.2.1 --no-git-tag-version   # ou modifiez "version" dans package.json
git commit -am "chore(release): v3.2.1"
git tag v3.2.1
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
│  ├─ index.ts            Fenêtre principale + fenêtre épingle, protocole jetmusic:// (CORS, flux audio Range), IPC, icônes thémées
│  ├─ library.ts          Scan des dossiers, métadonnées, pochettes, retrait de dossier, suppression de morceau, migration v1 → v2
│  ├─ storage.ts          Écritures atomiques, copies .bak, sauvegardes horodatées et récupération automatique
│  └─ lyrics.ts           Paroles intégrées, LRCLIB/Musixmatch, parsing LRC, cache et paroles manuelles
├─ preload/               Pont sécurisé window.api (bibliothèque, état, sauvegardes, épingle)
├─ renderer/              Interface React + MUI
│  ├─ index.html
│  └─ src/
│     ├─ App.tsx          Coquille, glisser-déposer, raccourcis clavier (Espace, ←/→, L, A, R), notifications
│     ├─ theme.ts         Jetons tonaux Material You et thème MUI
│     ├─ state/           PlayerContext : état, lecture audio, file d'attente, paroles, playlists, tri, état de l'épingle, persistance
│     ├─ components/      NowPlaying, LyricsPanel, QueueView, FoldersView, TrackActionsMenu, PlaylistsView, Bibliothèque/Favoris (tri, en-tête fixe), MiniPlayer, TopBar, PinApp, JetLogo, CoverArt…
│     └─ lib/             Formatage, typographie des paroles, extraction de palette des pochettes (coverPalette.ts)
└─ shared/types.ts        Types partagés (Track, Playlist, Library, LyricsResult, LibrarySort, PinState, StoredPlayerState…)
```

## Choix techniques

- **Electron 45 + electron-vite 6 + Vite 8 + React 19 + TypeScript 5.9.**
- **MUI 9** (`@mui/material`, `@mui/icons-material`) avec un thème personnalisé à jetons tonaux dans `src/renderer/src/theme.ts`. L'accent Material You est vert.
- **Fond dynamique** : dans le renderer, la pochette est redimensionnée en 40 × 40 sur un canvas puis regroupée en 4 clusters (k-means) pour extraire les couleurs dominantes ; le résultat est mis en cache par pochette et composé en dégradés adaptés au thème clair ou sombre. Le protocole `jetmusic://` est déclaré avec `corsEnabled` et renvoie `Access-Control-Allow-Origin: *` pour autoriser la lecture des pixels.
- **Logo Note-jet** : symbole SVG intégré dans l'interface (`JetLogo.tsx`) avec palettes jour/nuit, et déclinaisons PNG/ICO générées depuis la même source pour la fenêtre et l'installateur.
- **music-metadata** (ESM) est intégré au bundle du processus principal via `externalizeDeps.exclude` afin d'éviter les soucis de chargement ESM dans Electron. Il sert aussi à lire les paroles intégrées (`common.lyrics`, `lyricsToLrc`).
- **File d'attente** : la file explicite est une liste d'identifiants persistée dans `state.json` (avec miroir `localStorage`). Tant qu'elle est vide, la lecture suit l'ordre de la bibliothèque (trié depuis la v3.1) ; une file qui reflète exactement la bibliothèque suit automatiquement les morceaux ajoutés. Le glisser-déposer HTML5 calcule la position d'insertion (avant/après la ligne survolée) puis convertit l'index après retrait du morceau déplacé.
- **Paroles** : la résolution se fait dans le processus principal (pas de problème CORS) : paroles manuelles → cache → paroles intégrées synchronisées → recherche LRCLIB (API publique `lrclib.net`, sans clé, avec score titre/artiste/durée/album et priorité au synchronisé) → Musixmatch si une clé est fournie → paroles intégrées statiques conservées en dernier recours. Les résultats sont mis en cache et les paroles manuelles stockées dans `%APPDATA%\JetMusic\lyrics.json`.
- **Lecture et protocole** : les fichiers ne sont jamais copiés. L'application expose un protocole privilégié `jetmusic://local/audio?path=…` (avec support HTTP `Range` / `206`) pour la lecture et le seek ; les pochettes passent par `jetmusic://local/cover?file=…`.
- **Stockage** : `%APPDATA%\JetMusic\library.json` (version 2) pour la bibliothèque, `state.json` pour les favoris, playlists, file d'attente, dernier morceau, position, tri et préférences, `covers\` pour les pochettes extraites et `lyrics.json` pour les paroles manuelles et le cache. Les deux fichiers JSON sont écrits de façon atomique, conservent une copie `.bak` et des copies horodatées dans `backups\` (une copie quotidienne est créée au démarrage) ; au chargement, un fichier absent ou corrompu est restauré depuis la sauvegarde valide la plus récente. `localStorage` (`jetmusic:state:v1`) reste écrit comme miroir de compatibilité et sert de source de migration unique pour les versions ≤ v3.1. `JETMUSIC_USER_DATA` permet d'isoler complètement un profil (données, cache et sessions).
- **Tri de la bibliothèque** : comparaison locale avec `Intl.Collator('fr', { sensitivity: 'base', numeric: true })` (insensible à la casse et aux accents, chiffres naturels), départage par artiste puis nom de fichier ; un critère inconnu ou absent (état v3.0) revient à **Titre (A→Z)**. La liste défile dans sa propre zone (`overflow-y`) sous un en-tête figé.
- **Fenêtre épingle** : `BrowserWindow` séparée, transparente, sans cadre, non redimensionnable, `alwaysOnTop: 'floating'`, `skipTaskbar`, de 192 × 192 px (carte de 164 px + marge de 14 px). Le rendu `?mode=pin` (`PinApp.tsx`) ne charge pas `PlayerProvider` : la fenêtre principale lui pousse un instantané `PinState` par IPC (`pin:state`) et reçoit ses commandes (`pin:command`). Le déplacement utilise un suivi du curseur système (`screen.getCursorScreenPoint`) plutôt qu'une zone `-webkit-app-region: drag`, qui sur Windows empêcherait le HUD au survol (`:hover`) de fonctionner ; le HUD est révélé en CSS par `.pin-root:hover` / `:focus-within`.
- **Raccourcis clavier** : écoute globale `keydown`/`keyup` dans `App.tsx` ; `←`/`→` effectuent un saut immédiat de 5 s puis répètent après 350 ms (toutes les 150 ms) tant que la touche est maintenue ; les raccourcis de la vue Lecture sont neutralisés si le focus est dans un champ, un curseur (`role="slider"`) ou qu'un dialogue/menu/listbox est ouvert.
- **Sécurité** : `contextIsolation` activé, `nodeIntegration` désactivé, pont `window.api` minimal, CSP appliquée au build, validation de l'expéditeur IPC pour les messages de l'épingle et de la fenêtre principale.
- **Distribution** : releases GitHub créées par Actions sur tag `v*` (installateur NSIS + `.blockmap` + `latest.yml`), la plus récente marquée « Latest ».

## Mise à jour depuis les versions précédentes

- **Depuis la v3.1** : aucune action manuelle. Au premier lancement de la v3.2, l'état `localStorage` (favoris, playlists, file, tri, thème, volume, dernier morceau) est migré vers `state.json`, et une sauvegarde de sécurité est créée. L'installateur ne supprime jamais `%APPDATA%\JetMusic` ; la bibliothèque et les pochettes sont conservées.
- **Depuis la v3.0** : aucune action manuelle. La bibliothèque est triée par défaut par titre (A→Z) et le tri choisi est mémorisé. La file d'attente, les paroles manuelles, les favoris, les playlists et les préférences sont conservés.
- **Depuis la v2.0** : aucune action manuelle. Au premier lancement, la file d'attente est vide et la lecture reprend sur le dernier morceau en pause, à la position mémorisée, en suivant l'ordre de la bibliothèque. Le reste (favoris, playlists, thème, volume, pochettes) est conservé.
- **Depuis la v0.1** : au premier lancement, la bibliothèque existante est réanalysée et passée en version 2. Les pochettes de dossier abusivement partagées entre plusieurs albums sont retirées, celles des dossiers à album unique sont conservées, et les fichiers de pochettes devenus inutiles sont supprimés.
- **En cas de problème** : les sauvegardes horodatées se trouvent dans `%APPDATA%\JetMusic\backups\` ; l'onglet **Dossiers** permet aussi d'exporter ou d'importer une sauvegarde complète. Les fichiers audio ne sont jamais supprimés lors d'un retrait de dossier ni d'une mise à jour.

## Limitations connues

- Windows est la cible principale ; les boutons de fenêtre sont personnalisés pour Windows.
- Une bibliothèque très volumineuse est analysée séquentiellement lors de l'ajout (les métadonnées ne sont pas encore lues en parallèle).
- Les paroles en ligne nécessitent une connexion Internet ; Musixmatch nécessite une clé d'API (non fournie) et reste donc optionnel, LRCLIB étant la source par défaut.
- Le cache des paroles en ligne n'est pas invalidé automatiquement : le bouton « Rechercher à nouveau les paroles » relance la recherche.
- Les playlists sont stockées localement avec les préférences de l'application (export/import global JSON depuis l'onglet Dossiers, pas encore d'import/export M3U) ; l'égaliseur et la lecture réseau ne sont pas inclus.
- L'installateur n'est pas signé par un certificat commercial (avertissement SmartScreen possible).

## Feuille de route

- **Android** : réutiliser l'interface React avec [Capacitor](https://capacitorjs.com/), en remplaçant l'accès aux fichiers locaux et le protocole `jetmusic://` par des plugins natifs (médiathèque, lecture en arrière-plan).
- Recherche globale, égaliseur, import/export de playlists (M3U), paroles en temps réel mot à mot.

## Auteur

Projet de **Ghostkingdoms**.
