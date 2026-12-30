# Projet puissance-4

Un jeu de Puissance 4 en JavaScript, jouable dans le navigateur.

Les regles communes a tous les projets sont dans `/etc/agents/REGLES.md` ; chaque agent
les lit deja. Ce fichier ne contient que ce qui est propre a ce projet.

## Organisation

- Code : `index.html`, `style.css`, `js/` (`game.js` regles, `ai.js` adversaire,
  `worker.js` calcul hors de la page, `ui.js` affichage).
- Donnees : aucune.
- Tests des regles et de l'adversaire (pas de node sur le serveur) :
  `docker run --rm --userns=host -u $(id -u):$(id -g) -v "$PWD":/app:ro -w /app node:22-alpine npm test`
- Essai dans les navigateurs (Chromium, WebKit, Firefox) :
  `docker run --rm --ipc=host -v "$PWD":/app:ro mcr.microsoft.com/playwright/python:v1.49.0-noble sh -c 'pip install -q playwright==1.49.0 && python3 /app/tests/e2e.py'`

## Regles propres a ce projet

- Site GitHub Pages servi depuis la racine de `main` : pas de compilation, liens relatifs.
- Le depot est public : rien de prive dedans.
