# Magpie redesign: design and build plan

**Why:** a newcomer should land, understand it at once, and want to share it. Today the
scans are buried under labels and controls.

## Approaches considered
1. Daily card as the front door (**chosen**): instant, gives a reason to return.
2. Full deck first: suits people who already know tarot.
3. Repaint the current layout only: cheapest, but stays wordy.

## What it is
- **Home `/`**: one large face-down card. Tap: it flips, the page takes the card's color, and
  a name, a few words and one sentence appear. Fanned deck along the bottom edge.
- **Read `/reading`**: pick a spread from layout pictures; cards deal onto a clear table; one
  reading panel follows the selected card. Question, reversals and seed live in Options.
- **Cards `/cards`**: wall of art, one row of suit symbols, search.
- **Card `/cards/:slug`**: huge art, short meaning, symbol close-ups; long text opens on tap.
- **Learn `/learn`**: visual introduction; Atlas, Compare and Study sit inside it.
- **Look**: warm ivory, ink black, the deck's blue, yellow and red. One serif, one sans.

## Constraints
- `src/lib/deck/` is not touched. Same seed, spread and `rev` must deal the same cards.
- Old URLs keep working, including `/?q=…&category=…` (redirects to `/cards`).
- Body text meets WCAG AA; reduced motion and keyboard use are supported.
- Work stays on `magpie-redesign`. Pushing `main` deploys, so that waits for review.

## Build order
1. Assets: trimmed scans with real rounded corners, per-card colors, symbol crops, magpie, icons.
2. Tokens, fonts, header, home. 3. Read, Cards, card page. 4. Learn; restyle the rest.
5. Verify: typecheck, build, desktop and phone, old links, identical deals.
