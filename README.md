# Show My GPX

Upload a GPX file and travel the route in Street View. One credit opens one kilometre.

- **Site:** React and Vite, hosted as static files
- **Backend:** Supabase (login, Postgres, functions) and Stripe Checkout
- **Imagery:** Google Street View through the Maps JavaScript API, then public photos from Mapillary, beside an OpenStreetMap map

Going live: [docs/launch.md](docs/launch.md). What it should feel like: [docs/stories.md](docs/stories.md). Who it is for and how it speaks: [PRODUCT.md](PRODUCT.md). How it looks: [DESIGN.md](DESIGN.md).

## Develop

Needs Node 22.12 or newer, Docker and Chrome.

```sh
npm ci
npm run backend            # local Supabase; prints its address and keys
cp .env.example .env.local # fill in the printed values and a Google key
npm run dev -- --host 127.0.0.1 --port 4173
```

Emails sent locally arrive at http://127.0.0.1:57324.

| Check | Command |
| --- | --- |
| Types, lint, unit tests | `npm run typecheck`, `npm run lint`, `npm test` |
| Credits, payments and access, on the local backend | `npm run test:integration` |
| Whole journeys in a browser, with Google and Mapillary mocked | `npm run test:e2e` |

## Rules that must hold

- **Only the database changes credits.** People can read their balance and call `open_stretch`; nothing else. The rules are in `supabase/migrations/20261223120000_credits.sql`.
- **A payment counts once.** Stripe repeats events, so `fulfil_order` ignores a session it has seen. The webhook answers with an error when anything fails, and Stripe tries again.
- **One panorama per visit.** Google bills for each `StreetViewPanorama` created. `StopImage.tsx` creates it on the first opened Google stop and reuses it.
- **No imagery leaves Google.** Their terms forbid storing, downloading or exporting Street View, and in the EEA the *Static* API can't be shown with any map.
- **No credit without an image.** The page checks for a Google panorama or decodes a Mapillary photo before offering to open a kilometre. A credit is spent only on a click, or while stepping or playing after the person has agreed to that.
- **No Street View in pictures of the site.** Google forbids screenshots of it "for any purpose". The front page and link preview use KartaView photos instead: see [docs/credits.md](docs/credits.md).
- **Mapillary photos are linked, never stored,** and always show the logo, photographer and licence.
- **Opening is enforced on the page.** Someone technical could look up images for their own route without paying. They already have the file, and it costs us about a cent.
