# Cuddle Quest

An open world adventure where a round grey cat turns every grump into a friend. Seen from above, with turn-based meetings where you pick kind acts and dodge bad moods in a box, three difficulties, four puzzle dungeons, day and night, and shadowcast light. English and Norwegian. Works offline after the first visit.

- `src/`: core (pixel art and texture helpers), art (every sprite is drawn by code), story (all words, saving), world (maps and dungeons as letters), light (shadowcasting, particles), sound (effects, music), game (walking about), battle (meetings), ui.
- Build: `python3 tools/build_web.py` (needs pillow). `dist/site/` is the finished offline website, and `docs/` is the copy that GitHub Pages shows.
- The finished cat sprites are in `build/`. `tools/make_sprites.py` made them from a picture that is not in this repo.
- The cat walks at 48 pixels and is drawn on a 128 grid in close-ups.
- Sounds: `src/sounds/CREDITS.md` (all CC0, the purr is made by code). Font: Jersey 15 (`src/Jersey15-LICENSE.txt`).
