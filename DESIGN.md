---
name: Kinora
description: A searchable family index beside a branching portrait diagram.
colors:
  accent: "#12675e"
  accent-hover: "#0b514a"
  ink: "#122f35"
  muted: "#50686c"
  canvas: "#f3f6f6"
  surface: "#fdfefe"
  line: "#d3dfdf"
  link: "#7b999b"
  hover: "#e1eeec"
  danger: "#b32840"
  directory-active: "#2a4b50"
  search: "#203f45"
  inverse: "#fafcff"
typography:
  name:
    fontFamily: "Manrope Variable, sans-serif"
    fontSize: "19px"
    fontWeight: 720
    lineHeight: "25px"
    letterSpacing: "-0.55px"
  navigation:
    fontFamily: "Manrope Variable, sans-serif"
    fontSize: "15px"
    fontWeight: 550
  body:
    fontFamily: "Manrope Variable, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  date:
    fontFamily: "Manrope Variable, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: "18px"
rounded:
  thumbnail: "5px"
  portrait: "7px"
  control: "8px"
  menu: "12px"
spacing:
  compact: "3px"
  icon: "8px"
  caption: "12px"
  directory: "20px"
components:
  add-person:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.inverse}"
    height: "44px"
    rounded: "{rounded.portrait}"
    padding: "12px 17px"
  add-person-hover:
    backgroundColor: "{colors.accent-hover}"
  tree-options:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    height: "44px"
    rounded: "{rounded.portrait}"
    padding: "12px 17px"
  directory-item:
    typography: "{typography.navigation}"
    rounded: "{rounded.control}"
    padding: "12px"
  directory-item-current:
    backgroundColor: "{colors.directory-active}"
  relative-search:
    backgroundColor: "{colors.search}"
    rounded: "{rounded.portrait}"
  person:
    width: "208px"
    height: "176px"
    padding: "7px 0 0"
    typography: "{typography.name}"
---

# Design System: Kinora

## Overview

**Creative North Star: "The Family Index"**

The deep teal directory keeps names close at hand. On the silver canvas, the same faces appear in generations. Following a branch takes the eye from one portrait to the next.

A serif family title identifies the collection. Plain captions keep the names and dates legible in repeated rows.

**Key Characteristics:**

- A dark directory with small square portraits
- A continuous canvas with branching lines
- Centered names with quieter dates beneath

## Colors

Cool greens distinguish actions, family connections and the surfaces behind them.

### Primary

Use teal for Add person and the deeper shade on hover. In dark mode the focus accent becomes mint (#92dccc) while the filled action retains its dark teal background.

### Secondary

Use the muted green link color for ordinary connections. Reserve the danger color for destructive actions and errors.

### Neutral

Ink doubles as the directory background in light mode. The directory stays dark when the workspace switches to a dark canvas (#0e2126) with lighter controls (#1c3439) and pale text (#eff8f8).

**The Portrait Rule.** Mark a traced branch with an accent outline around each participating portrait. Keep the caption on the canvas.

## Typography

Manrope Variable with a sans-serif fallback carries the interface. Names have the strongest weight in the diagram. Dates share the body size with a lighter weight.

### Hierarchy

- **Family title** uses a fluid serif heading from 30 to 40px with tight tracking. At phone widths it occupies its own row at 27px.
- **Names** sit above dates with a 4px gap. The narrow overview uses one shortened name at 33px before graph scaling.
- **Navigation** runs one pixel larger than the roster. Primary actions use weight 750.

## Layout

The directory takes 20vw within a 236–278px range. The 108px header shares the canvas background and leaves 3vw at each side. History controls sit at lower left and zoom controls at lower right.

At 1000px and below, People opens a drawer up to 325px or 92vw wide. The header grows to 110px, then 136px at 690px and below. At 390px and below, side padding contracts to 9px.

## Elevation & Depth

Portraits and zoom tools sit flat. A fine border separates controls from the canvas.

### Shadow Vocabulary

- Floating menus use `0 2px 3px #223e6808, 0 5px 16px #223e680a`.
- The editor casts a leftward shadow of `-8px 0 40px #18264118`.

## Shapes

Crop portraits square with gently rounded corners. A thin outline sits 3px outside each tree portrait. Directory thumbnails have tighter corners. Circular junctions mark the points where branches meet.

## Components

**Header actions** pair a filled Add person button with an outlined Tree options button. Options receives a pale hover fill. Both have 18px icons and retain a 44px height on phones.

**Directory navigation** aligns icons and text with a 14px gap. Hover and current rows share the same lighter teal fill. A pale outline distinguishes keyboard focus.

**Relative search** places the magnifier inside the dark field. Focus draws a 2px mint outline around the entire field.

**Person** centers a 106px portrait or initials above the caption with a 12px gap. Hover emphasizes the name and portrait. Traced portraits use a 3px outline. The phone overview hides dates and badges while the accessible name retains date information.

**Feedback** uses a 2px focus outline with a 2px offset on ordinary buttons. Disabled controls fade to 42% opacity. With motion enabled, presses scale to 98% and the editor slides in from 24px away.

## Do's and Don'ts

### Do:

- **Do** match each 31px directory thumbnail to the same person's tree portrait.
- **Do** keep the 44px header actions available when the directory collapses.

### Don't:

- **Don't** put menu shadows behind individual people.
- **Don't** remove date information from the accessible name in the compact overview.
