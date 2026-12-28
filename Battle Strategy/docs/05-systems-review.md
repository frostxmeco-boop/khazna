# 5. Existing systems that need modification

> **Partly superseded.** See `00-direction-v2.md`, which wins on any conflict.

## Finding: there is no game code yet
All branches of `frostxmeco-boop/khazna` were checked. The `Battle Strategy` folder contains only:

| Item | State | Change |
|---|---|---|
| `package.json` (Phaser 4.3, Vite 8.4) | Installed, works | Keep; add `dev` and `build` scripts |
| `package-lock.json` | Present | Keep |
| `.gitignore` | Present | Keep |

There is no existing combat, unit, economy or campaign code, so there are **no systems to preserve or modify**. If a working version exists elsewhere (your computer, another account, another tool), it must be uploaded first, and this list will be redone against it.

Left untouched: دفتر الخزينة at the repository root, and الليلة الناقصة (`layla-naqisa`) on other branches. Neither is a strategy game.

## Systems to build
Rules and data are kept separate from art, so a later change of setting needs new data and images, not new code.

| Order | System | Depends on |
|---|---|---|
| 1 | Project skeleton, scenes, Arabic/English text | none |
| 2 | Battlefield, camera, terrain | 1 |
| 3 | Units, movement, combat, morale (from data files) | 2 |
| 4 | Gold, food, recruitment | 3 |
| 5 | Opponent AI | 3, 4 |
| 6 | Fortress, defences, siege, surrender terms | 3, 4 |
| 7 | Upgrades | 4 |
| 8 | Campaign map, territory, supply | 4, 6 |
| 9 | Missions, Chronicle, evidence labels | 8 |
| 10 | Saving | 8 |
| 11 | Final art and sound | asset check in document 2 |

**First playable step:** items 1–4 with placeholder shapes, one map and the Arab-Muslim and Byzantine armies. It tests whether the battle is fun before art is commissioned.
