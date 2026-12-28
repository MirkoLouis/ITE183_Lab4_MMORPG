# Gameplay

Everything a player sees after signing in, in the order they meet it.

## Storybook
First-time players read an 8-page storybook before hero creation: the Celestial Accord, the Order of Dawn, the Voidstone, the Night of Ash, the Goblin King, the Silent Sky, Etheryn Town and "You Are What Remains". There is no skip on the first read. Finishing the last page calls `POST /api/story-seen`, so the account goes straight to hero creation (or the game) next time. The **Story** button in the game reopens the book, and Esc or the last page returns to the game.

The page text lives in `public/js/story.js`. Each page has a 64x40 pixel illustration in `public/sprites/story/` (a spritegen `.toml` and its `.png`), shown at full width with `image-rendering: pixelated`. Arrow keys turn pages, and focus moves to the page title so screen readers read the new page.

## Hero creation
New heroes are made in four steps, with a live 3x preview that shows the class sprite, colours and companion.

1. **Look:** name (3 to 18 characters), and sliders for hero colour, skin tone and hair colour.
2. **Class:** choose a warrior, mage, paladin or healer.
3. **Origin and trait:**

| Origin | Perk |
|---|---|
| Market Orphan | +30 starting gold and 2 extra Health Potions |
| Exiled Knight | +2 DEF and a Dented Helm (+1 DEF, +1 RES) |
| Forest Hermit | +3 MP regen and 2 extra Mana Potions |
| Dawn Acolyte | +20% healing and a Prayer Charm (+2 RES) |

| Trait | Perk |
|---|---|
| Brave | +10% critical hit chance |
| Stalwart | +3 DEF |
| Swift | +15% walk speed |
| Wise | +20 max MP |

4. **Oath and companion:** one of four oath lines (shown when someone inspects you), and a fox, owl or wisp that follows the hero. Companions are cosmetic.

The options live in `server/gameData.js` (`SKIN_TONES`, `HAIR_COLORS`, `ORIGINS`, `TRAITS`, `OATHS`, `COMPANIONS`) and reach the page through `GET /api/hero-options`. `player:join` checks every choice again in `validateHero` (`server/hero.js`) and answers `error:join` with the reason if one is wrong. Lasting perks are applied by `heroPerks` in `server/utils.js`.

## Classes, world and quests
**Classes** (max level 15). Each class has 4 skills on Q / W / E / R:

| Class | Role | Skills |
|---|---|---|
| Warrior | High HP and defence | Shield Bash, Cleave, War Cry, Berserk |
| Mage | Ranged magic damage | Fireball, Chain Lightning, Arcane Surge, Meteor Strike |
| Paladin | Fights and heals | Holy Strike, Consecrate, Divine Heal, Divine Immunity |
| Healer | Keeps the party alive | Mend, Sanctuary, Blessing, Revive |

**World** (left → right):

| Room | Safe | What's there |
|---|---|---|
| Etheryn Market | yes | Shops: Brom (weapons), Hilda (armor), Pip (potions) |
| Etheryn Town | yes | Seraphel (quest giver), portal to Doomwood Forest |
| Doomwood Forest | no | Goblins |
| Deeper Forest | no | Goblins and the Goblin King boss |
| Gloamroot Thicket | no | Blighted Goblins, Gloam Spiders and Briar Treants; east edge leads to Thornheart Hollow |
| Thornheart Hollow | no | The Thornheart Ancient boss; west edge returns to Gloamroot Thicket |
| Saffron Dunes | no | Mummies; a Town portal is available after your hero defeats the Goblin King |
| Sunken Necropolis | no | The Mummy Pharaoh boss; after defeating it, a level-10 portal opens to The Scarred Sands |
| The Scarred Sands | no | Stronger Sand Scorpions and Sand Snakes; east edge leads to Scorched Burrow |
| Scorched Burrow | no | The Scorpion Monarch boss; west edge returns to The Scarred Sands |
| The Ashen Arena | no | Arena matches only; each match gets its own copy |

The first Goblin King defeat permanently opens a portal from the Deeper Forest to Gloamroot Thicket. Each hero must personally hit and defeat the Goblin King, and be level 5, to see and enter that portal; the world-wide unlock and shared quest credit alone are not enough. The portal survives the king's respawns and server restarts. Stronger enemies award more XP and gold. Walk east through Gloamroot to reach Thornheart Hollow, then west to return; the Thornheart Ancient respawns there after defeat.

The Saffron Dunes portal is visible in Etheryn Town from the start, but trying it before personally defeating the Goblin King gives a warning and leaves the hero in Town. That defeat unlocks the portal for that hero; the unlock is saved and does not depend on the global Gloamroot portal. Mummies roam Saffron Dunes; walk east to the Sunken Necropolis to fight the Mummy Pharaoh. Defeating the Pharaoh personally reveals a portal there to The Scarred Sands; it requires level 10 to enter. Scarred Sands has stronger scorpions and snakes with better rewards. Walk east to reach Scorched Burrow and fight the Scorpion Monarch, then walk west to return. A portal in The Scarred Sands returns to the Sunken Necropolis; use the Saffron Dunes portal to return to Town.

