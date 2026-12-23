---
version: 1
slug: "src-pages-routepage-tsx"
primary_target: "src/pages/RoutePage.tsx"
related_targets: []
---

# Route viewer

Mode: Operate. Job: look at chosen places on one's own route, knowing the price before each spend.

## Direction contract

THESIS: The picture and the route lead. Everything else is one bar.
OWN-WORLD: The tarmac bar and its dashes, white and yellow; no paint on imagery.
STORY: Where am I, what is here, what does it cost, onwards.
FIRST VIEWPORT: Picture about three quarters wide and the map beside it, edge to edge. Below, the bar: step, play, dashes with a position pin, distance, step length. On phones: picture, bar, map, under two rows: the site header, then the route's name with its count and credits. The second row is a deliberate exception, because name and credits don't fit beside the navigation.
FORM: Inherits the landing page's world. seed:7e31355efdd4c45c
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Constraints

- Nothing is drawn over Street View. Google's, Mapillary's and OpenStreetMap's credits stay uncovered.
- Credit, consent, lookup and panorama behaviour are unchanged.
- Open and unopened kilometres differ in shape as well as colour. Routes over 60 km use one continuous bar.
