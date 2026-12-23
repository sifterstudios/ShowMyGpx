---
name: Show My GPX
description: "Road paint: tarmac grey, paint white and road yellow around daylight photographs."
colors:
  line: "#ffc81e"
  line-light: "#ffd95e"
  tar: "#33363a"
  tar-light: "#4a4d53"
  ink: "#1f2124"
  ink-soft: "#575b61"
  chalk: "#eef0ef"
  white: "#ffffff"
  stop: "#b3261e"
  focus: "#0b62d6"
typography:
  display:
    fontFamily: "Overpass Variable, Overpass, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 1.4rem + 3.6vw, 4.25rem)"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Overpass Variable, Overpass, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1.5rem + 1.1vw, 2.375rem)"
    fontWeight: 900
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "Overpass Variable, Overpass, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Overpass Variable, Overpass, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Overpass Variable, Overpass, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 800
    lineHeight: 1.5
  credit:
    fontFamily: "Overpass Variable, Overpass, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
rounded:
  sm: "2px"
  DEFAULT: "4px"
spacing:
  gutter: "16px"
  gutter-wide: "32px"
  section: "64px"
  section-wide: "96px"
components:
  button-primary:
    backgroundColor: "{colors.line}"
    textColor: "{colors.ink}"
    rounded: "{rounded.DEFAULT}"
    padding: "2px 20px 0"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.line-light}"
  button-primary-large:
    backgroundColor: "{colors.line}"
    textColor: "{colors.ink}"
    rounded: "{rounded.DEFAULT}"
    padding: "2px 28px 0"
    height: "56px"
  button-tar:
    backgroundColor: "{colors.tar}"
    textColor: "{colors.white}"
    rounded: "{rounded.DEFAULT}"
    padding: "2px 20px 0"
    height: "48px"
  button-tar-hover:
    backgroundColor: "{colors.tar-light}"
  button-on-tar:
    backgroundColor: "{colors.tar-light}"
    textColor: "{colors.white}"
    rounded: "{rounded.DEFAULT}"
    height: "48px"
  button-on-tar-hover:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
  button-danger:
    textColor: "{colors.stop}"
    rounded: "{rounded.DEFAULT}"
    height: "48px"
  button-danger-hover:
    backgroundColor: "{colors.stop}"
    textColor: "{colors.white}"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.DEFAULT}"
    padding: "2px 12px 0"
    height: "48px"
  tar-panel:
    backgroundColor: "{colors.tar}"
    textColor: "{colors.white}"
    rounded: "{rounded.DEFAULT}"
    padding: "28px"
  km-dash-open:
    backgroundColor: "{colors.line}"
    rounded: "{rounded.sm}"
    height: "12px"
---

# Design System: Show My GPX

## Overview

**Creative North Star: "Road paint"**

The site looks like a road and the paint on it. Tarmac grey holds the controls. Paint white and road yellow mark them. Daylight photographs supply everything else. The type is Overpass, drawn from road signs.

One element carries the system: the dashed centre line. A dash is a kilometre, and a kilometre is a credit. The same line shows the route, the price and the progress.

The road comes first. The landing page opens on a photo with its headline painted on the tarmac. In the viewer, the picture and the map lead, and everything else sits in one bar.

The voice belongs to the look. One named person speaks as "I": plain, warm and exact. State the number, then stop. Terms and privacy are the exception. They say "we" and keep their reviewed wording.

**Key Characteristics:**
- Flat fields of tarmac, yellow, chalk and white, from edge to edge.
- One typeface, very heavy in headings.
- The dashed line as counter, price and progress.
- Real road photographs, credited where they appear.
- Small corners, thick rules and no shadows.

## Colors

Two road colours, tarmac and yellow, on white, with near-black text.

### Primary
- **Road Yellow** (`line`): the main action, open kilometres and pricing fields. Dark text on it has a contrast of 10.4:1.
- **Road Yellow, Light** (`line-light`): hover on yellow buttons.

### Secondary
- **Tarmac** (`tar`): the control bar, kilometre picker, upload panel, credit balance, footer and route line. Also the second-choice button.
- **Tarmac, Light** (`tar-light`): buttons and menus on tarmac, and hover on tarmac buttons.

