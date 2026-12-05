# La Segona Hora · Arxiu web

Web estàtica (prerenderitzada) amb l'arxiu complet de **La Segona Hora**, el programa de Quim Morales a RAC1. Inclou 451 programes complets en MP3 (2011–2019), navegació per any i mes, fitxa de cada episodi, reproductor persistent, cerques i descàrregues.

Stack: **TanStack Start + React 19 + Vite + Tailwind CSS 4**, desplegat com a **Cloudflare Worker** amb assets estàtics. L'àudio viu a **Cloudflare R2**.

## Desenvolupament

```bash
npm install
cp .env.example .env   # ajusta domini i URL d'àudio
npm run dev            # http://localhost:3000
```

Ordres útils:

| Ordre | Què fa |
| --- | --- |
| `npm run data` | Reconstrueix `src/data/episodes.json` a partir de `data/audio-analysis.jsonl` i dels MP3 originals. |
| `npm run seo` | Genera `sitemap.xml`, `robots.txt` i `feed.xml` a `public/`. |
| `npm run build` | Dades + SEO + build + prerender de les 497 pàgines + typecheck. |
| `npm run preview` | Serveix el build localment. |
| `npm run deploy` | Build i `wrangler deploy`. |
| `npm run upload:r2` | Puja els MP3 originals al bucket R2. |

## Estructura

```
src/
  routes/
    __root.tsx              shell HTML, capçaleres globals, reproductor
    index.tsx               / (mes més recent)
    arxiu/$year/index.tsx   /arxiu/2019 (any complet)
    arxiu/$year/$month.tsx  /arxiu/2019/08 (mes)
    episodi/$date.tsx       /episodi/2019-08-29
    descarregar/$date.ts    proxy de descàrrega MP3 (Content-Disposition)
  components/               capçaleres, llistat, reproductor, footer, toast
  lib/                      dades, dates en català, format, SEO, descàrregues
  data/episodes.json        catàleg generat (no editar a mà)
scripts/
  build-data.mjs            genera el catàleg des de l'anàlisi d'àudio
  generate-seo.mjs          sitemap, robots i feed RSS
  upload-r2.mjs             pujada massiva a Cloudflare R2
```

Cada pàgina es prerenderitza a HTML complet (inclosos els 451 episodis) per maximitzar indexació i velocitat. El catàleg i les rutes es generen a partir del JSON, així que afegir àudio nou només requereix tornar a executar `npm run build`.

## Cloudflare R2

1. Crea un bucket, per exemple `la-segona-hora-audio`.
2. Connecta el domini personalitzat `audio.lasegonahora.cat` per servir l'àudio en producció. Cloudflare limita `r2.dev` i no el recomana per a producció.
3. Crea un **API token de R2** amb permisos d'escriptura sobre el bucket i omple `.env`:

```dotenv
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET_NAME=la-segona-hora-audio
VITE_AUDIO_BASE_URL=https://audio.lasegonahora.cat
```

4. Comprova què es pujarà i després puja:

```bash
npm run upload:r2 -- --dry-run
npm run upload:r2
```

Les claus de R2 repliquen l'estructura local: `2019/08-19/la-segona-hora-29-08-2019.mp3`. El script és idempotent (compara mida amb `HeadObject`) i accepta `--force` i `--concurrency=8`.

## Desplegament

```bash
npm run deploy
```

`wrangler.jsonc` defineix el Worker i les rutes proxied de `lasegonahora.cat` i `www.lasegonahora.cat`. El build prerenderitza a `dist/client`; el Worker només serveix les pàgines estàtiques i la ruta de descàrrega. L'URL del lloc i la de l'àudio es fixen en temps de build mitjançant `VITE_SITE_URL` i `VITE_AUDIO_BASE_URL`.

Abans de publicar, revisa:

- `VITE_SITE_URL` / `VITE_AUDIO_BASE_URL` al `.env` (es fixen en temps de build).
- Les rutes `lasegonahora.cat/*` i `www.lasegonahora.cat/*` necessiten registres DNS proxied a Cloudflare.
- El domini `audio.lasegonahora.cat` ha d'estar connectat al bucket R2 `la-segona-hora-audio`.
- Que `npm run data` s'hagi executat amb la carpeta `LOCAL_AUDIO_DIR` correcta si l'arxiu canvia.

## Notes

- Els lots de descàrrega generen una **llista M3U** (no un ZIP): comprimir 9 GB al servidor no és viable i l'M3U funciona a VLC, iTunes, etc.
- La descàrrega individual passa pel Worker per forçar `Content-Disposition: attachment` i no exposeu l'origen a la indexació (`noindex`).
- El reproductor és únic i persistent entre navegacions, amb Media Session API per a controls del sistema.
- Els textos i xifres de la interfície provenen de l'arxiu real (451 episodis, 419,7 hores, 9,05 GB), no de les maquetes.
