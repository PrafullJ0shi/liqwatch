# liqwatch: design

## What it is

A static web page. It reads public Jupiter Perps data, turns a position into a liquidation price, a distance and a touch probability, and alerts when the distance gets small. No backend, no keys, no wallet connection.

## Colour and type

- Paper `#F6F4EF`, ink `#1A1B1E`, muted `#5C6068`, line `#D9D6CD`.
- One accent: `#1F4E79`, with `#8FB3D9` on the dark banner only.
- Display: Gabarito. Body: Atkinson Hyperlegible. IBM Plex Mono only for addresses and endpoints.
- No gradients, no glows, no emoji. Risk is shown with words and weight, not traffic-light colours.

## Honesty

- Venue liquidation prices are shown as the venue reports them; hand-entered ones use a simple formula and say so.
- The touch probability is a model, labelled as one.
- The wallet import is read-only and uses only a public address.