**Quests** (a chain from Seraphel):
1. *Goblin Trouble*: defeat 3 Goblins.
2. *Crown of Rot*: defeat the Goblin King (unlocked by quest 1).
3. *The Heart of Gloamroot*: defeat the Thornheart Ancient in Thornheart Hollow (unlocked by quest 2).

The Quest Log window (**K**) lists every quest as in progress, ready to turn in, available, completed or locked, with its objective, progress and reward.

**Inventory** (the backtick key or **Bag**) opens a centered modal with a paper-doll equipment view, item grid and tabs for weapons, armor, headgear and consumables. Identical items stack together; use or equip an item from its stack.

**Social:** chat, emotes (`/wave`, `/bow`, `/dance`, `/laugh`, `/cry`, `/cheer`), inspecting other players, parties with voice chat, and arena matches between parties.

## Arena matches
Left-click a player and choose **Challenge**, and the hero walks up and sends it. Each side is the player's party, or just the player when they're solo, so a party of 2 against a party of 2 is a 2v2. Both sides must be the same size (up to 4v4), in the same room, standing, and not already in a match. The challenged player answers for their side with Accept / Decline, and a challenge they don't answer expires after 20 seconds.

On accept, the server saves where everyone stood, heals them to full and moves both sides into their own copy of **The Ashen Arena** (`arena:<matchId>`), team one on the left and team two on the right. Every skill and the basic attack come off cooldown, and each player gets 5 Health and 5 Mana Potions for the match. After a 3-second countdown with no moving or attacking, the fight starts:

- Only the other side can be hurt. Heals, buffs and Revive work on your own side only.
- A player dropped to 0 HP is down until a teammate revives them or the match ends. There's no respawn timer in the arena.
- The match ends when everyone on one side is down or has left (a forfeit).
- Arena potions are drunk before a player's own. Unused ones are taken back on leaving and are never saved to the account.
- Everyone is healed and sent back to where they stood, and each winner gets 25 gold.

The match rules live in `server/match.js`: the state machine, teams, spawn spots and the end check. The arena is a room template in `server/gameData.js`, with no exits or portals, and its sprites are in `public/sprites/world/` (`sky-arena`, `far-arena`, `ground-arena`, `arena-banner`).

## Parties and voice chat
Left-click a player and choose **Invite to party**. They get an Accept / Decline prompt (invites expire after 30 seconds). A party holds up to 4 players and is led by whoever sent the first invite. The leader can remove members, and if the leader leaves, the next member takes over. A party left with one player disbands. Parties live in memory, so signing out or closing the tab leaves the party.

The party panel (top left, in place of the hotkey hints) shows each member's level, HP, room, downed state and mic state, updated every second wherever they are. While you're in a party, area heals and buffs (War Cry, Arcane Surge, Sanctuary, Blessing) land on party members only.

**Join voice** asks for the microphone and connects you to every party member already in voice:

- Each pair of players has a direct WebRTC audio connection (STUN: `stun.l.google.com`). The server only relays offers, answers and ICE candidates (`voice:signal`), and only between two members of the same party who both joined voice.
- As in the Lab 3 Jmeet call, the newcomer sends the offers, and candidates that arrive before the remote description wait in a queue.
- **V** or the Mute button mutes your mic. The others see "muted" next to your name.
- A green ring shows who is talking. It's measured with an `AnalyserNode` on each stream.

Browsers only allow the microphone on `https://` pages or `localhost`, so voice works between windows on one PC at `http://localhost:3000`. Playing across PCs needs the game served over HTTPS (for example through a tunnel like the one in Lab 3), with `BASE_URL` and the OAuth callbacks set to that address.

## Controls
| Input | Action |
|---|---|
| A / D or ← / → | Move |
| Right-click | Walk to the spot, attack a monster or an arena enemy, talk to an NPC, use a portal |
| Left-click a player | Open their menu (challenge / invite to party / inspect) |
| Q / W / E / R | Class skills 1–4. Self and area skills cast at once; targeted skills start aiming |
| Left-click while aiming | Cast on that target (the hero walks into range first) |
| Right-click or Esc while aiming | Put the skill away |
| 1 / 2 | Health / mana potion |
| ` (backtick) | Inventory |
| K / L | Quest Log window / stats panel |
| T | Toggle auto-battle |
| V | Mute / unmute voice chat |
| Enter | Focus chat (Enter again sends) |
| Esc | Leave chat, close panels, cancel the current action |

On phones and tablets (any touch screen):

| Input | Action |
|---|---|
| Tap | What right-click does: walk, attack, talk, use a portal; tap a player for their menu |
| Hold ◀ / ▶ | Move |
| Tap a skill or potion | Same as its key; tap a target while aiming to cast |
| Bag / Quests / Stats / Chat | Open that panel or the chat (one at a time) |

Screens narrower than 700px or shorter than 500px get a compact top bar and skill bar, and the keyboard hints are hidden. The tap rule is `canvasClickAction` in `public/js/targeting.js`.

While a skill is aimed, its slot is outlined, a dashed ring on the ground shows its range, and only valid targets light up on hover. Enemy skills take live monsters or players on the other side of your arena match. Heals take any standing player on your side, yourself included. Revive takes only fallen players. The aim machine and the target check live in `public/js/targeting.js`.
