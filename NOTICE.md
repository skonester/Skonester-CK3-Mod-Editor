# Notices

## Licensing

The original Skonester CK3 Mod Editor code is licensed under the **GNU General Public
License v3.0**; the canonical license text is in [LICENSE](LICENSE). Releases up to
v0.2.3 were published under the MIT license and retain the license they were released
with.

## CrusaderPope

This app includes code from **CrusaderPope**, an explorer and mod editor for Crusader
Kings III by xwcg — <https://github.com/xwcg/CrusaderPope> — licensed under the GNU
General Public License v3.0 with the Commons Clause. Its upstream license, including
the Commons Clause condition, is kept verbatim in
[src/crusaderpope/LICENSE](src/crusaderpope/LICENSE). That condition is part of the
upstream terms for the CrusaderPope code; it is not included in the root GPL license
text.

The included code lives under [src/crusaderpope/](src/crusaderpope/), mirroring
CrusaderPope's own `src/` layout, unmodified from upstream (CrusaderPope 0.2.0) except
for the lines listed in [src/crusaderpope/PATCHES.md](src/crusaderpope/PATCHES.md):

- `main/indexer/` — the tolerant Paradox-script parser and the game index: every
  definition of the game and the loaded mods, the references between them, how mods
  override, merge or remove entries, and the on-disk index cache
- `main/mods/gamefiles.ts`, `main/mods/zip.ts` — the game's files layered with mods
  (load order, `replace_path`, packed mods)
- `main/portraits/`, `main/history/` — 3D portraits built from a character's DNA, genes
  and portrait modifiers, the model browser, the history facts portraits read
- `main/shaders/`, `main/shaderWorker.ts`, `main/shaderLog.ts` — the game's gfx/FX
  shaders recompiled for WebGL on worker threads, their cache and error log
- `main/map/`, `main/map*Worker.ts` — the map's province raster, terrain, overlays and
  layers at any history date
- `main/coa/` — coats of arms
- `main/blender/`, `main/blenderWorker.ts` — glTF export and import of game meshes
- `main/images/`, `main/imageService.ts`, `main/imageWorker.ts` — DDS/PNG decoding and
  encoding, and the `ck3://` image protocol
- `main/describe/` — the describer: script read as plain language (cards, event and
  on_action stories)
- `main/mods/` — mod management (mod lists, launcher playsets, dlc_load.json, new mods,
  packing), the undo journal, the DNA save and editing the active mod
- `main/gameDir.ts`, `main/detect.ts`, `main/cacheWriter.ts` — helpers
- `renderer/src/three/` — three.js materials, lights and the game-shader runtime
- `renderer/src/components/map/` (the `.ts` modules) — the 2D and 3D map renderers,
  camera, labels and overlays
- `renderer/src/components/coa-draw.ts`, `renderer/src/{api,img,revision,graphics,pending}`
  — the renderer-side helpers those use
- `renderer/src/typeColors.ts` — the colour of each type of entry in the reference graph
- `shared/` — shared types, shader requests, map composition and script formatting

Code adapted from CrusaderPope outside that folder (rebuilt on this app's UI):
`src/renderer/src/lib/portraitStage.ts` and `components/CharacterPortrait.tsx` (its
PortraitViewer), `components/models/` (its ModelView and MeshViewer),
`components/map/` (its MapView, Map3DView, Legend, DateControl, Minimap, MapPanel and
mode bar, MapEdit, MapEditTitle and MapEditChooser), `components/story/` (its
StoryView and rich text, read-only), `components/Barbershop.tsx`, `components/mods/`
and `pages/ModsPage.tsx` (its ModsView and ModDialogs), `components/explore/` (its
search box, type pages, GraphView and PortraitReportView), `components/CharacterFactFilters.tsx`
(its CharacterFilters), `components/models/` `ImageGrid`, `AssetMenu` and `ImageCropDialog`
(its image Gallery, AssetMenu and ImageCrop), `src/main/blender.ts` (its
blender/ipc.ts, the asset menu's handlers included), `src/main/modsIpc.ts` (its mods/ipc.ts), `src/main/modsHost.ts` (its
ModsHost, over this app's settings) and `src/main/gameIndexWorker.ts` (its
indexWorker.ts).

## cross-shader

CrusaderPope's shader compiler uses **cross-shader** 0.2.3 by Alain Galvan
(<https://github.com/alaingalvan/crossshader>, MIT license, kept in the package as
`license.md`). It was unpublished from the npm registry on 2026-11-26, so a
fresh `npm ci` could no longer fetch it. The package as npm installed it is kept in
[vendor/cross-shader-0.2.3.tgz](vendor/cross-shader-0.2.3.tgz), and `package.json`
installs it from there.

Crusader Kings III and its content belong to Paradox Interactive. Neither this app nor
CrusaderPope is affiliated with or endorsed by Paradox Interactive.
