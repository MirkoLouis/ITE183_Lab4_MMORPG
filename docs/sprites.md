# Sprites

Every image in the game is a spritegen sheet: a `.toml` spec you edit and the `.png` it renders to.

## Class sprites
Each class (warrior, mage, paladin, healer) is an 18x36 pixel sprite drawn at 3x. A sheet holds three frames in one row: `idle`, `walk-1`, `walk-2`. The walk frames play while a character is moving.

Six palette colours are reserved for choices made at hero creation. `public/js/sprites.js` swaps each base colour for the chosen one and each shade for a 65% darker version of it, then caches the result.

| Base | Shade | Replaced by |
|---|---|---|
| `#ff00ff` | `#b000b0` | Colour |
| `#00ffff` | `#00b0b0` | Skin tone |
| `#ffff00` | `#b0b000` | Hair colour |

To change a sprite, edit its spec and render the sheet again:

```bash
spritegen edit public/sprites/mage.toml        # pixel editor, Ctrl+S saves back to the spec
spritegen check public/sprites/mage.toml
spritegen sheet public/sprites/mage.toml -o public/sprites/mage-sheet.png
```

Keep the size at 18x36 and the feet on the bottom row, or the crown and HP bar positions will be off.

## Other sprites
Monsters, NPCs, companions, projectiles and item icons are spritegen sheets too, listed in `SHEETS` in `public/js/sprites.js` and drawn at 3x with `Sprites.getSprite(key, frame, flash)`. Monsters show the attack frame for 250 ms after they hit and walk while moving or chasing. A monster can also set a `tint` in `server/gameData.js` to recolour its sheet. Basic magic attacks fly as a fireball (Mage), a holy bolt (Healer) or an arcane bolt (anyone else). A boss's thrown skill uses the `sprite` set on it in `server/gameData.js` (thorn, stinger, sandstorm bolt), or the spear if none is set.

Rooms are sprites as well (`public/sprites/world/`). Each theme (market, town, forest, deep, desert, desert-danger, arena) has a 64x48 sky tile scaled up to the horizon, a 96x32 far layer (mountains or a tree line) drawn at 4x with 0.25 parallax, and a 16x16 ground tile drawn at 2x. Props are drawn at 3x with their feet on the ground line: town hall, fountain, torches, lantern strings, market stalls, dead trees, cacti, skulls, the throne, portals and exit signposts. The blighted theme reuses the deep forest tiles with a purple tint. Fog, torch light and the desert sun stay as canvas gradients on top. Portals are coloured by destination (`PORTAL_LOOKS` in `public/js/renderer.js`), and a room without an entry gets the purple one. Sign text is drawn by the canvas onto the blank boards in the sprites.

Item icons live at `public/sprites/items/<item id>.toml` and `-sheet.png`, so a new item in `server/gameData.js` needs an icon with the same id. A test checks that every item and sheet has its PNG and `.toml`.
