# ViewGPX

Visualiseur de traces GPX (PWA) : fonds Plan IGN, photos aériennes IGN et OpenStreetMap ; référentiels RD et PR ; recherche (lieu, adresse, coordonnées, `D20 33+669`) ; géolocalisation ; import de plusieurs GPX par glisser-déposer ou bouton, lus uniquement dans le navigateur.

## Publier sur GitHub Pages
1. Envoyer tout le contenu de ce dossier (fichier `.nojekyll` compris) à la racine d'un dépôt public.
2. Settings → Pages → « Deploy from a branch », branche `main`, dossier `/ (root)`.
3. Ouvrir `https://PSEUDO.github.io/NOM-DU-DEPOT/` (HTTPS requis pour la géolocalisation et l'installation).

## Structure
```
index.html   manifest.json   sw.js   .nojekyll
donnees/     lineaire.json (référentiel RD)   pr.json (points PR)
icons/
```
Pour mettre à jour les données, remplacer les deux fichiers de `donnees/` (même format que VHMaps) et incrémenter `VERSION` dans `sw.js`.

## Hors ligne
Le service worker garde l'application, les données RD/PR et les tuiles déjà consultées (1 500 maximum). Pas de téléchargement massif de cartes (interdit par OpenStreetMap).
