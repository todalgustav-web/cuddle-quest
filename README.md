# Cuddle Quest

An open world adventure where a round grey cat turns every grump into a friend. Seen from above, with turn-based meetings where you pick kind acts and dodge bad moods in a box, three difficulties, nine regions with rivers, waterfalls and mountains, a Dream World version of the whole map, twelve puzzle dungeons, fourteen caves, friends with skills, small games in the village, day and night, and shadowcast and volumetric light. English and Norwegian. Works offline after the first visit.

- `src/`: core (pixel art and texture helpers), art and art2 (every sprite is drawn by code), story and story2 (all words, saving), world (the big map, grown from a few numbers, awake and dreaming), dungeons (rooms as letters, and dungeons grown from a plan), light (shadowcasting, volumetric light, particles), sound (effects, music), game (walking about), battle and battle2 (meetings), quests (items, friend skills, naps, village games, story steps), ui.
- Build: `python3 tools/build_web.py` (needs pillow). `dist/site/` is the finished offline website, and `docs/` is the copy that GitHub Pages shows.
- The finished cat sprites are in `build/`. `tools/make_sprites.py` made them from a picture that is not in this repo.
- The cat walks at 48 pixels and is drawn on a 128 grid in close-ups.
- Sounds: `src/sounds/CREDITS.md` (all CC0, the purr is made by code). Font: Jersey 15 (`src/Jersey15-LICENSE.txt`).
