# SONGLINES · Constellations

Every catalog is a map of a life. SONGLINES charts the recurring threads and the connections between songs across an artist's discography, rendered as an interactive, force-directed constellation.

Each star is a song. Each line is a narrative connection (a sequel, an answer, a callback). Songs cluster around the threads that run through an artist's career: personas, heartbreaks, addictions, feuds, faith, family.

Currently mapped: Eminem, Taylor Swift, Kendrick Lamar, Kanye West, Beyoncé, Drake, David Bowie, The Weeknd, Adele, Lana Del Rey, and Frank Ocean.

## Interactions

- **Scroll** to zoom, **drag the space** to pan.
- **Drag a star** to nudge it around the physics simulation.
- **Click a song** to open its story and its connections.
- **Click a thread** in the legend to isolate it.
- **Switch artists** from the top bar.

## Tech

Vite + TypeScript, zero runtime dependencies. The visualization is hand-rolled SVG with a lightweight force simulation (repulsion, link springs, cluster gravity) running on `requestAnimationFrame`.

## Develop

```bash
npm install
npm run dev        # start the dev server
npm run build      # typecheck + production build to dist/
npm run preview    # preview the production build
```

## Deploy

The repo is Vercel-ready and auto-detected as a Vite project. Import it in Vercel, or:

```bash
npm i -g vercel
vercel            # preview deploy
vercel --prod     # production deploy
```

## Project structure

```
index.html          # markup shell + font links
src/
  main.ts           # app: rendering, physics loop, zoom/pan, panel, tooltip
  data.ts           # the artist / song / thread / link dataset
  types.ts          # shared TypeScript interfaces
  style.css         # all styles
public/
  favicon.svg
```

## Adding an artist

Add an entry to `ARTISTS` in `src/data.ts` following the existing shape: a `threads` map (key → `{ n, c, g }`), a `songs` array (`{ id, t, y, a, th, d }`, where `th[0]` is the primary thread), and a `links` array (`{ s, t, th, note }`). The UI picks it up automatically.
