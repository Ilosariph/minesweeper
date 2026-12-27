# Minesweeper

Ad-free minesweeper with seeded boards and an optional **no-guess mode** (off by default; toggle it in the settings menu): every board can be cleared from the marked start cell by logic alone.

Static site (HTML/CSS/vanilla JS, no build step); board generation and the no-guess solver run client-side.

An animated how-to-play guide (the `?` button or `?` key) walks through the rules on little animated boards.

English and German (Swiss spelling): follows the browser language, with an EN/DE toggle in the top bar.

## Run

```sh
docker compose up -d --build   # nginx on port 5000 (expects the external `proxy` network)
npm start                      # → http://localhost:8000 (python3 static server)
```

## Test

```sh
npm test                       # generator + solver tests (node --test, no deps)
```

## Layout

| Path | Purpose |
| --- | --- |
| `public/js/minesweeper.js` | Seeded PRNG, board generator, no-guess solver |
| `public/js/main.js` | Game state, rendering, input, timer |
| `public/js/tutorial.js`, `public/js/howto.js` | Animated how-to-play guide (shared modal + this game's scripted pages) |
| `public/js/i18n.js`, `public/js/de.js` | English/German UI: shared translation helper + this game's German strings |
| `public/styles.css` | All styles |
| `Dockerfile`, `nginx.conf`, `docker-compose.yml` | Container serving the static site via nginx |
