# Café Câlin

Page statique et minimaliste pour composer un café avec trois roulettes, voir l'illustration correspondre aux choix, écrire un mot avec amour et l'envoyer sous forme de carte illustrée.

## Ouvrir la page

- **En ligne (GitHub Pages)** : https://bhacaz.github.io/cafe-calin/
- **Application installable (PWA)** : sur Android/Chrome, menu du navigateur → « Installer l’application » (ou l’icône d’installation dans la barre d’adresse). Sur iPhone, Safari → Partager → « Sur l’écran d’accueil ». Les fichiers ne sont pas mis en cache par un service worker : chaque ouverture récupère la dernière version en ligne.
- **Le plus simple en local** : ouvrir `index.html` dans un navigateur (double-clic). Les polices et les illustrations sont embarquées pour que tout fonctionne aussi hors ligne, sans serveur (le service worker n’est actif qu’en HTTP/HTTPS).
- **Ou avec un petit serveur local** :

  ```bash
  cd cafe-calin
  python3 -m http.server 8000
  # puis http://localhost:8000
  ```

- **En ligne** : déposer le dossier tel quel sur n'importe quel hébergement statique (Netlify, GitHub Pages, Vercel, etc.). Le partage natif vers les applications du téléphone (WhatsApp, Messages, Instagram…) nécessite HTTPS.

## Utilisation

1. Faire tourner les roulettes : glisser, molette, flèches, clavier (↑ / ↓) ou clic sur l'option voisine. Le bouton « Au hasard » tire une combinaison.
2. L'illustration, le nom de la recette et le thème de la page se mettent à jour en direct (16 combinaisons : chaud/glacé × cœur/feuille × canne de bonbons à la menthe de Noël/vanille/Baileys/liqueur à la crème et sirop d'érable). L'univers suit la roulette **Saveurs** : **Canne de bonbons à la menthe de Noël → Noël menthe & canne de bonbons** (thème vert sapin et rose peppermint, sapins enneigés, guirlande et candy canes), **Vanille → Maison vanille** (thème crème et caramel, orchidées et macarons), **Baileys → Bar à Baileys** (thème café et chocolat, bouteille de Baileys, grains de café et truffes), **Liqueur à la crème et sirop d'érable → Cabane à sucre** (thème rouge carotte et érable, cabane à sucre, érables, cruche de sirop et tire d'érable).
3. Écrire un mot avec amour (140 caractères max) : le bouton « Demander avec amour » se débloque. Le message est effacé automatiquement après un partage (ou un téléchargement) réussi ; le bouton « Effacer » dans le champ permet aussi de le vider à la main.
4. Appuyer sur « Demander avec amour » :
   - sur téléphone avec partage de fichiers pris en charge, la feuille de partage native s'ouvre avec la carte en JPEG (1080 × 1350) ;
   - sinon, une fenêtre minimaliste propose de télécharger l'image (ou de l'envoyer avec amour si le partage natif est disponible).
   - Une fois l'envoi ou le téléchargement effectué, le message est effacé automatiquement pour la commande suivante.

La combinaison et le mot sont mémorisés dans le navigateur (`localStorage`).

## Structure

```
cafe-calin/
├── index.html                  Page (structure minimale)
├── manifest.webmanifest        Manifeste PWA (nom, icônes, couleurs, standalone)
├── sw.js                       Service worker de nettoyage (retire les anciens caches)
├── assets/
│   ├── css/styles.css          Styles + polices intégrées
│   ├── js/app.js               Roulettes, aperçu, carte Canvas, partage, SW
│   ├── favicon.svg
│   ├── coffee-data.js          Illustrations embarquées (généré, pour file://)
│   ├── icons/                  Icônes PWA (192, 512, maskable, Apple)
│   ├── fonts/                  Polices source (Fraunces, DM Sans)
│   └── images/coffee/          16 illustrations SVG « cozy game »
└── tools/
    └── build-scenes.mjs        Générateur des 16 illustrations SVG
```

## Personnaliser

- **Textes visibles** : `index.html` (titre, placeholder, Bouton « Demander avec amour », modale).
- **Noms des recettes** : objet `RECIPE_NAMES` dans `assets/js/app.js`.
- **Couleurs et espacements** : variables `:root` (thème Canne de bonbons à la menthe de Noël), `html[data-theme="vanilla"]` (thème Vanille), `html[data-theme="baileys"]` (thème Baileys) et `html[data-theme="erable"]` (thème Érable) en haut de `assets/css/styles.css`.
- **Illustrations** : modifier `tools/build-scenes.mjs` puis relancer :

  ```bash
  node tools/build-scenes.mjs
  ```

  La commande régénère les 16 SVG dans `assets/images/coffee/` ainsi que `assets/coffee-data.js` (nécessaire pour la carte de partage quand la page est ouverte en `file://`).

- **Carte partagée** : constante `CARD` et fonction `drawShareCard` dans `assets/js/app.js` (format 1080 × 1350, JPEG).
- **Mise à jour** : l'application ne met plus ses fichiers en cache via le service worker. En cas de changement d'assets, incrémenter `ASSET_VERSION` dans `assets/js/app.js` et les paramètres `?v=` dans `index.html` pour forcer le rafraîchissement du cache navigateur.
