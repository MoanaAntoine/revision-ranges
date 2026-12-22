# Révision de ranges

- `index.html`, `app.js`, `logic.js`, `vision.js` (lecture d'image), `banner.js` (position et profondeur dans le bandeau) : le code commun (version Claude et version installable).
- `pwa/` : icônes, polices, manifeste et service worker de la version installable.
- `node build.js` : construit `docs/`, le site à héberger tel quel (HTTPS obligatoire).
- `node test.js` : tests de la logique. `tests/` : parcours dans un navigateur (Playwright, dossier servi sur les ports 8123 et 8124, `OUT` = dossier des captures).

## Mise en ligne

GitHub Pages : Settings > Pages > Deploy from a branch > `main` et `/docs`. Après chaque modification, relancer `node build.js` et envoyer `docs/` avec le reste.

Les ranges et la progression restent sur l'appareil de chacun : rien de personnel n'est stocké dans ce dépôt.