### Neutral
- **Ink** (`ink`): text on light and yellow fields, and the 2px rules in lists.
- **Soft Ink** (`ink-soft`): supporting facts, photo credits below pictures, and input borders.
- **Chalk** (`chalk`): quiet bands, the empty picture area and hover in the navigation.
- **Paint White** (`white`): the page, painted words, text on tarmac and the position pin.

### Status
- **Stop Red** (`stop`): errors and deletion only.
- **Focus Blue** (`focus`): the keyboard focus ring only. On tarmac the ring is white.

### Named Rules
**The Yellow Has a Job Rule.** Yellow is for the main action, open kilometres and pricing fields. Small marks may borrow it: the logo, the current page's underline, link hover, text selection, the skip link, the loading line and a text button on tarmac.

**The Yellow Is a Fill Rule.** Never set yellow text on white; the contrast is 1.55:1. Yellow text works only on tarmac, at 7.8:1.

## Typography

**Display Font:** Overpass Variable (with Overpass, system-ui, sans-serif)
**Body Font:** Overpass Variable (with the same fallbacks)

**Character:** A road-sign face used for everything. Heavy headings speak like signs, and regular text stays easy to read. The font is served from the site itself.

### Hierarchy
- **Display** (900, 36 to 68px, line height 1): page titles and the large landing statements.
- **Title** (900, 28 to 38px, 1.1): section headings, notices and the message in an empty picture area.
- **Heading** (800, 22px, 1.25): steps, short questions and parts of the legal pages.
- **Body** (400, 17px, 1.5): running text, usually kept to 28 to 38em. Lead paragraphs are 20 to 24px.
- **Label** (800, 17px): form labels. Buttons use the same weight, at 17 or 20px.
- **Credit** (400, 14px): photo credits. This is the smallest size in our own text.

Headings balance their lines. Distances, prices and counts use tabular figures. Capitals are only for words painted on the road.

### Named Rules
**The One Face Rule.** Overpass does every job. Make contrast with weight and size, not a second family.

**The One Person Rule.** Write as "I", one named person. Terms and privacy keep "we".

## Layout

Bands and pictures run edge to edge, and their content sits in a centred column. The landing column is 72rem, ordinary pages 64rem, text pages 44 to 48rem and forms 28rem. Side gutters are 16px, then 32px from 640px. Large sections have 64px above and below, then 96px from 640px. Ordinary pages use 40px, then 56px.

Landing sections use uneven columns, 5 to 4 or 4 to 5, from 1024px. Below that they stack. Notices put text beside a road scene from 1024px.

The viewer fills the window from 1024px, with a minimum height of 36rem. The picture takes the free width. The map takes 27%, never under 20rem. The bar runs below both. The route name, opened count and credits share the site header's row. On phones the order is picture, bar, map, and the picture is 46% of the screen height, at least 20rem.

Touch targets are at least 44px high. The visible dash can be thin, but its button is not.

## Elevation & Depth

The system is flat. It has no shadows, except a soft dark edge around painted words that keeps them readable on wet or sunlit road. Depth comes from solid fields of colour and from perspective in the photographs. Painted words lie down on the road, tilted 56 degrees, and get smaller with distance.

### Named Rules
**The Paint Lies Flat Rule.** Nothing floats. Separate things with a field of colour, a 2px rule or space.

## Shapes

Corners are small, like cut signs (4px). Dashes are tighter (2px). Borders and list rules are 2px, so they read as lines and not hairlines. Lists are rows between rules, not cards.

Rectangles do nearly all the work. The exceptions have a job: the route line, the round place marker, and the slim position pin (6 by 44px).

The logo is three yellow dashes running away from you on a tarmac square. The site icon is the same drawing.

## Components

### Buttons
- **Shape:** small corners (4px), 48px high, or 56px for a page's main step. The text is extra bold. A 2px top padding centres Overpass, which sits high in its line.
- **Primary:** ink on yellow. It lightens on hover.
- **Tarmac:** white on tarmac, for a second choice or a retry. The "Buy" buttons use it on the landing page, where trying it free is the main action.
- **On tarmac:** white on light tarmac. It turns white with ink text on hover.
- **Danger:** red text with no fill. It fills red on hover.
- **White on tarmac:** used once, for "Next kilometre", so that "Try it free" is the yellow button in the first screen.
- **States:** disabled buttons are at 60% opacity. While working, the label says what is happening. Focus is a 3px ring with a 3px gap.

