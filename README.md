# Candy Crown

A holiday incremental game for the browser. The whole village is covered in
candy: sweep up as much as you can in one-minute rounds, spend it on better
tools and powers between rounds, and work your way from Candy Peasant to
**Candy King, Candy Queen or Candy Monarch**.

The whole game is one file, `index.html`: no images, sound files, fonts or
libraries are loaded from anywhere. That is so it runs on school Chromebooks
inside a Google Sites page, where outside game hosts are blocked.

## Put it on a Google Site

1. Open `index.html` in Notepad (not a browser), press Ctrl+A, then Ctrl+C.
2. In Google Sites: **Insert -> Embed -> Embed code**, paste, **Next**, **Insert**.
3. Drag the embed box to full width and make it tall (about 650 px or more).

Students click once inside the game before the keyboard works; that is normal
for anything embedded in a page.

## How it plays

- **Move:** W A S D or the arrow keys. The map (3600 x 2600) is much bigger than
  the screen; the view follows you. The minimap shows where the candy is,
  with golden candy canes as big gold dots.
- **Grab:** click candy. The tool upgrades change how:
  Bare Hands (one candy a click) -> Fuzzy Mittens (a handful a click) ->
  Hand Vacuum (hold the button to vacuum around the cursor) -> Backpack Vac
  (vacuums around you as you walk) -> Candy Cyclone.
- **Candy:** wrapped candy 1, peppermint 2, gumdrop 3, candy cane 5,
  chocolate coin 10, golden candy cane 50. Grabbing fast builds a Sugar Rush
  combo worth up to x1.5.
- **Upgrades:** Long Reach, Peppermint Boots, Sweet Tooth, Candy Snowfall,
  Snow Globe Clock (+10 s a round), Lucky Stocking.
- **Titles** by total candy collected: Candy Peasant, Sweet Squire, Gumdrop
  Knight, Peppermint Noble, Caramel Count, Heir to the Candy Throne. The
  Candy Crown costs 250,000 candy; after it, rounds count toward a royal best.
- **Pause:** Esc, P or the Pause button. Clicking outside the game pauses it.
  **M** mutes. Sound is synthesised in the browser.

## Saving

Progress is kept in the browser (localStorage) when the page allows it. In
case it doesn't (some embeds forget between visits), every shop screen has a
**save code** to copy, and the title and shop screens can load one.

## Balance

`npm install`, then `npm run balance` plays the game with a bot at 8x speed in
a sandboxed, cross-origin iframe (like a Sites embed), buying upgrades between
rounds until it is crowned. It uses the installed Chrome. The bot aims and
sweeps better than most players: on the current numbers it is crowned after
13 rounds (about 23 minutes with time in the shop), so expect about 25 to 35
minutes for a student.