### Kilometre dashes
The signature element.
- **Open:** solid yellow.
- **Not open:** a 2px white outline at 60% opacity, with no fill.
- **Size:** 12px high in the viewer and 20px in the picker. In the viewer, width follows the distance. The last dash can be longer because leftover metres are free.
- **Above 60 km:** one continuous outlined bar, with yellow stretches where kilometres are open.
- **On the map:** the route is a tarmac line with a white edge. Open kilometres are wider, with a yellow middle. Your place is a yellow dot with a tarmac ring, here and in the landing demonstration.
- **On the landing demonstration:** nothing is bought there. Yellow means travelled, and the current dash is taller (24px).

**The One Dash Rule.** One dash = one kilometre = one credit. Solid yellow is open, and an outline is not. Above 60 km, use one continuous bar.

**The Shape and Colour Rule.** Never show open and unopened kilometres by colour alone.

### Painted words
White capitals at the heaviest weight, laid on the road in perspective at 94% opacity. They fill the lower 43% of the photo, and every letter must lie on tarmac: move the crop, not the words. The size follows the box and the longest line, so keep lines short. A new message is laid down in 0.45 seconds.

**The Our Photos Only Rule.** Painted words appear only on our own KartaView demo photos. Never put them on Street View or Mapillary pictures.

**The Say What Is There Rule.** Painted words only say what the photo shows: "Wet road", "Snow in July". As built, the landing headline and the road scenes on account, thank-you and not-found pages carry a greeting or message instead. Those never make a claim about the place.

### Photographs and credits
- **Our photos:** daylight road views from KartaView, filling their frame. The credit and licence sit directly below. They also say that the photos were cropped and had words added. The social image carries its credit in the corner.
- **Street View:** only in the viewer, untouched, with nothing of ours on top. Never use it in marketing or social images.
- **Mapillary:** shown whole on tarmac, with logo, contributor and licence in a tarmac strip.
- **Map:** the OpenStreetMap credit stays in the corner of the map.

**The Credits Stay Visible Rule.** KartaView, Google, Mapillary and OpenStreetMap credits are never hidden, covered or cropped away.

### Tarmac bar and panels
The viewer bar holds step, play, dashes, distance and step length, in one row on wide screens and two on phones. Play is yellow and the arrows are light tarmac. Panels for the picker, upload and balance use the same surface with small corners. The upload panel lightens while a file is held over it. Dashes never decorate a panel, because a dash is a kilometre.

### Lists and prices
Rows sit between 2px ink rules. The main fact is on the left in heavy type, with soft ink below it. The price or action is on the right. Pricing puts its statement on a yellow field and the packs on a plain field below.

### Inputs / Fields
- **Style:** white, 2px soft ink border, small corners (4px), 48px high. The label is above.
- **Hover and focus:** the border turns ink on hover. Focus uses the shared blue ring.
- **Errors:** a white box with a 2px red border, a warning icon and bold red text. It says what happened and, where possible, what to do.

### Navigation
A white 64px header with the logo on the left and one or two bold links on the right. Hover adds a chalk field. The current page has a 4px yellow underline. The links stay visible on phones. The footer is tarmac.

### Loading
Yellow dashes move along a small strip of tarmac beside a plain label. With reduced motion, animations stop.

## Do's and Don'ts

### Do:
- **Do** use one dash for one kilometre and one credit, wherever dashes show a route or a price.
- **Do** show the price before every spend, on or beside the action.
- **Do** keep every image and map credit visible and readable.
- **Do** write as one person, "I", outside terms and privacy.
- **Do** keep touch targets at least 44px high.
- **Do** use the white focus ring on tarmac and the blue one elsewhere.

### Don't:
- **Don't** paint words on Street View or Mapillary pictures.
- **Don't** paint a claim that the photo doesn't show.
- **Don't** use yellow as decoration or as text on a light field.
- **Don't** draw single dashes for a route over 60 km.
- **Don't** add shadows or a second typeface.
- **Don't** use Street View in marketing pages or social images.
