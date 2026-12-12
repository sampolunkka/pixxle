# REFACTORING PLAN — Pixxle

Native HTML + JS pixel-art editor. This document is written as an executable script for an AI agent:
code smells found in the current tree, the refactoring order, and step-by-step instructions (S1–S14).

Every `file:line` reference below is **pinned to commit `a49115d` on branch `qwen-refactor`**. Treat them as hints, not coordinates: contract rule 9 says to re-anchor on symbols before editing and to refresh any reference your own step invalidates. Every claim was cross-checked with regex searches over the repository; no runtime profiling was performed.

**Contents**

0. Resume state — current progress, pinned commit, how any new session finds the next step
1. Scope and hard constraints — rules, validation loop, rollback rule
2. Architecture map (current)
3. Code smells found — 42 rows with file:line and severity
4. Refactoring plan, ordered — S1-S14 summary table
5. Agent contract and dependency order
6. Step-by-step instructions — S1-S14, each with a definition of done
7. Acceptance checklist — manual browser scenarios A1-A13 and which rows each step must re-run
8. Forbidden actions
9. Where to stop


## 0. Resume state

This file is the refactor's only durable memory. Update it in **every** step commit: tick the `Status` cell in section 4 (`[ ]` → `[x]`) and rewrite the *Steps completed* / *Evidence* rows below. A new session must be able to continue from this section alone.

| Field | Value |
|---|---|
| Branch | `qwen-refactor` |
| Plan pinned at | `a49115d` — `REFACTORING.md` as committed; all `file:line` refs are valid at this commit |
| Steps completed | S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14 - **every step in section 4 reads `[x]`; the refactor is finished** |
| Standing instruction (from the user, 12 Dec 2026) | Drive the remaining steps **without waiting for a prompt between them**: when a step's checks are green, commit it and immediately start the next one, until every step in section 4 reads `[x]`. This row is the record of that instruction - re-read it after any context compaction and keep the run going. It does not relax any other rule: each step is still its own commit, with its own probe run and its own doc update. |
| Evidence | `.gitignore` present; `preview-window.js` deleted; 0 `console.log` outside `debug.js`; `.button-layer.locked` in `styles.css` (471 lines then; S14 brings it to 428); S3 fixes are `S3.1`...`S3.6`; S4: `grep -rn "\\.pixels\b" workspace/` matches only `workspace/layer-model.js` (`read`/`write`/`dirtyIndices`/`markAllDirty` API in place); S5: `grep -rn "force: true" --include=*.js .` empty, one render point (`toolbox/tool-manager.js` calls `workspace.update()` on down/move/up, `ToolManager.lastCell`), z-index only via `Workspace.updateZIndices()`; S5.7: `Layer.render()` is callable with no argument (`{force = false} = {}` default — zero-arg calls used to throw, which broke `update()` and the S5.5 undo render); S6: `workspace/history.js` owns the undo/redo stack (`record`/`undoEntry`/`redoEntry`/`dropEntriesFor`, limit 100), `grep -n "actionStack" workspace/workspace.js` empty; S7: `toolbox/paint-tool.js` holds the shared stroke template (`PencilTool`/`EraserTool` are colour hooks only), size/shape/drawing live on `Tool`, `ToolManager.init(toolsMap, {defaultName, sizeInput, shapeSelect})` replaces the shadow `toolSettings` map (no `document.getElementById` left in `toolbox/`), tools receive a `{workspace, palette}` context instead of the raw `Event`, `dev/self-check.html` prints 25 PASS lines and no FAIL (`shapes:` and `interp:` sections added); S8: `toolbox/tool-panel.js` owns the top-bar buttons and the size/shape inputs (`index.js` registers no tool listeners; `syncActiveClass()` derives `active` from `toolManager.activeToolName`, `ToolPanel.init()` is idempotent); S9: `workspace/layers-panel.js` owns the layer list, add/select/delete and the menu dismissal (`index.js` registers no layer listeners, 0 `renderLayersPanel`, 4 `// TODO: Move this to separate module which handles Layer UI` comments gone), `Workspace.onLayersChanged` is the single repaint hook, `dev/_app-probe.html` 48 PASS / 0 FAIL; S10: `download-panel.js` owns the save/download/cancel flow (`index.js` registers no save/download listeners — `grep -c "downloadForm.addEventListener\\|saveButton.addEventListener\\|cancelDownloadButton.addEventListener\\|filenameInput.value" index.js` → 0, and both `//TODO: Helper method for toggling disableinput` comments are gone; `downloadPanel.init()` runs at module scope, as the listeners did before), `dev/_app-probe.html` 59 PASS / 0 FAIL, no console errors; S11: `utils.js` is gone — `geometry.js` (`isInsideCanvas`/`clientPosToGridCoords`/`interpolatePositions`), `shapes.js` (`squarePixels`/`circlePixels`/`shapePixels`), `color.js` (`sixBitHexTo0xColor`/`intToSixBitHex`/`makeRandomHex`) now sit at the repo root, all six importers re-pointed and `grep -rn "utils\.js" --include=*.js --include=*.html .` returns nothing; `ContextMenu` is an exported class that takes its element in the constructor (`contextMenu.init` nowhere: `grep -rn "contextMenu.init" .` empty) and `index.js` constructs it at module scope; the Create handler is guarded by a module-level `started` flag so a second submit re-runs nothing, and `InputController.init()` is idempotent; `dev/self-check.html` 40 PASS / 0 FAIL (15 new `color:` and `geom:` checks), `dev/_app-probe.html` 63 PASS / 0 FAIL, no console errors; S12: `controller/camera.js` holds every view number (`zoom`, `panX/panY`, document `width/height`, `MIN_ZOOM`/`DEFAULT_MAX_ZOOM = 64`/`WHEEL_ZOOM_FACTOR`/`INITIAL_ZOOM_FACTOR`) behind `fit`/`zoomBy`/`setZoom`/`panBy`/`gridCoords`/`canvasStackTransform`/`overlayTransform`/`sizePx`/`#clamp` and touches no DOM, `controller/viewport.js` is now the adapter that owns the three elements plus one `Camera` (`applyTransform()` writes `camera.canvasStackTransform()`, the overlays write `camera.overlayTransform()`, so the two transform strings can no longer drift), `InputController` maps pointers with `this.viewport.gridCoords(e.clientX, e.clientY)` (`#getGridCoords` gone, `clientPosToGridCoords` now imported only by `camera.js`), `extends EventTarget` and the `viewchange` dispatch are gone (`grep -rn "EventTarget\|viewchange\|getZoom\|getGridCoords" --include=*.js .` empty), `index.js` passes `{maxZoom: 64}` explicitly, and the probes read 55 PASS / 0 FAIL (`dev/self-check.html`, 15 new `camera:` checks) and 76 PASS / 0 FAIL (`dev/_app-probe.html`, 13 new A11/A5 rows), no console errors; S13: `bottom-bar/color-palette.js` (179 lines) holds the roles in `primary`/`secondary` records `{swatch, hex, color}` and one `#select(role, swatch)` whose swap rule both handlers used to duplicate, with `#syncClasses()` deriving `.active-primary`/`.active-secondary` from those fields; `makeActivePrimary()`, `animateParentWidthDuring()` and the always-true `if (append \|\| colors.length < 1)` are gone (`grep -rn "makeActivePrimary\|animateParentWidthDuring\|transitionend\|scrollWidth" --include=*.js .` empty, and the palette is the only `requestAnimationFrame` user in the app), insertion is `addColor(hex, {at:'start' \| 'end'})` with `#firstSwatch()`/`#swatchElements()` on `.button-swatch:not(.button-add-item)` replacing `children[1]`, the seed array is copied and `colors` spliced in swatch order so `setPrimaryColor` moves record + element + array together, and `init()` (guarded by `#built`) does the DOM/listener work with `index.js:63` calling it; probes read 73 PASS / 0 FAIL (`dev/self-check.html`, 18 new `palette:` checks), 25 PASS (`dev/_s7-probe.html`) and 88 PASS / 0 FAIL (`dev/_app-probe.html`, 12 new `A12` rows), no console errors; S14: `styles.css` is 428 lines with 0 duplicated selectors, 49 rules and 0 rules whose class no JS writes (`.panel`, `.label-primary`, `.inline-setup input[type="number"]`, the duplicate `.left-bar` and the four near-identical .context-* rules are gone, `--preview-w/--preview-h`, `--shadow-sm/--shadow-xl`, `--scroll-thumb*`, `--scroll-track`, `--text-tertiary` and `--border-radius-lg` deleted (the only `--shadow-*` left are `--shadow-md`/`--shadow-lg`), `.top-bar, .bottom-bar` share one rule whose edge-free declarations are specialised by two four-line rules, and the classes JS writes but CSS never had now exist: `.button-layer.active.locked`, `.button-layer:focus-visible`, `.button-primary.disabled, .button-secondary.disabled`; `ROADMAP.md` is product work only (its three already-done lines moved to a Done section), `CHANGELOG.md` gained Changed + Fixed (this refactor) bullets, and `ARCHITECTURE.md` (125 lines) records the boot sequence, the module map, the 10 ownership rules, the S13 palette state model, the class/CSS pairing table and the verification commands; the probes now read 73 / 25 / 102 PASS, 0 FAIL, no console errors (the app probe gained 14 `CSS:` rows that read `document.styleSheets` inside the iframe, which is what makes this step machine-checkable) |

**Find the next step before opening any source file:**

```bash
git --no-pager log --oneline | grep -iE ' S[0-9]+:'   # step ids already committed
git --no-pager status --short                          # uncommitted work, if any
```

Then read, in this order: this section → section 1 (constraints) → the section 4 row of the next step → section 5 (contract) → that step's block in section 6 → the checklist rows section 7 says that step must re-run → only the files the step names. Skip section 3 (the smell table) unless a smell id needs its full description; the ids you need for the commit message are already in the section 4 row.

**Sanity check on resume:** the completed steps must form a prefix of the dependency order in section 5. If `git log` shows S7 but not S5, the branch diverged from the plan — reconcile (or revert to the last good step and re-run) before touching anything.

---

## 1. Scope and hard constraints

| Rule | Detail |
|---|---|
| Stack | Plain HTML + CSS + ES modules. Nothing else is added. |
| No Node | No `node`, `npm`, `npx`, no `node_modules`, no lockfile. |
| `package.json` | Must stay byte-identical (its `test` script stays unused; it is not part of the app). |
| No tooling | No ESLint, Prettier, editorconfig, bundler, CI, test framework. |
| Verification | Manual, in a browser, using the Acceptance Checklist in section 7. |
| Self-check page | **Required**, not optional: `dev/self-check.html` — plain HTML + JS that imports the real modules and prints PASS/FAIL lines for the pure logic (no runner, no dependencies, not imported by `index.html`). Extended at S6, S7, S11, S12 and S13 (18 `palette:` checks, although that step creates no new pure module: selection is plain state now, which is worth pinning); it is the only mechanical check available to a fresh session, so extend it in the same commit as the step that creates the pure module. |
| Style | Match existing conventions (2-space indent, camelCase, kebab-case file names, `export class`). Do not retro-reformat untouched lines. |

### Validation loop (run it after every step)

1. Serve the app: `cd /Users/sampo/WebstormProjects/pixxle && python3 -m http.server 8000`
   (ES modules are blocked over `file://` in Chrome, so use http.)
2. Open `http://localhost:8000/` and run the relevant rows of the Acceptance Checklist.
3. `?debug=1` enables debug logging (introduced in step S2).
4. Confirm scope: `git --no-pager diff --stat` must touch only that step's files, and `package.json` must be unmodified.

### How to verify without a browser (headless harness, `dev/`)

```bash
cd /Users/sampo/WebstormProjects/pixxle && sh dev/run-probes.sh dev/self-check.html dev/_s7-probe.html dev/_app-probe.html
```

The script serves the repo over `http://127.0.0.1:8765` (Chrome refuses `file://` module imports),
opens each page in headless Chrome with a 20s virtual-time budget, and prints `PASS=… FAIL=…`,
the failing rows, and any console error. Every page prints one `PASS <name>` / `FAIL <name>` line
per assertion. The harness pages are committed like any other source file (`.gitignore` only holds
`.DS_Store` and `.idea/`), but `index.html` never imports them, so shipping the app is
unaffected by them; a deleted page is only visible in `git status`, which is why the expected
row counts are pinned here:

| Page | What it proves | Expected |
|---|---|---|
| `dev/self-check.html` | pure logic in Node-free isolation: `History` (push/cap/undo/redo/per-layer drop), `LayerModel` bounds + dirty staging + `clear()`, `Camera` zoom clamping / pan clamping / `cellAt` wrap-free mapping / transform strings (canvas + overlay identical), shape stamps, colour conversion, `ColorPalette` on a detached `.bottom-bar` | **73 lines, all `PASS`** |
| `dev/_s7-probe.html` | the layer/render path against a real canvas: hover staging shows ink without committing, release commits exactly the touched cells and repaints only them, eraser commits alpha-0, undo/redo move pixels + dirty + render state | **25 lines, all `PASS`** |
| `dev/_app-probe.html` | the real `index.html` in a same-origin iframe: A1 boot, A2 clicks paint, A3 hover preview, A4 eraser, A5 edge clamp, A6 undo/redo, A8/A9 layers + Delete Layer menu, A10 undo across deleted layers, A11 zoom/pan/grid alignment, A12 palette state, and 14 `CSS:` rows reading `styles.css` through `document.styleSheets` | **102 lines, all `PASS`** |

Add rows to the closest matching page and to that step's `Verified:` block in the same commit; the
counts above are the ledger. Pointer events, context menus, form submits and downloads still need
the manual pass in section 7 - a headless probe proves state, not pixels on screen.

### Rollback rule

One step = one commit, message `S<n>: <what> (<smell ids>)`. If a step fails the checklist:
`git --no-pager diff --stat` then `git checkout -- <files that step touched>` and re-attempt. Never revert an already accepted step.

## 2. Architecture map (current)

| Layer | Modules | Role |
|---|---|---|
| Bootstrap / UI glue | `index.js`, `index.html`, `styles.css`, `workspace/layers-panel.js` | DOM lookups, layer panel (owned by `layers-panel.js`), save/download modal, setup form |
| Document data | `workspace/workspace.js`, `layer.js`, `layer-model.js`, `layer-renderer.js`, `history.js` | Layers, `Uint32Array` pixels, staged overlay, dirty-set rendering, undo/redo history in `history.js` |
| View | `controller/viewport.js` | Zoom/pan → CSS transforms, grid and checkerboard sync |
| Input | `controller/input-controller.js`, `toolbox/tool-manager.js`, `toolbox/tool.js`, `paint-tool.js`, `pencil-tool.js`, `eraser-tool.js`, `eyedropper-tool.js`, `tool-panel.js` | Window events → tool handlers → `workspace.stage` / `workspace.commit`; `tool-panel.js` owns the top-bar buttons and the size/shape inputs |
| Shared | `utils.js`, `const.js`, `context-menu/custom-context-menu.js`, `bottom-bar/color-palette.js`, `preview-window.js` | Math/colour helpers, sentinels, context menu, palette, orphan preview module |

## 3. Code smells found

Severity: **High** = latent bug or blocks future work; **Med** = maintenance drag; **Low** = noise.

| # | Category | Smell | Location | Why it hurts | Severity |
|---|---|---|---|---|---|
| 1 | God module | `index.js` carries 7 responsibilities (DOM lookup, tool UI, layer UI, save/export, setup/bootstrap, context menu) and admits it with 4 `// TODO: Move this to separate module which handles Layer UI` | `index.js:85,101,112,127` | Any UI change requires editing the entry point; the ROADMAP goal "Decouple input handling from index.js" is unaddressed | High |
| 2 | Dead module | `preview-window.js` exports `createDocumentPreview(canvases)`, which no module imports; `#preview-canvas` (`index.html:11`) is therefore an empty canvas, and the `#preview-scale-input` the module looks for does not exist (every access is null-guarded) | `preview-window.js`, `index.html:10-11` | Misleads readers; about 60 CSS lines exist only for it | High |
| 3 | Dead DOM | `#tile-grid`, `#document-settings` aside, `#clear-button` have no JS wiring | `index.html:89,59,27` | A visible "Clear" button does nothing, which reads as a bug | High |
| 4 | Dead state | Module-level `zoom`, `maxZoom = 500`, `width`, `height`, `panX/panY` written but never read — `Viewport` owns the same state | `index.js:34,35,36,37,39` | `maxZoom = 500` is silently ignored (effective limit is `Viewport`'s default 64, never passed in) | Med |
| 5 | Wrong bounds guard | `if ((x \|\| y) < 0 …)` truthiness trick instead of `x < 0 \|\| y < 0` | `layer-model.js:29` | Works by accident; fragile for `x === 0` and NaN; invites worse "simplifications" | High |
| 6 | Missing bounds check | `getPixel(x, y)` validates nothing and returns `undefined` off-canvas | `layer-model.js:39-41` | Undefined poisons downstream colour arithmetic | Med |
| 7 | Broken API path | `EyedropperTool` calls `layer.getPixel(...)`, but `getPixel` lives on `LayerModel`, not `Layer` | `eyedropper-tool.js:9-12`, `layer-model.js:39` | TypeError if enabled; masked by the commented-out registration (`index.js:43-44`) and the `disabled` button (`index.html:53`) | High |
| 8 | Encapsulation leak | `LayerModel`'s own API (`setPixel`, `setPixels`, `getPixel`) is unused; collaborators poke `.pixels` and `.dirtyPixels` | `layer.js:49,55,58,90`; `layer-renderer.js:24,25,31,32,59,60` | Three modules know the model's internal layout; any storage change breaks everywhere | High |
| 9 | Invariant workaround | `Layer.commit()` mutates `model.pixels` without marking the model dirty, so undo/redo must pass `force: true`; two TODOs admit it | `layer.js:36-64`, `workspace.js:146,165` | O(w·h) per undo; the `force` flag exists only to cover a dirty-tracking hole | High |
| 10 | Redundant state | Staging tracked twice: `Layer.stagedIdx` and `overlay.dirtyPixels` cover the same pixels | `layer.js:16,82,83,91,93`; `layer-model.js:8` | Two sources of truth that can diverge; `commit()` clears one while the renderer reads the other | High |
| 11 | Dirty-flag race | `commit()` clears the overlay dirty marks, `ToolManager.onPointerDown`'s render call is commented out, `onPointerUp` never renders | `layer.js:61`, `tool-manager.js:43`, `pencil-tool.js:40-46`, `eraser-tool.js:36-42` | A single click (press + release, no move) commits pixels that never reach the canvas | High |

| 12 | Near-duplicate classes | `PencilTool` ≈ `EraserTool`: same 4 methods, same fields, same `getShape`/`setShape`; eraser's `drawInterpolated` is copy-paste with a dead `if (color === null) return;` | `pencil-tool.js` vs `eraser-tool.js:44-51` | Every new tool multiplies the copy; fixes must be applied N times | Med-High |
| 13 | Duplicated history logic | `undo()` and `redo()` are identical except `delta.before` vs `delta.after`; both wrapped in `if (action.type === 'commit')` although only one action type exists | `workspace.js:133-150,153-167` | Premature conditional; no clean way to add other entry kinds | Med |
| 14 | Untyped history + hand-maintained pointer | `{type, layerId, delta}` plain objects; `actionIndex` adjusted by hand in 5 methods; `actionMaxSize` public and mutable | `workspace.js:11-13,53-68,115-129` | The 7-step surgery in `removeLayer` is hard to reason about; the "maintain invariant" comment only covers the empty-stack case | Med-High |
| 15 | Missing null guard | `this.layers.find(l => l.id === action.layerId)` used unguarded | `workspace.js:142,161` | Any id/index drift → `TypeError: layer.clearStaged is not a function` | Med |
| 16 | Mixed abstraction | Domain class touches DOM: `ToolManager` reads/writes `document.getElementById('tool-size'/'tool-shape')` though `index.js` already holds those elements | `tool-manager.js:29,30,37,38` | Tools layer cannot be reused or reasoned about alone; the same id strings appear in 3 files | Med-High |
| 17 | Dual source of truth | `toolSettings[name]` map, `tool.size`/`tool.shape` fields, and the HTML `active` class are all unsynced; setters exist but `ToolManager` mutates fields directly | `tool-manager.js:12,17,23-38,57,61`; `pencil-tool.js:8-9`, `eraser-tool.js:9-10` | Switching tools can restore stale size/shape; the default tool comes from `Object.keys(toolsMap)[0]` (key-order dependency) | Med |
| 18 | Stringly-typed inputs | Raw `input.value` strings flow into numeric APIs; `setActiveToolSize(toolSize.value)` stores `'5'` in `this.size` | `index.js:68,217,218`; `tool-manager.js:29,57` | `workspace.width`/`height` become strings; arithmetic such as `idx % width` relies on coercion | Med |
| 19 | Always-true guards | `if (!toolManager) return;` and `if (!workspace) return;` on module-level objects | `index.js:67,72,154` | Signals a missing "app initialized" flag; the real test (`if (!workspace.width)`) is fragile | Med |
| 20 | Temporal coupling | Constructors run at load, but `contextMenu.init()` / `inputController.init()` / `toolManager.init()` run only inside the setup submit while `contextMenu.open` and layer-click handlers bind at load time | `index.js:113,129,195` vs `index.js:222-224` | Right-click before setup → `contextMenuElement` is `null` → crash; re-submitting setup re-registers `window`/`document` listeners | Med-High |
| 21 | Stray token | A bare `on` class field sits between `init()` and `onPointerDown()` (parses fine, does nothing) | `input-controller.js:28` | Confusing marker of a lost refactor | Low-Med |
| 22 | Commented-out code | Eyedropper registration; `#emit` block referencing a non-existent private method; arrow panning commented out at its only call site; `//this.workspace.update();` | `index.js:43-44`, `input-controller.js:22-25,67`, `tool-manager.js:43` | `Viewport.onKeyDown` and the `Key` consts (`const.js:6-11`) are unreachable | Med |
| 23 | Debug logging in prod | 10 `console.log`, including one per render ("render ran for N iterations"), full `actionStack` dumps, and construction spam | `layer.js:33`, `layer-model.js:14`, `workspace.js:27,129,138`, `layer-renderer.js:56`, `custom-context-menu.js:18,22`, `tool-manager.js:20`, `index.js:135` | Spam on every pointer move; no level control | Med |

| 24 | Unused imports / dead API surface | `Shape` imported but unused in `layer.js`; `TRANSPARENT_SENTINEL` unused in `eraser-tool.js`; `sixBitHexTo0xColor` unused in `pencil-tool.js`; `getShape`/`setShape` have no call sites; `Tool`'s three handlers declare parameters that subclasses ignore | `layer.js:4`, `eraser-tool.js:3`, `pencil-tool.js:3`, `pencil-tool.js:14-20`, `toolbox/tool.js:9,13,17` | Reads as meaningful API surface; the unused parameters invite every tool to re-derive what it needs | Low-Med |
| 25 | Dead API | `LayerModel.setPixel` / `setPixels` / `getPixel` have zero call sites; `Workspace.addLayer` is unused because `index.js` hand-rolls its own "add Layer" handler | `layer-model.js:26,35`, `workspace.js:32`, `index.js:112` | Two half-implemented APIs, neither authoritative | Med |
| 26 | Duplicated clear logic | `LayerModel.clear()` (fill + mark dirty) vs `Layer.clear()` (new model, never marks dirty, no commit) — same intent, incompatible side effects; `layer-renderer.js` rebuilds a full-index Set twice | `layer-model.js:3,23`; `layer.js:104`; `layer-renderer.js:32`; `workspace.js:156` | Two clear paths that leave different history/dirty states | Med |
| 27 | Duplicated layer factories | `newLayerCanvas` and `createLayerListItem` both recompute DOM ids with an off-by-one convention (`data-layer-id = idx + 1` vs `canvas.id = 'layer-N'` + `data-index = idx`) | `index.js:113` vs `index.js:101,128` | Changing layer indexing breaks silently in two places | Med |
| 28 | Stringly-typed ids | `find(l => l.id === layerId)` plus `Number(idEl.textContent) - 1` inside `contextMenu.open` | `workspace.js:13,49`; `index.js:122` | The index is recomputed by parsing a button's text label; renaming breaks behaviour | Med |
| 29 | Unused parameter threaded through layers | The handler chain passes the raw `Event` from `ToolManager` down into every tool, where it is never read; the real button gating is a `switch (e.button)` living in `InputController` | `tool-manager.js:41,46,52`, `toolbox/tool.js:9,13,17`, `input-controller.js:32-35,46-49` | Four layers of signatures must change if a tool ever needs a modifier key; nothing documents who owns pointer-button state | Med |
| 30 | Duplicated pointer bookkeeping | `Tool.lastPosition` (stroke interpolation) vs `ToolManager.lastPosition` (skip identical cell); `ToolManager` never resets it on up/down | `tool.js:9,16`, `tool-manager.js:21,25,33,51` | State drift across handlers; a stroke start can be dropped | Med |
| 31 | Near-identical palette handlers | The `click` and `contextmenu` listeners duplicate 13 lines each (active/active-primary/active-secondary class juggling, mirrored swap logic); `makeActivePrimary(swatch)` is an empty stub; `if (append \|\| this.colors.length < 1)` is always true because `addColor` pushes first | `color-palette.js:48-66` vs `:69-87`; `:34-36`; `:93,96` | Selection logic must be fixed twice; a stub function ships in the API | Med |
| 32 | Positional DOM coupling | The first swatch is selected as `this.paletteElement.children[1]` when styling the default primary (`:18,19`), and new swatches are inserted before `children[1]` (`:99-102`) — index 1 means "after the add button" only by coincidence of insertion order | `color-palette.js:18,19,99-102` | Meaning depends entirely on element order inside `.bottom-bar`; a reordered child changes which colour is primary | Med |
| 33 | Manual width animation | `animateParentWidthDuring()` pins `offsetWidth` inline, mutates the DOM, measures `scrollWidth`, writes the target width in a `requestAnimationFrame`, then waits for a `transitionend` listener to clear the inline width | `color-palette.js:114-144` | If no CSS transition is running, `transitionend` never fires and an inline `width` stays stuck on the palette bar; forced reflows per added swatch | Med |

| 34 | Comment volume and lies | 4 TODOs asking for module extraction, 2 dirtying TODOs, `// # Remove layer from workspace`, and `// Insert before background canvas in stack` (the canvas is appended; paint order comes from `zIndex`) — plus defensive guards that can never fire | `index.js:85,101,112,127`; `workspace.js:140,159`; `workspace.js:70`; `index.js:119`; `index.js:67,72,114,130,154`; `input-controller.js:31,39,45,53,61` | Stale comments mislead more than no comments; dead guards hide real initialisation bugs | Med |
| 35 | Mixed module patterns | `context-menu/custom-context-menu.js:73` exports a pre-constructed `ContextMenu` singleton (its class is not even exported), while every other module exports a class that `index.js` constructs; the singleton's `contextMenuElement` stays `null` until `init()` | `custom-context-menu.js:1,73`, `index.js:2,30,223` | `contextMenu` vs `contextMenuElement` naming confusion; `open()` before `init()` throws; inconsistent wiring | Med |
| 36 | Non-idiomatic patterns | Un-frozen `as const`-style objects (`Key`, `MouseButton`); `const.js` mixes colour sentinels with key codes; deprecated `e.keyCode` comparisons; two hand-written transform strings that must stay in sync, enforced only by a comment; `EventTarget` subclassing that mostly goes unused | `const.js:6-17`; `viewport.js:89-99`, `:114-115` vs `:159-161` (comment at `:155`), `:120-122`; `input-controller.js:4` | Typos compile silently; the two transform strings can drift apart | Med |
| 37 | Documentation drift | `ROADMAP.md` contains one open item (`[ ] Decouple input handling from index.js`) and nothing about the dead preview/CSS; `CHANGELOG.md` "Unreleased" describes earlier branches (undo/redo, context menu, viewport) but not the save/download flow or removed-layer history handling added on this branch; the `Viewport` JSDoc lists `maxZoom` as an option property although the constructor reads it as a second positional parameter with a malformed signature | `ROADMAP.md:3`, `CHANGELOG.md:10-32`, `viewport.js:14-26` | A contributor cannot tell what is finished, and a caller passing `{ maxZoom }` is silently defaulted to 64 | Med |
| 38 | Orphan CSS state | `.button-layer.locked` is applied by `createLayerListItem` (`index.js:92`) and gates clicks (`index.js:132`), but no CSS rule exists — and nothing currently sets `Layer.locked`, so the state is unreachable today and will look broken when a lock UI is added | `styles.css`, `index.js:92,132` | A feature state that looks identical to unlocked | Med |
| 39 | Duplicated CSS | `.top-bar`/`.bottom-bar` are near-identical 8-property rules ~400 lines apart; `.button-primary` vs `.button-secondary` differ only by colour; four `.context-*` rules repeat position/z-index/padding/gap; `.icon-tool` defined twice (328, 356); `.left-bar` defined twice (162, 175); ~15 rules target elements that do not exist (`h1`, `h2`, `.inline-setup`, `.bg-label`, `.panel-preview`, `.preview-viewport*`, `.panel-color label`, `.panel-row`) | `styles.css` | 591 lines of hand-maintained duplication; dead rules outlive features | Med |

| 40 | Inconsistent colour-sentinel encoding | `TRANSPARENT_SENTINEL = 0x00000000` (black, alpha 0) and `ERASED_SENTINEL = 0xFFFFFF00` (white, alpha 0) are two visually identical "empty" values with different RGB, while `sixBitHexTo0xColor` produces `0xRRGGBBFF` (alpha `0xFF`); both sentinel comments just say "RGBA format" | `const.js:19,20`; `utils.js:18-26`; `layer-renderer.js:46` | Two empty representations must both be special-cased; `intToSixBitHex(ERASED_SENTINEL)` returns `#ffffff`, so a missed sentinel check paints white instead of clearing | Low-Med |
| 41 | Colour state stored only in the DOM | A swatch's colour lives in `swatchElement.dataset.color` (`:44`); `getPrimaryColor` / `getSecondaryColor` (`:146-156`) re-parse it with `sixBitHexTo0xColor` on every call, and `setPrimaryColor` (`:158-163`) mutates the DOM node without touching `this.colors` | `color-palette.js:44,146-156,158-163` | Tools depend on DOM; `this.colors` and the visible swatches can diverge; a hex parse on every stroke | Low-Med |
| 42 | Order dependency | `Object.keys(toolsMap)[0]` determines the default tool | `index.js:49` | Reordering the map silently changes the app's default tool | Low |

## 4. Refactoring plan, ordered

| Step | Category | What to do | Solves | Depends on | Effort | Risk | Validation | Status |
|---|---|---|---|---|---|---|---|---|
| S1 | Housekeeping | Add `.gitignore` for `.idea/`, `.DS_Store` | Repo noise | — | XS | None | `git status` clean | [x] |
| S2 | Delete dead code, fix lies | Remove `preview-window.js` and its CSS; remove orphan HTML nodes; fix unused imports and misleading comments; gate the 10 logs behind one opt-in flag; add the missing locked-layer rule | 2, 3, 4, 21, 22, 23, 24, 34, 38 | — | S | Low | Full smoke pass | [x] |
| S3 | Fix latent bugs | Explicit bounds check, bounds-safe `getPixel`, null-guard undo/redo, numeric coercion of inputs, export hygiene, `Layer.getPixel` | 5, 6, 7, 15, 18 | S2 | S | Med | Click-only draw at 1× and 64×; undo across a deleted layer | [x] |
| S4 | Restore encapsulation | Give `LayerModel` a real pixel API; `layer.js` and `layer-renderer.js` use only that API | 8, 10, 25, 26 | S3 | M | Med-High | Draw → undo → redo at 1×/64×/odd zoom | [x] |
| S5 | Unify dirty + commit | One dirty channel; `commit()` marks the model dirty so `force: true` is unnecessary; one render point | 9, 10, 11 | S4 | S | Med | Click without moving paints; undo renders; iteration counts small | [x] |
| S6 | Extract history | `workspace/history.js` with `record` / `undoEntry` / `redoEntry` / `dropEntriesFor` | 13, 14, 15, 26 | S5 | M | Med-High | undo → undo → redo → redo; delete a mid-history layer then undo | [x] |
| S7 | Tools base + one settings source | Shared paint-tool base holding the template stroke; size/shape live on the tool | 12, 16, 17, 24, 29, 30 | S5 | M | Med-High | Line at 3× zoom; circle size 5; per-tool size memory | [x] |
| S8 | Tool panel module | `toolbox/tool-panel.js` owns the top-bar buttons and the size/shape inputs | 1, 16, 17 | S7 | M | Med | Switch tools by button; disabled buttons inert | [x] |
| S9 | Layers panel module | `workspace/layers-panel.js` owns the layer list and context-menu wiring | 1, 27, 28, 34 | S6, S8 | L | High | Add / select / delete / locked / last-layer behaviours | [x] |
| S10 | Download flow module | Extract save / export / modal toggling | 1, 19, 34 | S9 | S | Low | Save, cancel, save-then-cancel | [x] |
| S11 | Split grab-bag modules | `utils.js` → `geometry.js`, `shapes.js`, `color.js`; document sentinels; `ContextMenu` class instead of singleton | 1, 20, 35, 40 | S4, S9 | S | Med-Low | Draw + save + undo still work | [x] |
| S12 | Split camera from viewport | Pure numbers class + DOM adapter; one transform string; one coordinate mapper; frozen consts | 36, 37 | S11 | M | Med | Grid aligns with pixels at odd zoom | [x] |
| S13 | Palette refactor | Selection state in JS, one shared select routine, explicit insertion policy, drop layout thrash | 31, 32, 33, 41 | S2 | M | Med | LMB pick, RMB pick, add swatch | [x] |
| S14 | Consolidate CSS + docs | Merge duplicated rules, delete dead rules, add missing state rules; rewrite `ROADMAP.md`, `CHANGELOG.md`, add `ARCHITECTURE.md` | 34, 37, 39 | S2-S13 | S | Low | no dead custom property survives in `styles.css`, no selector appears twice in the stylesheet, the bars/menu buttons/locked layer buttons look unchanged, docs describe the current tree | [x] |

S1-S9 carry the highest leverage. Stopping after S9 already leaves a much cleaner codebase; S10-S14 are polish.

## 5. Agent contract (rules that hold for every step)

1. **Plain HTML + CSS + ES modules only.** No dependency of any kind is introduced.
2. **No Node, no tooling.** No `node`, `npm`, `npx`, `node_modules`, lockfile, ESLint, Prettier, editorconfig, bundler, CI, or test framework. `package.json` must stay byte-identical.
3. **Verification is manual, in a browser**, using section 7's Acceptance Checklist. Serve with `python3 -m http.server 8000` (ES modules are blocked over `file://` in Chrome).
4. **One step = one commit**, message `S<n>: <what> (<smell ids>)`. Never mix a deletion step with a behaviour change.
5. **Behaviour-preserving by default.** Only S3 and S5 change behaviour intentionally; each change is listed in that step's definition of done so it can be verified rather than discovered.
6. **Scope check before committing:** `git --no-pager diff --stat` must list only that step's files, and `package.json` must be absent from the diff.
7. **Rollback unit is one step:** `git checkout -- <files that step touched>` and retry. Never revert an accepted step.
8. **Smell ids** refer to the table in section 3.
9. **Anchors beat line numbers.** Before editing, re-find the target with a symbol/regex search (`search_codebase`) instead of trusting a `file:line` ref — refs are pinned to `a49115d` and drift as soon as any step deletes lines. If a step invalidates a reference *inside this document* (a line it deleted, a file it renamed, a smell it fixed), update that reference in the same commit.
10. **The document is part of the diff.** Every step commit also rewrites section 0's *Steps completed* / *Evidence* rows and ticks that step's `Status` cell in section 4, so `git --no-pager diff --stat` lists `REFACTORING.md` plus the step's files — and still never `package.json`.
11. **Pure logic gets a mechanical check.** When a step creates a pure module (`History` at S6, `shapePixels` / `interpolatePositions` at S7, `geometry.js` / `shapes.js` / `color.js` at S11, `Camera` at S12), extend `dev/self-check.html` in the same commit and paste its PASS/FAIL output into the commit message body.

### Dependency order

```
S1 hygiene -> S2 deletions -> S3 bugfixes -> S4 LayerModel API -> S5 dirty/commit
    -> S6 history -> S7 tools base + settings -> S8 tool panel -> S9 layers panel
    -> S10 download -> S11 module split -> S12 camera -> S13 palette -> S14 CSS + docs
```

S11 (module split) may run any time after S4/S5, but never before them: the import churn makes diffs unreadable.

## 6. Step-by-step instructions

Each step lists: files, exact edits, definition of done, and the manual checks to run.

### S1 — Housekeeping only (no code edits)

1. Create `/Users/sampo/WebstormProjects/pixxle/.gitignore`:

   ```
   .DS_Store
   .idea/
   ```

2. Run `git status` and confirm `.DS_Store` / `.idea/*` no longer appear as untracked.
3. Commit `S1: add .gitignore`.

**Done when:** no source file changed.

---

### S2 — Delete dead code, orphans, dead CSS *(behaviour-preserving)*

**File deleted:** `preview-window.js` (use `git rm preview-window.js`).

**`index.html`**
1. Delete the orphan preview block: the `.context-top-right` wrapper div and `#preview-canvas` (`index.html:10-12`).
2. Delete dead nodes: `#tile-grid` (`index.html:89`, has no CSS rule at all), the empty `#document-settings` aside (`index.html:59-60`, `hidden` and never unhidden by JS) and its `.panel-document-settings` rule (`styles.css:179`).
3. Do **not** delete `#clear-button` (it is user-facing). Instead make it honest: `<button class="button-primary disabled" id="clear-button">Clear</button>`, and add `[ ] Wire Clear button to active-layer clear` to `ROADMAP.md`. (Alternative if the feature is wanted now: wire it to `workspace.getActiveLayer().clear()` in S3 — decide before starting S3.)

**JS deletions**
- `controller/input-controller.js:28` — remove the stray bare `on` class field.
- `index.js:34-39` — remove the dead `zoom`, `maxZoom`, `width`, `height`, `panX`, `panY` bindings. In the setup handler keep the two parsed values as locals (`const width = …`, `const height = …`; numeric coercion happens in S3). Pass the effective zoom limit explicitly: `new Viewport({ canvasStack, pixelGrid, checkerboard }, 64)` so the real limit is visible instead of a hidden default.
- Unused imports: `workspace/layer.js:4` (`Shape`), `toolbox/eraser-tool.js:3` (`TRANSPARENT_SENTINEL`), `toolbox/pencil-tool.js:3` (`sixBitHexTo0xColor`).
- Commented-out code: `index.js:43-44` (eyedropper tools entry — leave `pencil` and `eraser`), `input-controller.js:22-25` (`#emit` block), `input-controller.js:67` (keyboard call), `input-controller.js:78-79` (move those two notes into `ROADMAP.md`), `toolbox/tool-manager.js:43` (`//this.workspace.update();` — S5 restores a real render call).
- `toolbox/pencil-tool.js:14-20` and `toolbox/eraser-tool.js:13-19` (`getShape`/`setShape`) — delete; no call site exists. Note `eraser-tool.js:22` uses `this.drawing` without ever initialising it (pencil does at `:11`); S7's shared base fixes that properly.

**Logging gate** — create `debug.js` at the repo root:

```js
export const Debug = {
    enabled: new URL(window.location.href).searchParams.has('debug'),
    log(...args) { if (Debug.enabled) console.log(...args); }
};
```

Replace every existing `console.log` (there are exactly 10) with `Debug.log`: `workspace/layer.js:33`, `workspace/layer-model.js:14`, `workspace/workspace.js:27,129,138`, `workspace/layer-renderer.js:56`, `context-menu/custom-context-menu.js:18,22`, `toolbox/tool-manager.js:20`, `index.js:135`. Enable with `http://localhost:8000/?debug=1`.

**Dead code that this step un-hides**
- `Viewport.onKeyDown` (`viewport.js:88-103`) is unreachable because its only call site is commented out. Delete the method and the `Key` consts (`const.js:6-11`), remove the `Key` import (`viewport.js:1`), and record `[ ] Arrow-key panning (use e.code, not keyCode)` in `ROADMAP.md`. Keep `MouseButton` (in use) and add `Object.freeze` to it here.

**CSS**
- Delete rules whose selectors match nothing in `index.html` or in JS: `h1`, `h2`, `.inline-setup`, `.bg-label`, `.top-bar input[type="color"]`, `.panel-color label`, `.panel-preview`, all `.preview-viewport*` rules, `.panel-row`, `.icon-tool`, `.modal-default-row input[type="checkbox"]`, `.custom-menu .menu-item.disabled` (wrong selector; delete it, or re-target to `.custom-context-menu .menu-item.disabled` if a disabled style is wanted).
- Add the missing state rule: `.button-layer.locked { opacity: 0.4; cursor: not-allowed; }`.

**Done when:** the app boots and the full smoke pass succeeds; `grep -rn "preview-window\|tile-grid\|preview-viewport" .` returns nothing; `grep -rn "console\.log" workspace/ toolbox/ context-menu/` returns nothing; `styles.css` contains `.button-layer.locked`.

### S3 — Fix latent bugs (one commit per sub-fix) *(intentional behaviour changes)*

**S3.1 Numeric coercion** (`index.js`)

```js
const width = Number(document.getElementById('width').value);   // was index.js:217
const height = Number(document.getElementById('height').value); // was index.js:218
toolManager.setActiveToolSize(Number(toolSize.value));          // was index.js:68
```

**S3.2 Explicit bounds guard** (`workspace/layer-model.js:29`)

```js
setPixel(x, y, color) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const idx = y * this.width + x;
    if (this.pixels[idx] !== color) {
        this.pixels[idx] = color;
        this.markDirty(idx);
    }
}
```

**S3.3 Bounds-safe read** (`workspace/layer-model.js:39-41`)

```js
getPixel(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
    return this.pixels[y * this.width + x];
}
```

Then add the delegating accessor to `workspace/layer.js` so `toolbox/eyedropper-tool.js:10` targets a real API (the tool itself stays unregistered; its button stays `disabled`):

```js
getPixel(x, y) { return this.model.getPixel(x, y); }
```

**S3.4 History null guard** (`workspace/workspace.js:142` and `:161`)

```js
const layer = this.layers.find(l => l.id === action.layerId);
if (!layer) return;   // entry belongs to a layer that has been removed
```

**S3.5 Export hygiene** (`index.js` download handler)

- Hoist `const ctx = compositeCanvas.getContext('2d');` out of the layer loop (it is re-fetched per layer today).
- Keep the object URL in a variable and call `URL.revokeObjectURL(imageData)` after `a.click()`.
- Delete the always-true `if (!workspace) return;`. If a readiness test is still wanted, add `get isReady() { return this.width !== null; }` to `Workspace` and use that.
  (The full module extraction happens in S10; this commit only makes the existing flow correct.)

**S3.6 Constructor argument ignored** (`workspace/layer.js:13`) — `this.zIndex = 0;` discards the `zIndex` parameter that is used at `:27`. Change to `this.zIndex = zIndex;`.

**Done when (verified in the browser):** drawing past the edge clips instead of wrapping; undo/redo after a layer delete throws no error; `workspace.width` and `layer.width` are numbers; a single click paints (see S5 for the render half); no console errors on save.

---

### S4 — Restore `LayerModel` encapsulation *(behaviour-preserving)*

Give the model the only pixel API; nothing outside `layer-model.js` may touch `.pixels` or `.dirtyPixels`.

**Add to `workspace/layer-model.js`:**

```js
markAllDirty() {
    this.dirtyPixels.clear();
    for (let i = 0; i < this.pixels.length; i++) this.dirtyPixels.add(i);
}

has(idx) { return idx >= 0 && idx < this.pixels.length; }

read(idx) { return this.pixels[idx]; }

write(idx, color) { this.pixels[idx] = color; }

copyFrom(source, indices) {
    for (const idx of indices) this.write(idx, source.read(idx));
}

clear(fill = TRANSPARENT_SENTINEL) {   // replaces the current no-argument clear()
    this.pixels.fill(fill);
    this.markAllDirty();
}
```

`clear()` today rebuilds the dirty set with `new Set(Array.from({length: w * h}, …))` (`layer-model.js:45`) — `markAllDirty()` replaces that allocation, and the same trick in `layer-renderer.js:36` gets the same treatment via a shared helper or `markAllDirty()`.

**Rewrite the callers**

| File | Current | New |
|---|---|---|
| `layer.js:49` | `this.model.pixels[idx]` | `this.model.read(idx)` |
| `layer.js:55` | `this.overlay.pixels[idx]` | `this.overlay.read(idx)` |
| `layer.js:58` | `this.model.pixels[idx] = this.overlay.pixels[idx]` | `this.model.write(idx, this.overlay.read(idx))` (S5 adds `this.model.markDirty(idx)`) |
| `layer.js:76,79,81` | direct `overlay.pixels` / `model.pixels` reads and write | `this.overlay.read(idx)`, `this.model.read(idx)`, `this.overlay.write(idx, color)` |
| `layer.js:90` | `this.overlay.pixels[idx] = TRANSPARENT_SENTINEL` | `this.overlay.write(idx, TRANSPARENT_SENTINEL)` |
| `layer.js:104-107` | builds a brand-new `LayerModel` | reuse the existing model: `this.model.clear(this.bgColor)` — this also removes smell 26 (two incompatible clear paths) |
| `layer-renderer.js:24,25` | `layer.model.pixels` / `layer.overlay.pixels` | keep local `const committed = layer.model; const staged = layer.overlay;` and read through `committed.read(i)` / `staged.read(i)` |
| `layer-renderer.js:31,32` | spreads `dirtyPixels` sets | `new Set([...committed.dirtyIndices(), ...staged.dirtyIndices()])` — add `dirtyIndices()` returning the set if a single-line accessor is preferred over exposing the field |

**Done when:** `grep -rn "\.pixels\b" workspace/` matches only inside `workspace/layer-model.js`; drawing, undo, redo, clear and save all behave exactly as before this step.

### S5 — Make dirty tracking correct and drop the `force` workaround *(behaviour change)*

**S5.1 `commit()` must dirty the model** (`workspace/layer.js:42-64`)

```js
for (const idx of this.stagedIdx) {
    const x = idx % this.width;
    const y = Math.floor(idx / this.width);
    delta.before.push({ x, y, color: this.model.read(idx) });
    delta.after.push({ x, y, color: this.overlay.read(idx) });
    this.model.write(idx, this.overlay.read(idx));
    this.model.markDirty(idx);          // new: the committed pixels are now dirty
}
this.stagedIdx.clear();
```

**S5.2 One dirty channel** (smell 10). `Layer.stagedIdx` becomes the authoritative record of staged pixels, so the overlay's dirty set stops being maintained: delete the `this.overlay.markDirty(idx)` calls in `stage()` (`layer.js:82`) and `clearStaged()` (`layer.js:91`), and change the renderer's dirty union to:

```js
dirty = new Set([...this.layer.model.dirtyIndices(), ...this.layer.stagedIdx]);
```

(`dirtyIndices()` is the accessor introduced in S4.) With that, `overlay.clearDirty()` at `layer.js:61` and `this.layer.overlay.clearDirty()` at `layer-renderer.js:60` both disappear.

**S5.3 Stop allocating a full-index Set on force** (`layer-renderer.js:36`). Extract the drawing body into a private `#paint(idx)` and loop:

```js
if (force) {
    for (let i = 0; i < width * this.layer.height; i++) this.#paint(i);
} else {
    for (const i of dirty) this.#paint(i);
}
```

Keep `force` in the API but restrict it to genuine full repaints (`Layer.clear()` → `renderInitial()` already covers the clear case, so after this step `force: true` should have **zero** call sites).

**S5.4 One render point** (`toolbox/tool-manager.js`). Add the render call the commented-out line used to have, and remove `workspace.update()` from the tools themselves (`pencil-tool.js:37`, `eraser-tool.js:33`):

```js
onPointerDown(e, coords) { this.getActiveTool().onPointerDown(this.workspace, coords.x, coords.y, this.colorPalette); this.workspace.update(); }
onPointerMove(e, coords) {
    if (this.lastCell?.x === coords.x && this.lastCell?.y === coords.y) return;
    this.getActiveTool().onPointerMove(this.workspace, coords.x, coords.y, this.colorPalette);
    this.lastCell = coords;
    this.workspace.update();
}
onPointerUp(e, coords) { this.getActiveTool().onPointerUp(this.workspace, coords.x, coords.y, this.colorPalette); this.workspace.update(); }
```

Rename `ToolManager.lastPosition` → `lastCell` (it is a cell-skip cache, not the interpolation anchor — smell 30), and reset it on down/up (`this.lastCell = coords` in `onPointerDown`, `this.lastCell = null` in `onPointerUp`).

**S5.5 Undo/redo without force** (`workspace/workspace.js:146,165`) → `layer.render();` and delete both `// TODO: Fix dirtying…` comments.

**S5.6 Stop resetting z-index every frame** (`workspace/workspace.js:171`): `layer.setZIndex(index + 1)` inside `update()` is redundant work per pointer move. Move it into a separate `updateZIndices()` method, called only when layers are added/removed/reordered (used from S9).

**Done when (browser):** press and release without moving the mouse paints a visible pixel; undo/redo of that stroke renders correctly with no `force: true` anywhere (`grep -rn "force: true" .` → only the option default); with `?debug=1` the "render ran for N iterations" line shows a small N for normal strokes and no full-canvas N during undo.

---

### S6 — Extract undo/redo history into its own module

**Create `workspace/history.js`:**

```js
export class History {
    constructor(limit = 100) {
        this.entries = [];
        this.pointer = -1;
        this.limit = limit;
    }

    record(entry) {            // entry = { layerId, delta }
        this.entries.length = this.pointer + 1;   // discard redo
        if (this.entries.length >= this.limit) {
            this.entries.shift();
            this.pointer--;
        }
        this.entries.push(entry);
        this.pointer++;
    }

    undoEntry() {
        if (this.pointer < 0) return null;
        return this.entries[this.pointer--];
    }

    redoEntry() {
        if (this.pointer >= this.entries.length - 1) return null;
        return this.entries[++this.pointer];
    }

    dropEntriesFor(layerId) {
        const applied = this.entries.slice(0, this.pointer + 1);
        const removed = applied.filter(e => e.layerId === layerId).length;
        this.entries = this.entries.filter(e => e.layerId !== layerId);
        this.pointer -= removed;
        if (this.entries.length === 0) this.pointer = -1;
    }
}
```

**Rewire `workspace/workspace.js`**

| Current | New |
|---|---|
| `actionStack` / `actionIndex` / `actionMaxSize` (`:11-13`) | `this.history = new History(100)` |
| `commit()` body lines `:115-129` | `this.history.record({ layerId: activeLayer.id, delta });` — the `type: 'commit'` field is dropped (smell 13) |
| `undo()` (`:133-150`) and `redo()` (`:153-167`) | one private method, see below |
| `removeLayer()` lines `:49-68` | `this.history.dropEntriesFor(layerId)` |
| `removeLayer()` lines `:74-81` | private `normalizeActiveLayerIdx()` |

```js
applyDelta(entry, useAfter) {
    if (!entry) return;
    const layer = this.layers.find(l => l.id === entry.layerId);
    if (!layer) return;
    layer.clearStaged();
    layer.stage(entry.delta[useAfter ? 'after' : 'before']);
    layer.commit();
    layer.render();
}

undo() { this.applyDelta(this.history.undoEntry(), false); }
redo() { this.applyDelta(this.history.redoEntry(), true); }
```

**Self-check page (required at this step):** create `dev/self-check.html` from the section 7 scaffold and add the four `History` checks section 7 lists (empty-stack `undoEntry()`, newest-first order, `redoEntry()` mirroring, `dropEntriesFor` with the 100-entry cap). Paste the PASS lines into the commit message body.

**Done when:** `grep -n "actionStack" workspace/workspace.js` returns nothing; undo → undo → redo → redo restores exactly the same artwork; deleting a layer that owns mid-history entries and then undoing throws nothing; undo after 100+ strokes still works (limit honoured); `dev/self-check.html` prints no FAIL line.

---

### S7 — Tools: one base class, one settings source

**Create `toolbox/paint-tool.js`** — the template that is copy-pasted today across `pencil-tool.js` and `eraser-tool.js`:

```js
import {shapePixels} from '../utils.js';   // becomes '../shapes.js' in S11
import {Tool} from './tool.js';

export class PaintTool extends Tool {
    paintColor(palette) {
        throw new Error('paintColor() must be implemented by subclass');
    }

    onPointerDown(context, x, y) {
        this.drawing = true;
        this.resetInterpolation();
        this.drawInterpolated(context, x, y);
    }

    onPointerMove(context, x, y) {
        const color = this.paintColor(context.palette);
        if (color === null) return;
        if (this.drawing) {
            this.drawInterpolated(context, x, y);
        } else {
            context.workspace.stage(shapePixels(x, y, color, this.shape, this.size), true);
        }
    }

    onPointerUp(context) {
        if (!this.drawing) return;
        context.workspace.commit();
        this.drawing = false;
        this.resetInterpolation();
    }

    drawInterpolated(context, x, y) {
        const color = this.paintColor(context.palette);
        if (color === null) return;
        this.interpolateTo(x, y, (px, py) => {
            context.workspace.stage(shapePixels(px, py, color, this.shape, this.size));
        });
    }
}
```

**Shrink `toolbox/tool.js`** to state + interpolation: keep `name`, `lastPosition`, and add `size = 1`, `shape = Shape.SQUARE`, `drawing = false` (this also fixes `eraser-tool.js:22` using `this.drawing` without initialisation). The three `onPointer*` stubs that throw stay in `Tool` to document the contract for non-paint tools (`EyedropperTool`).

**Subclasses become colour hooks only**

```js
// toolbox/pencil-tool.js
import {Shape} from '../const.js';
import {PaintTool} from './paint-tool.js';

export class PencilTool extends PaintTool {
    constructor() { super('pencil'); this.shape = Shape.SQUARE; }
    paintColor(palette) { return palette.getPrimaryColor(); }
}

// toolbox/eraser-tool.js
import {ERASED_SENTINEL, Shape} from '../const.js';
import {PaintTool} from './paint-tool.js';

export class EraserTool extends PaintTool {
    constructor() { super('eraser'); this.shape = Shape.SQUARE; }
    paintColor() { return ERASED_SENTINEL; }
}
```

**Context instead of a raw Event** (smells 29, 16). Tool handlers take `(context, x, y)` where `context = { workspace, palette }`, built once per handler inside `ToolManager`; the `Event` stays on `ToolManager`'s own handlers and `InputController` keeps owning button gating.

**Delete the shadow settings map** (smells 16, 17): remove `this.toolSettings` and its loop (`tool-manager.js:13,16-18`) and every `document.getElementById` inside `setActiveTool` (`tool-manager.js:26-38`). Size/shape live on the tool instance:

```js
init(toolsMap, { defaultName, sizeInput, shapeSelect }) {
    this.tools = toolsMap;
    this.sizeInput = sizeInput;
    this.shapeSelect = shapeSelect;
    this.setActiveTool(defaultName);
    Debug.log(`toolManager initialized with tools: ${Object.keys(toolsMap).join(', ')}`);
}

setActiveTool(name) {
    const tool = this.tools[name];
    if (!tool) return;
    this.activeToolName = name;
    this.sizeInput.value = tool.size;     // per-tool memory lives on the tool
    this.shapeSelect.value = tool.shape;
}

setActiveToolSize(size) { this.getActiveTool().size = Number(size); }
setActiveToolShape(shape) { this.getActiveTool().shape = shape; }
```

In `index.js`, call `toolManager.init(toolsMap, { defaultName: 'pencil', sizeInput: toolSize, shapeSelect: toolShape })` inside the setup handler — the default tool is now explicit instead of `Object.keys(toolsMap)[0]` (smell 42).

**Self-check page (required at this step):** extend the page with the shape checks section 7 lists (`squarePixels(3, 3, c, 5).length === 25`, `circlePixels(3, 3, c, 5).length === 13` and symmetric, `shapePixels` dispatch for `'circle'` / `'square'` / unknown shape) plus a continuity check on the interpolation generator: `Array.from(interpolatePositions(0, 0, 7, 3))` starts at `(0, 0)`, ends at `(7, 3)`, and every consecutive pair differs by at most 1 on each axis — that is what prevents gaps in a fast drag.

**Done when:** set pencil size to 6, switch to eraser (range input shows 1), switch back to pencil (shows 6); per-tool shape memory holds; hover preview still follows the cursor; erasing still clears pixels rather than painting `#ffffff`; `grep -rn "getElementById" toolbox/` returns nothing; `dev/self-check.html` prints no FAIL line.

---

### S8 — Tool panel module (top bar)

**Create `toolbox/tool-panel.js`.** It owns the top-bar buttons and the two setting inputs, and it never calls `getElementById` — `index.js` passes the elements in (smell 16):

```js
export class ToolPanel {
    constructor({ toolManager, toolButtons, sizeInput, shapeSelect }) {
        this.toolManager = toolManager;
        this.toolButtons = [...toolButtons];   // document.querySelectorAll('.button-tool')
        this.sizeInput = sizeInput;
        this.shapeSelect = shapeSelect;
    }

    init() {
        for (const btn of this.toolButtons) {
            if (btn.classList.contains('disabled')) continue;
            btn.addEventListener('click', () => this.select(btn.dataset.tool));
        }
        this.sizeInput.addEventListener('input', () =>
            this.toolManager.setActiveToolSize(this.sizeInput.value));
        this.shapeSelect.addEventListener('change', () =>
            this.toolManager.setActiveToolShape(this.shapeSelect.value));
    }

    select(name) {
        this.toolManager.setActiveTool(name);
        this.syncActiveClass();
    }

    syncActiveClass() {
        for (const btn of this.toolButtons) {
            btn.classList.toggle('active', btn.dataset.tool === this.toolManager.activeToolName);
        }
    }
}
```

**Move out of `index.js`:** the two input listeners (`index.js:66-74`) and the tool-button loop (`index.js:76-83`). `index.js` keeps only `new ToolPanel({ toolManager, toolButtons, sizeInput: toolSize, shapeSelect: toolShape })` at module scope and `toolPanel.init()` right after `toolManager.init(...)` in the setup handler.

**Single source for the active class** (smell 17): `syncActiveClass()` derives `active` from `toolManager.activeToolName`, so the hardcoded `active` on `index.html:35` becomes a pre-init default only. Call it once after `toolManager.init(...)`.

**Done when:** clicking each of the 6 disabled buttons (`line`, `rectangle`, `circle`, `selection`, `eyedropper`) does nothing; clicking `eraser`/`pencil` works; exactly one `.button-tool` has `active` at all times; the range/`select` inputs change only the active tool; `grep -rn "getElementById\|toolButtons" index.js` shows no tool wiring.

---

### S9 [x] — Layers panel module

**Create `workspace/layers-panel.js`.** `index.js` passes in `{ workspace, layersList, addLayerButton, canvasStack, contextMenu, workspaceElement }`. It owns everything that today lives in `index.js:86-140` and `index.js:188-212`:

| Moved code | Current lines | Notes |
|---|---|---|
| `createLayerListItem()` | `index.js:86-99` | private method; `dataset.layer = index` stays numeric |
| `renderLayersPanel()` | `index.js:102-110` | becomes private `#render()` |
| Add-layer handler | `index.js:113-125` | becomes `#onAddLayerClick()` |
| Layer-select handler | `index.js:129-140` | becomes `#onLayerButtonClick()` |
| Context-menu (Delete Layer) | `index.js:195-212` | becomes `#onLayerContext()` |
| Menu dismissal | `index.js:188-193` | becomes `#onWorkspaceMouseDown()` |

**Index resolution in one place** (smell 28): `#layerIndexFrom(button)` returns `Number(button.dataset.layer)` validated with `Number.isInteger`; no other code parses layer indexes.

**Canvas creation moves here** (smell 27): the panel keeps a private `#createLayerCanvas()` that clones the existing pattern (`className = 'workspace-canvas'`, then `canvasStack.appendChild`) and passes the element to the existing `Workspace.addLayer(canvasElement)` (`workspace.js:30`). The duplicated sizing in `index.js:115-120` disappears — `Layer`'s constructor already sets `canvas.width/height` (`layer.js:28-29`).

**One repaint trigger** (smells 1, 34): at the end of `addLayer`, `removeLayer`, `setActiveLayer` and `updateZIndices`, `Workspace` calls `this.onLayersChanged?.()`. The panel assigns it in its constructor, so the four scattered `renderLayersPanel()` calls (`index.js:123,138,207,233`) all vanish.

**Guard hardening** (smell 34): `setActiveLayer(idx)` clamps to `[0, this.layers.length - 1]`; `addLayer()` returns early when `this.width === null` (replacing `if (!workspace.width) return;` in both handlers); keep `removeLayer`'s existing bounds check.

**`index.js` shrinks to wiring:** DOM lookups, the construction graph, the setup handler, `panels.init()`.

**Done when:** the four `// TODO: Move this to separate module which handles Layer UI` comments are gone; `grep -c "renderLayersPanel" index.js` is 0; `ROADMAP.md` gains `[x] Decouple layer UI from index.js`; in the browser, adding, selecting, deleting and last-layer behaviours match pre-refactor.

**Verification results:**

* `node --check index.js workspace/workspace.js workspace/layers-panel.js` — clean.
* `dev/_app-probe.html` (iframe loads the real `index.html` with the setup form prefilled; 48 checks, 0 FAIL, no console errors): the panel starts with one button, `add-layer-button` adds exactly one button and one canvas, the button labels stay top-first, clicking a layer button moves `.active` to that button and the next stroke lands on that layer's canvas, right-click opens the menu with `Delete layer`, clicking the item removes the layer and repaints to one button, a press inside the workspace closes an open menu, deleting the last layer keeps one button and clears its pixels, and after a re-submitted setup form one add-layer click still adds exactly one button and canvas (no double-registered listeners).
* `grep -c "renderLayersPanel" index.js` → 0; `grep -c "TODO: Move this to separate module" index.js` → 0.
* The locked-layer behaviour is not observable here: no layer button in `index.html` carries `locked` (`grep -c locked index.html` → 0), so that row stays manual.

**Left as is on purpose:** the click-while-the-menu-is-open defect and the dead `if (!dataset.layer) return;` guard are carried verbatim; `Workspace` fires `onLayersChanged` twice per add/remove (once directly, once through `updateZIndices`) — DOM-only work with no extra render frame, tighten it whenever the layer module is next touched. `removeLayer`'s out-of-range branch now clamps instead of returning `undefined`; with exactly one layer both paths clear layer 0, so nothing observable changed.

---

### S10 — Download / save flow module

**Create `download-panel.js`** (root, next to `index.js`). `index.js` passes `{ inputController, pixelGrid, workspace, saveButton, downloadForm, cancelDownloadButton, filenameInput }`:

```js
export class DownloadPanel {
    constructor({ inputController, pixelGrid, workspace, saveButton, downloadForm, cancelDownloadButton, filenameInput }) {
        Object.assign(this, { inputController, pixelGrid, workspace, saveButton, downloadForm, cancelDownloadButton, filenameInput });
    }

    init() {
        this.saveButton.addEventListener('click', () => this.open());
        this.downloadForm.addEventListener('submit', (e) => { e.preventDefault(); this.save(); });
        this.cancelDownloadButton.addEventListener('click', () => this.cancel());
    }

    open() {
        this.inputController.disableInput = true;
        this.pixelGrid.classList.add('hidden');
        this.downloadForm.classList.remove('hidden');
    }

    close() {
        this.inputController.disableInput = false;
        this.pixelGrid.classList.remove('hidden');
        this.downloadForm.classList.add('hidden');
    }

    cancel() {
        this.filenameInput.value = '';
        this.close();
    }

    save() {
        if (this.workspace.width === null) return this.cancel();
        const filename = this.filenameInput.value || 'untitled.png';
        const composite = new OffscreenCanvas(this.workspace.width, this.workspace.height);
        const ctx = composite.getContext('2d');
        ctx.imageSmoothingEnabled = false;            // matches layer-renderer.js:10
        for (const layer of this.workspace.layers) ctx.drawImage(layer.canvas, 0, 0);

        composite.convertToBlob().then(blob => {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
            this.close();
        }).catch(() => this.close());
    }
}
```

**Move out of `index.js`:** `index.js:144-186` (save button, form submit, cancel). The two identical `//TODO: Helper method for toggling disableinput…` comments (`index.js:145,174`) are satisfied by `open()` / `close()` and must be deleted.

Note the real trigger: `#download-button` (`index.html:99`) is a `type="submit"` inside `#download-form`, so `save()` runs on form submit; `#save-button` (`index.html:31`) only opens the modal. Keep that distinction.

**Done when:** Save → modal opens with the grid hidden; typing a name and pressing Download writes `<name>.png`; Cancel hides the modal and restores drawing; Download with an empty name writes `untitled.png`; after any of those paths `inputController.disableInput === false` (drawing still works).

**Verification results:**

* `node --check index.js download-panel.js` — clean.
* `dev/_app-probe.html` (59 checks, 0 FAIL, no console errors) — the modal starts hidden with the grid visible; Save hides the grid and freezes input (a press paints nothing); Download records exactly one anchor whose `download` equals the typed text, whose blob is a PNG the size of the workspace (32×32) containing opaque pixels where the artwork is, then closes the modal, brings the grid back and drawing resumes; an empty name writes `untitled.png` and still exactly one file (no double-registered submit listener); Cancel clears the filename input, closes the modal, shows the grid, writes nothing, and a pencil+eraser pair on the same cell proves input is live again.
* `grep -c "TODO: Helper method" index.js` → 0 (both comments satisfied by `open()` / `close()`); `grep -c "downloadForm.addEventListener\|saveButton.addEventListener\|cancelDownloadButton.addEventListener\|filenameInput.value" index.js` → 0.
* `index.html` untouched. `index.js` keeps only the DOM lookups plus `const downloadPanel = new DownloadPanel({…}); downloadPanel.init();` at module scope — the three listeners register before any setup submission, exactly as before.

**Left as is on purpose:** the `<input id="filename-input">` is followed by a decorative `.png` in the label (`index.html:88`), yet the written name is exactly what was typed: `my-pixel` downloads as `my-pixel` with no extension, and only the empty case carries `.png`. That mismatch is pre-existing; appending the extension would be a UX change, so the probe pins the current behaviour (`downloads[0].name === 'my-pixel'`). Also pre-existing behaviour preserved: `link.click()` is followed by `link.remove()` and `URL.revokeObjectURL()` in the same tick, so the object URL is gone before any consumer can read it — the probe therefore captures the Blob from `convertToBlob()` rather than the URL. Two small deltas ship with the move: `save()` now guards `workspace.width === null` and cancels, where the old code threw an uncaught `TypeError` from `new OffscreenCanvas(null, null)` inside the submit listener and left the modal open with input disabled; and a failed encode no longer prints `console.error` (S2's no-console-noise rule) — the chain ends in `.catch(() => this.close())`. `ctx.imageSmoothingEnabled = false` is new on the composite context but a no-op at the 1:1 `drawImage` scale used here; it matches `workspace/layer-renderer.js:10` so a future scaled export behaves the same. `DownloadPanel.init()` carries the same idempotency guard as `ToolPanel`/`LayersPanel` (not in the plan's snippet) — harmless until S11's one-time boot.

---

### S11 — Split the grab-bag modules; make `ContextMenu` a class

**Split `utils.js` (99 lines, 4 unrelated concerns) into three modules** and delete `utils.js`:

| New file | Functions moved | Current lines | Importers to update |
|---|---|---|---|
| `geometry.js` | `isInsideCanvas`, `clientPosToGridCoords`, `interpolatePositions` | `utils.js:3-16`, `:73-99` | `input-controller.js:1`, `viewport.js:2`, `toolbox/tool.js:1` |
| `shapes.js` | `squarePixels`, `circlePixels`, `shapePixels` | `utils.js:41-71` | `toolbox/paint-tool.js` (from S7), `toolbox/pencil-tool.js:3`, `toolbox/eraser-tool.js:4` |
| `color.js` | `sixBitHexTo0xColor`, `intToSixBitHex`, `makeRandomHex` | `utils.js:18-39` | `workspace/layer-renderer.js:2`, `bottom-bar/color-palette.js:1` |

**Document the colour encoding** (smell 40) in `color.js` and `const.js`:

```js
// Pixel colours are 32-bit 0xRRGGBBAA, matching Uint32Array storage.
// sixBitHexTo0xColor('#ff0000') -> 0xFF0000FF (opaque red).
export const TRANSPARENT_SENTINEL = 0x00000000; // alpha 0x00 -> renders as a cleared pixel
export const ERASED_SENTINEL      = 0xFFFFFF00; // alpha 0x00, RGB white -> also renders cleared
```

and `Object.freeze` `MouseButton` (plus `Key` if the arrow-panning feature is restored later).

**`context-menu/custom-context-menu.js`:** export the class instead of the singleton (`:1,73`), take the element in the constructor, and drop `init()` (smell 35, 20):

```js
export class ContextMenu {
    constructor(contextMenuElement) {
        this.contextMenuElement = contextMenuElement;
        this.anchorElement = null;
        this.isOpen = false;
        document.addEventListener('click', (e) => {
            if (!this.contextMenuElement.contains(e.target)) this.close();
        });
    }
    // open / close / updatePosition unchanged, minus the Debug.log calls
}
```

`index.js` then does `const contextMenu = new ContextMenu(contextMenuElement);` at module scope (safe: `index.html:114` loads `index.js` with `defer`, so elements exist at evaluation time) and deletes `contextMenu.init(contextMenuElement)` (`index.js:223`).

**One-time boot** (smell 20): move the listeners that must exist before setup (`contextMenu` dismissal, layer-list `click`/`contextmenu`, panel wiring) into a `boot()` called once at module evaluation, and guard the setup handler with `if (this.started) return;` so re-submitting the setup form cannot re-register `window`/`document` listeners. `inputController.init()` and `toolManager.init()` stay inside the setup handler but become idempotent.

**Self-check page (required at this step):** repoint the page's imports from `utils.js` to `shapes.js` / `color.js` / `geometry.js` in this same commit — otherwise `grep -rn "utils.js" .` still matches and the page breaks on the next load — then add section 7's `color.js` checks, including the pinned non-round-trip (`sixBitHexTo0xColor('#ffffff') === 0xffffffff`, not `ERASED_SENTINEL`) and malformed input returning `0xff`.

**Done when:** `utils.js` is gone; `grep -rn "utils\.js" --include="*.js" --include="*.html" .` returns nothing (source-only: this document still discusses the file by name); `new ContextMenu(el)` alone is enough — no `init()` call anywhere (`index.js:223` deleted); submitting Create twice does not double-register listeners (one undo press undoes exactly one stroke); layer right-click menu works after setup; `dev/self-check.html` prints no FAIL line.

**Verification results:**

* Three new root modules, each an exact copy of the moved bodies — `geometry.js` (hit-test, pointer→cell, Bresenham generator), `shapes.js` (square/circle/`shapePixels`, keeps `import {Shape} from './const.js'`), `color.js` (the three hex helpers, each now carrying the 0xRRGGBBAA explanation). `utils.js` deleted; the six importers re-pointed (`controller/input-controller.js`, `controller/viewport.js`, `toolbox/tool.js` → `../geometry.js`; `toolbox/paint-tool.js` → `../shapes.js`; `workspace/layer-renderer.js`, `bottom-bar/color-palette.js` → `../color.js`) and `dev/self-check.html` in the same commit.
* `grep -rn "utils\.js" --include=*.js --include=*.html .` → empty. `node --check` clean on `index.js`, `geometry.js`, `shapes.js`, `color.js`, `const.js`, `context-menu/custom-context-menu.js`, `workspace/layer-renderer.js`, `controller/input-controller.js`, `toolbox/tool.js`, `toolbox/paint-tool.js`.
* `dev/self-check.html` **40 PASS / 0 FAIL** — the pre-existing 25 plus the `color:` checks the plan asked for (`'#ff0000' → 0xff0000ff`, no-`#` input, back to `'#ff0000'`, malformed `zzzzzz → 0xff`, and the pinned non-round-trip `'#ffffff' → 0xffffffff ≠ ERASED_SENTINEL`), plus `makeRandomHex` shape/range/clamping and `geom:` checks for the two functions that moved to `geometry.js` (edge-exclusive hit-test, cell under a pointer at zoom 2, negative floor, single-cell interpolation) — 15 new lines in total.
* `dev/_app-probe.html` **63 PASS / 0 FAIL**, no console errors — all S1–S10 checks still pass (drawing, save/download, undo/redo, layer menu after setup), plus four new ones: a second Create submit changes nothing (same layer count, same canvas count, form still hidden), two separate strokes add one pixel each, **one undo press undoes exactly one stroke** and one redo press redoes exactly one — the direct proof that the re-submit registered no second set of window listeners.
* ContextMenu: `grep -rn "contextMenu.init" --include=*.js --include=*.html .` → empty (the mentions left in the tree are this document's prose); the only construction site is `index.js` (`const contextMenu = new ContextMenu(contextMenuElement);` next to the `contextMenuElement` lookup, before `LayersPanel` is handed it). The document-level outside-click dismissal now registers in the constructor, i.e. at module evaluation — which is what the plan's `boot()` was after — and both `Debug.log` calls plus the `Debug` import are gone.
* One-time boot: `index.js` guards the submit handler with a module-level `started` flag (`if (started) return;`), `InputController.init()` grew a `wired` guard, and `ToolPanel`/`LayersPanel`/`DownloadPanel` already carried theirs. `dev/run-probes.sh` is new: Chrome ≥142 refuses `file://` module imports ("Cross origin requests are only supported for protocol schemes: ..."), so every probe now runs against `python3 -m http.server` on `http://127.0.0.1:8765`; run it with `sh dev/run-probes.sh dev/self-check.html dev/_app-probe.html`.

**Left as is on purpose / deviations:** the plan's `boot()` function is not introduced. The listeners it wanted at module evaluation are the menu dismissal (now in the `ContextMenu` constructor) and the download panel's three (already registered by `downloadPanel.init()` at module scope in S10); `toolPanel.init()` and `layersPanel.init()` stay in the setup handler because the tool panel highlights the default tool by reading `toolManager.activeToolName` *at init time* — booting it before `toolManager.init(...)` would leave every tool button unstyled after Create — and the layer panel's Add-layer click would otherwise fire against a workspace with no size, appending an orphan `<canvas>` to the stack. The double-registration the plan was protecting against is fixed by the `started` flag instead. `MouseButton` was already `Object.freeze`-d (only its missing semicolon is added); there is no `Key` constant in `const.js` — the arrow-panning feature is not in the tree — so freezing one would add dead code, and S14 adds it if that feature returns. The two sentinels keep their names and values; only the comments changed, so `layer-renderer.js` and `eraser-tool.js` are untouched beyond their imports. `ROADMAP.md` unchanged: no new observable behaviour, the S11 row of section 8 (A1, A9, A13) is what the app probe now covers.

---

### S12 — Split the camera (pure numbers) from the viewport (DOM adapter)

**Create `controller/camera.js`** — no DOM access at all:

```js
export class Camera {
    constructor({ width, height, minZoom = 1, maxZoom = 64, initialFactor = 0.8 }) {
        this.width = width;
        this.height = height;
        this.minZoom = minZoom;
        this.maxZoom = maxZoom;
        this.initialFactor = initialFactor;
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
    }

    fit(w = window.innerWidth, h = window.innerHeight) {
        this.zoom = this.#clamp(Math.floor(Math.min(
            (w / this.width) * this.initialFactor,
            (h / this.height) * this.initialFactor
        )));
    }

    zoomBy(deltaY) { this.setZoom(this.zoom * Math.pow(1.0015, -deltaY)); }
    setZoom(zoom) { const next = this.#clamp(zoom); if (next === this.zoom) return false; this.zoom = next; return true; }
    panBy(dx, dy) { this.panX += dx; this.panY += dy; return true; }
    gridCoords(clientX, clientY, rect) { return { x: Math.floor((clientX - rect.left) / this.zoom), y: Math.floor((clientY - rect.top) / this.zoom) }; }

    // One place builds both strings; they must use identical pan/zoom values
    canvasStackTransform() { return `translate(calc(-50% + ${this.panX}px), calc(-50% + ${this.panY}px)) scale(${this.zoom})`; }
    overlayTransform()    { return `translate(calc(50vw - 50% + ${this.panX}px), calc(50vh - 50% + ${this.panY}px))`; }
    sizePx() { return { width: this.width * this.zoom + 'px', height: this.height * this.zoom + 'px' }; }

    #clamp(zoom) { return Math.max(this.minZoom, Math.min(this.maxZoom, zoom)); }
}
```

**Rewrite `controller/viewport.js` as an adapter** that holds `{ canvasStack, pixelGrid, checkerboard }` plus a `Camera`, and keeps only these responsibilities: `applyTransform()` writes `camera.canvasStackTransform()`, `#updatePixelGrid()`, `#updateCheckerboard()`, `getDrawingAreaClientBoundingRect()`, and the pointer handlers that flip `panning`. The zoom constants (`viewport.js:5-12`) move to `Camera`; `#clampZoom`, `getInitialZoom`, `getZoom`, `setZoom`, `onWheel` maths disappear.

**Delete unused inheritance** (smell 36): `extends EventTarget` and the `viewchange` dispatch (`:120-122`) have no listeners anywhere — remove both (or keep and add a real consumer; do not leave an unconsumed event).

**One coordinate mapper** (smell 1 + 16): `InputController#getGridCoords` (`input-controller.js:70-76`) becomes `this.viewport.gridCoords(e.clientX, e.clientY)`, so `clientPosToGridCoords` is called from one place.

**Fix the signature and the JSDoc** (`viewport.js:14-26`): `constructor(elements, maxZoom)` becomes `constructor({ canvasStack, pixelGrid, checkerboard }, { maxZoom })` with matching JSDoc, and `index.js:60` passes the limit explicitly.

**Self-check page (required at this step):** uncomment the `Camera` import and add section 7's camera checks — both zoom clamps and their return values (`true` on change, `false` when unchanged), `fit()` producing an integer zoom within `[minZoom, maxZoom]`, `gridCoords` at zoom 3 / 7 / 13 for all four rect corners, and `canvasStackTransform()` / `overlayTransform()` embedding identical `panX`, `panY` and `zoom` values.

**Done when:** wheel zoom clamps at the documented maximum; at odd zoom levels (3, 7, 13) the pixel grid and checkerboard stay exactly aligned to the canvas edges; `shift`+drag and right-button drag pan; drawing while zoomed lands on the intended pixel; `grep -rn "EventTarget" controller/` returns nothing; `dev/self-check.html` prints no FAIL line.

**Verification results:**

* `controller/camera.js` (99 lines) owns every view number: `zoom`, `panX`/`panY`, the document `width`/`height`, the four zoom constants that used to live in `viewport.js:5-12` (`MIN_ZOOM`, `DEFAULT_MAX_ZOOM = 64`, `WHEEL_ZOOM_FACTOR = 1.0015`, `INITIAL_ZOOM_FACTOR = 0.8`), plus `fit()`, `zoomBy()`, `setZoom()`, `panBy()`, `gridCoords()`, `canvasStackTransform()`, `overlayTransform()`, `sizePx()` and a private `#clamp`. It touches no DOM at all: its only import is `clientPosToGridCoords` from `../geometry.js`, so the pointer→cell arithmetic still exists in exactly one place (`grep -rn "clientPosToGridCoords" --include=*.js .` → the definition in `geometry.js` and this one call).
* `controller/viewport.js` (113 lines) keeps only DOM work: the three elements, one `Camera` (`this.camera`), the rendering thresholds that are not view state (`GRID_MIN_PIXEL_SIZE`, `CHECKER_MIN_TILE_SIZE`, `CHECKER_TILE_PIXEL_FACTOR`), the `panning` flag with its three pointer handlers, `getDrawingAreaClientBoundingRect()`, `applyTransform()` and the two now-private `#updatePixelGrid`/`#updateCheckerboard`. The canvas stack gets `camera.canvasStackTransform()`, the grid and the checkerboard both get `camera.overlayTransform()`, and both get sized from `camera.sizePx()` — smell 36's "two hand-written transform strings that must stay in sync" is now one source of pan/zoom.
* Inheritance and dead API removed: `Viewport extends EventTarget` + the `viewchange` `CustomEvent` (no listener existed anywhere) and `InputController extends EventTarget` (`grep -rn "EventTarget\|viewchange\|getZoom\|getGridCoords" --include=*.js .` → empty; the remaining `EventTarget` mentions in the tree are this document's prose).
* One coordinate mapper: `InputController`'s three handlers call `this.viewport.gridCoords(e.clientX, e.clientY)`; the private `#getGridCoords` and the page's `clientPosToGridCoords` import are gone, so a client point becomes a cell in exactly one place per event.
* Signature and JSDoc (smell 37): the malformed `constructor({...}, maxZoom = 64,)` becomes `constructor({canvasStack, pixelGrid, checkerboard}, {maxZoom = Camera.DEFAULT_MAX_ZOOM} = {})` with matching JSDoc, and `index.js:56` passes `{maxZoom: 64}` explicitly — the limit that was previously invisible to a caller passing `{maxZoom}`.
* `dev/self-check.html` **55 PASS / 0 FAIL** — 15 new `camera:` checks: both clamps and their return values (`setZoom(1000) → true, zoom === 64`, the same call again `→ false`, `setZoom(0.2) → minZoom`), `zoomBy` in both directions saturating without overshooting, `fit()` → the integer 15 for a 32×32 board in an 800×600 window (`Math.floor(min(800/32, 600/32) * INITIAL_ZOOM_FACTOR)`) and `minZoom` for a 1280×1280 one, `sizePx()` following the document size, `gridCoords` for all four rect corners at zoom 3, 7 and 13 (including the `-1` cell just outside the rect), identical `panX`/`panY` embedded in both transform strings, `scale(7)` with `224px` sizing, accumulating `panBy` and its no-op case, and the default limits.
* `dev/_app-probe.html` **76 PASS / 0 FAIL**, no console errors — 13 new rows (A11 plus A5) appended at the end of the run: wheel zoom saturates at the documented maximum (`zoom === 64`, `scale(64)`, board `2048px`) and at the minimum (`zoom === 1`, `scale(1)`, `32px`); the pixel grid is `display: none` under its 8px threshold and back above it; at the odd zoom the run lands on (≈8.15) the checkerboard and the canvas are the same rectangle sized `32 × zoom`, and the grid's lines sit on the canvas apart from its own hairline border; a stroke dragged past the right edge paints only cells `x ≥ 30` on row 5, never the next row (A5); a click at that zoom paints exactly cell `(16,16)`; `shift`-drag `(20, -6)` and a right-button drag `(9, 9)` move the drawing area by exactly that much with the overlays moving with it, and panning stops on `pointerup`.
* Deliberate probe shape: those rows run **last** and assert on `getBoundingClientRect()` rather than on CSS text, because Chrome re-serializes what the app wrote (`calc(50vw - 50% + 0px)` reads back as `calc(-50% + 0px + 50vw)`, `-6px` as `- 6px`, `scale(8.153331…)` is rounded, `width: 260.9065966496094px` as `260.907px`), and because `#pixel-grid` legitimately draws a `0.5px` border outside its cell area — its box is 1 CSS px larger than the canvas, so the grid is compared with a hairline tolerance while the borderless checkerboard must match the canvas exactly.

**Left as is on purpose / deviations:** the plan's snippet puts the document size in the `Camera` constructor and gives `fit()` window-sized defaults; `index.js` builds the `Viewport` at module scope, before Create says how big the document is (`viewport.init(width, height)` is what carries it today), so `fit(width, height, windowWidth = window.innerWidth, windowHeight = window.innerHeight)` takes the size and returns the zoom it chose — the constructor still accepts `width`/`height` (default 0), so the snippet's call style keeps working. `gridCoords` delegates to `geometry.js#clientPosToGridCoords` instead of re-inlining the two divisions, which keeps the mapping in one implementation and leaves the `geom:` checks in `dev/self-check.html` valid. `zoomBy` and `panBy` return booleans (`setZoom`'s is what the plan specifies): `Viewport.onWheel` skips `applyTransform()` when the zoom has saturated at a clamp, a repaint saving rather than a behaviour change, while `onPointerMove` repaints unconditionally so a `shift`-drag with zero movement still re-applies the shared transform exactly as before. `Viewport.getZoom`/`setZoom` are dropped rather than delegating to the camera — after the coordinate mapper moved, nothing outside `controller/` read them — and `viewport.camera.zoom` is the honest read; `applyTransform()` stays public because the plan lists it, even though it has no outside caller yet. `panning` stays in `Viewport`, since whether a drag pans is a DOM fact (which button is down, whether `shift` is held, whether the press is inside the drawing area) and the camera only knows how far to move. The three checker/grid thresholds stay in `viewport.js` (they decide when CSS degenerates, not what the view holds). `ROADMAP.md` and `CHANGELOG.md` are untouched at this step — the plan defers that sweep to S14 — and `ARCHITECTURE.md` does not exist yet, so the camera/viewport boundary is documented here only.

---

### S13 — Palette: selection in JS, one shared routine, no layout thrash

**Rework `bottom-bar/color-palette.js`** (keep the DOM swatch buttons — that is the product's UI, not an accident):

1. **Selection state in fields, classes derived:** `this.primary` / `this.secondary` hold `{ swatch, color }`; a single private `#select('primary' | 'secondary', swatch)` performs the four class operations that are duplicated today (`:48-66` and `:69-87`), and the listeners become `#select('primary', swatch)` / `#select('secondary', swatch)`.
2. **Delete the empty stub** `makeActivePrimary()` (`:34-36`).
3. **Explicit insertion policy** instead of `if (append \|\| this.colors.length < 1)` (`:96`, always true): `addColor(color, { at: 'start' })` for the `+` button (today's behaviour: new swatch goes right after the add button) and `{ at: 'end' }` for palette construction. Replace `children[1]` with `this.#firstSwatch()` (`smell 32`).
4. **No aliasing** (smell 41): `this.colors = [...colors];` in the constructor so `index.js:47`'s array is not mutated behind its back, and `setPrimaryColor()` updates both the field and `this.colors`.
5. **Cache the parsed colour:** store `sixBitHexTo0xColor(color)` once in the selection record so `getPrimaryColor()` / `getSecondaryColor()` (`:146-156`) stop re-parsing on every pointer event.
6. **Drop `animateParentWidthDuring()`** (`:114-144`): the swatch pop-in already comes from the `swatch-enter` class (`:42`, removed on the next frame at `:108`). Delete the inline-width dance and let `.bottom-bar`'s existing CSS width transition handle it. If a width animation is still wanted, implement it in CSS (grid/flex + `transition`), never by writing `el.style.width`.
7. **Consistent export style** (smell 35): the module already exports the class and `index.js:62` constructs it — keep that, and move listener registration from the constructor into `init()` called from `index.js`'s boot.


**Verified:**
* `bottom-bar/color-palette.js` (179 lines) keeps the roles in `this.primary` / `this.secondary` records `{swatch, hex, color}`, and one private `#select(role, swatch)` (`:82-93`) carries the swap rule both handlers used to duplicate; `#syncClasses()` (`:97-102`) derives `.active-primary` / `.active-secondary` from those two fields, so the classes can no longer accumulate.
* Deleted, and pinned by a check (`palette: the width animation and the empty stub are gone from the API`): `makeActivePrimary()`, `animateParentWidthDuring()`, `createColorPaletteElements()`, `createColorSwatch()`, `createAddSwatchButton()` and the `if (append || this.colors.length < 1)` test (`grep -rn "makeActivePrimary\\|animateParentWidthDuring\\|transitionend\\|scrollWidth\\|offsetWidth" --include=*.js .` → the only `offsetWidth` left in the tree is the context menu's, which S16 owns).
* Positional coupling gone: `#swatchElements()` selects `.button-swatch:not(.button-add-item)` and `#firstSwatch()` replaces `children[1]`; `addColor(hex, {at: 'start'})` is the `+` button's policy and `{at: 'end', animate: false}` is construction (`:50-54`), and `this.colors` is spliced at the same index the swatch is inserted, so the array and the row cannot diverge.
* Smell 41 gone: `this.colors = [...colors]` (`:20`), the parse is cached in the record (`:118`), `getPrimaryColor()` / `getSecondaryColor()` read that cache, and `setPrimaryColor(hex)` (`:70-76`) moves record + element + array together. `init()` (`:32-44`, guarded by `#built`) does the DOM and listener work the constructor used to do; `index.js:60-63` constructs and calls it.
* `dev/self-check.html` **73 PASS / 0 FAIL** — 18 new `palette:` checks driving a detached `.bottom-bar`: init builds one swatch per colour with the `+` button first, the first swatch is the default primary and no secondary exists, `colors` is a copy rather than the caller's array, LMB sets the primary and RMB the secondary, both swap directions mirror each other, re-selecting doubles no class, `setPrimaryColor` moves record + element + array together, a non-hex argument throws a `TypeError`, `at: 'start'` inserts after the `+` button, the pop-in class is present synchronously and cleared by the captured frame callback while the bar keeps no inline `width`, and a second `init()` builds nothing a second time.
* `dev/_app-probe.html` **88 PASS / 0 FAIL**, no console errors — 12 new `A12` rows (A2, A4, A12): the pixel readback at the clicked cell holds the selected swatch's RGB at alpha 255, right-click sets one secondary without disturbing the primary, left-clicking the secondary swaps the two, right-clicking the primary mirrors it, re-selecting the same swatch doubles no class, the `+` button adds one swatch at the start of the row (never before the button itself), the new colour can be drawn with immediately (pixel readback again), and the newest colour stays leftmost after a second press.
* `dev/_s7-probe.html` **25 PASS / 0 FAIL**; `node --check bottom-bar/color-palette.js index.js` passes.

**Left as is on purpose / deviations:** the plan's item 6 expects `.bottom-bar`'s `transition: width 600ms ease` (`styles.css:418`) to take over the resize, and that rule was left untouched — but CSS cannot animate `auto → auto` widths, so the bar now resizes instantly while the swatch pop-in keeps animating; nothing writes an inline width any more and no per-swatch forced reflow remains, which is the part smell 33 called out (the stuck `transitionend`-cleared width and the reflows). `setPrimaryColor` now requires a hex string and throws a `TypeError` otherwise: `eyedropper-tool.js:12` passes a `layer.getPixel()` integer, but that tool is unreachable — `index.js:39-41` registers only pencil and eraser, and the `eyedropper` button stays inert under S8's rules — and the old code stored that number in `dataset.color` and handed tools a nonsense colour, so nothing that worked got worse; when S15 grows the eyedropper it must convert with `intToSixBitHex` and decide what an erased pixel means. `init()` is called at module scope from `index.js`, next to `downloadPanel.init()`, rather than from the Create handler, because neither the bar nor the colour list depends on Create. `primary` / `secondary` replaced `activePrimary` / `activeSecondary` (no code outside the module read them — `grep -rn "activePrimary\\|activeSecondary" --include=*.js .` empty) and now hold records instead of elements, with `#records` a private `Map` from element to record. The probes capture `requestAnimationFrame` and run the queued callback by hand (`palette:` and `A12:` rows): the palette is the only rAF user in the app, and headless Chrome under `--virtual-time-budget` does not reliably paint a frame — an `await` on rAF inside the iframe stalled every later row of `dev/_app-probe.html`. `getSecondaryColor()` still has no caller (the eraser paints `ERASED_SENTINEL` since S7); it stays because right-button selection is product behaviour (A12) and S15's tools read it. The self-check page is not listed as required at S13, but the `palette:` rows were added anyway: selection is plain state now, which is exactly what a fresh session needs to be able to drive without a mouse.
**Done when:** LMB picks primary (swapping if it was secondary); RMB picks secondary (mirrored); `+` adds a swatch at the left end with the pop-in animation and no stuck inline `width`; drawing immediately uses the newly selected colour; selecting a swatch, saving, and re-selecting behave the same as before this step.
---

### S14 — Consolidate CSS and docs

**CSS (`styles.css`, 591 lines)**

| Merge | Current | Action |
|---|---|---|
| `.top-bar` (`117-134`) vs `.bottom-bar` (`519-536`) | 8 identical properties, ~400 lines apart | One rule with both selectors, plus a `.bottom-bar`-only override for what actually differs |
| `.button-primary` (`500`) vs `.button-secondary` (`509`) | identical except colour | Shared selector list + two colour rules |
| `.context-top-left` / `-top-right` / `-bottom-left` / `-bottom-right` | repeat `position`, `z-index`, `padding`, `gap` | One shared rule (add a `context-anchor` class in `index.html`) or a selector list; keep only edge offsets per rule |
| `.left-bar` (`162`, `175`) | split across two rules | Merge into one rule |
| `.icon-tool` (`328`, `356`) | duplicate selector | Merge, or delete if the class is unused after S2 |
| Dead rules | `h1`, `h2`, `.inline-setup*`, `.bg-label`, `.panel-color label`, `.panel-preview`, `.preview-viewport*`, `.panel-row`, `.modal-default-row input[type="checkbox"]`, `.custom-menu .menu-item.disabled` | Removed in S2; sweep for leftovers here |

**Missing state rules to add** (smell 38, plus the panels from S8/S9): `.button-layer.locked` (added in S2), and confirm `.button-layer.active`, `.button-tool.active`, `.button-swatch.active-primary` / `.active-secondary` and `.swatch-enter` still match the class names the JS writes.

**Docs**

- `ROADMAP.md`: mark `[x] Decouple input handling from index.js` once S8/S9 land; add the deliberately open items created by S2 (`Wire Clear button…`, `Arrow-key panning (use e.code)`, `Optional document-preview panel`).
- `CHANGELOG.md` under `## [Unreleased]`: add `### Changed` lines for the module extractions (tool panel, layers panel, download panel, history, camera) and `### Fixed` lines for the S3/S5 fixes (bounds guard, click-without-move painting, undo across deleted layers, export URL cleanup).
- New `ARCHITECTURE.md`: the module graph from section 2, the ownership rules (panels own DOM; domain classes receive elements; `LayerModel` owns pixel storage; `stagedIdx` is the staging authority; `commit()` marks the model dirty; colours are `0xRRGGBBAA`), and the acceptance checklist from section 7.

**Verified:**

* `styles.css` 471 -> 428 lines, 49 rules, braces balanced, and a headless read of
  `document.styleSheets` shows 0 duplicated selectors.
* Merged: `.top-bar` + `.bottom-bar` (one 13-property rule + two edge rules),
  `.button-primary` + `.button-secondary` (one box rule + two colour rules), the three real
  `.context-*` classes (one anchor rule + three two-property rules), the split `.left-bar`
  rules, and the duplicated `/* bottom bar */ .bottom-bar`.
* Deleted dead rules and properties: `.panel`, `.label-primary`,
  `.inline-setup input[type="number"]`, and `--text-tertiary`, `--border-radius-lg`,
  `--shadow-sm`, `--shadow-xl`, `--preview-w`, `--preview-h`, `--scroll-thumb`,
  `--scroll-thumb-hover`, `--scroll-track`.
* Added the state rules JS writes but CSS never had: `.button-layer.active.locked` (a locked
  layer must stay dimmed even while active, because S9 keeps the active marker),
  `.button-layer:focus-visible` (`.button-layer` clears the outline) and
  `.button-primary.disabled, .button-secondary.disabled` (`index.html:23` marks Clear disabled).
* Every class the JS writes now resolves to a rule, and no rule is left whose class JS stopped
  writing - both checked mechanically by the probe.
* `dev/_app-probe.html` gained 14 `CSS:` rows that read the real stylesheet and computed styles
  inside the iframe: no duplicate selector; the state classes have rules; the dead rules and
  variables are gone; the setup bar and the palette bar share one box model and differ only by
  edge; neither animates a width; `.left-bar` kept its merged rule; the three context groups
  share one anchor rule; the inert Clear button is dimmed with `not-allowed`; a locked layer
  dims (also when active) without losing size; `.hidden` still beats
  `.panel-layers-list`; `.swatch-enter` and the selection ring come from classes, not inline
  styles.
* Probes after the step: `dev/self-check.html` 73 PASS / 0 FAIL, `dev/_s7-probe.html` 25 PASS
  / 0 FAIL, `dev/_app-probe.html` 102 PASS / 0 FAIL, no console errors.
* `ROADMAP.md` (39 lines) moved the three lines the refactor closed into a Done section and
  lists the real product gaps; `CHANGELOG.md` gained `### Changed` and `### Fixed (this refactor)`
  under `## [Unreleased]`; new `ARCHITECTURE.md` (125 lines) records the boot sequence, the
  module map, the ownership rules, the S13 palette state model, the class<->CSS pairing table
  and the verification commands.

**Left as is on purpose / deviations:**

* The plan suggested a `context-anchor` class; unnecessary - the shared rule lists the three
  `.context-*` selectors `index.html` actually uses, so no markup changed. `.context-top-right`
  existed only as a CSS selector with no element, and was deleted.
* The plan expected `.bottom-bar`'s `transition: width 600ms ease` to take over the resize after
  `animateParentWidthDuring()` went away. It cannot: the width never changes and CSS does not
  animate an `auto` width, so both width transitions were deleted. The pop-in animation comes from
  `.swatch-enter` on the child, which does animate.
* The plan's dead-rule list (`h1`, `h2`, `.bg-label`, `.panel-color label`, `.panel-preview`,
  `.preview-viewport*`, `.panel-row`, `.inline-setup input[type="checkbox"]`) and the duplicate
  `.icon-tool` pair were already removed by S2 - only the entries above were still present.
* Correction to the S2 ledger: it claims the `#pixel-grid::-webkit-scrollbar*` rules and the
  `--scroll-*` variables were kept, but `git show f926bf2` (S2) deleted them. Same for
  `#download-button`, which had no element. Recorded so the ledger is not trusted on that point.
* `label` and `.label-secondary` were folded into one rule; `.label-primary` had no element in
  `index.html` and was deleted.
* No visual properties were retuned: every merged rule carries the declarations the two old
  rules repeated verbatim, so the only intended visual deltas are the three new state rules.

**Done when:** `styles.css` has no duplicate selectors, and `ROADMAP.md`, `CHANGELOG.md`, `ARCHITECTURE.md` describe the tree as it now is.

---

## 7. Acceptance checklist (manual, browser-only)

Serve once: `cd /Users/sampo/WebstormProjects/pixxle && python3 -m http.server 8000`, open `http://localhost:8000/` (append `?debug=1` for render-iteration logging).

| ID | Scenario | Expected |
|---|---|---|
| A1 | Boot: open the page, press **Create** (default 32×32) | Setup modal hides; canvas stack, pixel grid, checkerboard, palette (10 swatches), tool bar with exactly one active button, and one layer button labelled `1` appear; no console errors |
| A2 | Pencil, size 1: single click, no drag | A pixel is visible immediately (this only becomes true at S5 — before S5 record it as a known defect) |
| A3 | Pencil, size 5, square then circle | Shapes are centred on the cursor; hover movement shows a live preview that is not committed until release |
| A4 | Eraser over a drawn pixel | Pixel becomes transparent (checkerboard visible), never white |
| A5 | Drag a stroke off every canvas edge | No pixels appear at the opposite edge or in the next row (S3.2 guard) |
| A6 | Draw a stroke → `z` → `z` → `y` → `y` | Artwork returns exactly to the pre-undo state |
| A7 | Draw on layer 2 → add layer → delete layer 2 → `z` | No `TypeError`; undo does nothing harmful |
| A8 | Layer panel: add, select, click a `.locked` layer, delete the last layer | Add/select repaint the list; the locked layer is visibly dimmed and unclickable; deleting the last layer clears it instead of removing it |
| A9 | Right-click a layer button and choose **Delete Layer**; also right-click then click elsewhere | Menu appears beside the button, flips side near the viewport edge, closes on outside click |
| A10 | **Save** → type a name → **Download**; then **Save** → **Cancel** | PNG named `<name>.png` downloads (`untitled.png` when empty); Cancel hides the form and restores drawing input |
| A11 | Wheel-zoom to the clamp, then to 3, 7, 13; shift-drag and right-drag pan | Zoom stops at the configured maximum; grid and checkerboard stay glued to the canvas; drawing lands on the intended pixel at every zoom |
| A12 | Palette: left-click one swatch, right-click another, press `+` | Primary/secondary swap correctly; the new swatch can be drawn with immediately; no stuck inline width on the bar |
| A13 | Whole pass with `?debug=1` | "render ran for N iterations" stays small for normal strokes; no console errors or warnings at any point |

**Rows to re-run per step:** S2 → all rows (behaviour must be unchanged); S3 → A5, A7, A10; S4 → A2, A3, A4, A6, A10; S5 → A2, A6, A13; S6 → A6, A7; S7 → A2, A3, A4; S8 → A1, A3; S9 → A8, A9; S10 → A10; S11 → A1, A9, A13; S12 → A5, A11; S13 → A2, A4, A12; S14 → visual spot-check of A1, A8, A12.

**`dev/self-check.html` — required at S6, S7, S11 and S12.** The manual rows above prove the *product*; this page proves the *pure* parts, and unlike a browser session it produces text a fresh agent can read back and compare. Plain HTML + JS that imports the real modules, prints one line per check, no runner, no dependencies, and `index.html` never imports it. Open it at `http://localhost:8000/dev/self-check.html`.

| Step | Module made pure | Checks to add in that step's commit |
|---|---|---|
| S6 | `workspace/history.js` (`History`) | `undoEntry()` on an empty stack returns `null`; after three `record()` calls the first `undoEntry()` is the newest entry; `redoEntry()` mirrors it back to the same order; `dropEntriesFor(2)` removes that layer's entries from both sides and leaves `pointer` consistent (one `undoEntry()` afterwards must return the entry below the removed ones); 101 `record()` calls leave `entries.length === 100` |
| S7 | `shapePixels` / `squarePixels` / `circlePixels` (become `shapes.js` at S11) | `squarePixels(3, 3, c, 5).length === 25` and it spans x/y 1..5; `circlePixels(3, 3, c, 5).length === 13` and is symmetric about `(3, 3)`; `shapePixels(3, 3, c, 'circle', 5)` equals `circlePixels(...)`, `'square'` equals `squarePixels(...)`, an unknown shape returns exactly one pixel |
| S11 | `color.js` | `sixBitHexTo0xColor('#ff0000') === 0xff0000ff`; `intToSixBitHex(0xff0000ff) === '#ff0000'`; malformed input returns `0xff` (`parseInt` yields `NaN`, coerced by `<< 8`) — pin the behaviour, do not "fix" it here; and pin the known non-round-trip: `sixBitHexTo0xColor('#ffffff') === 0xffffffff`, which is **not** `ERASED_SENTINEL` (`0xffffff00`) — the reason `intToSixBitHex` is the only safe way to print that sentinel |
| S12 | `controller/camera.js` (`Camera`) | `setZoom(1000)` returns `true` and leaves `zoom === maxZoom`; the same call again returns `false`; `setZoom(0.2)` clamps to `minZoom`; `fit()` respects `initialFactor` and never returns a fractional zoom; `gridCoords` at zoom 3, 7, 13 maps a client point inside the rect to the expected cell for every corner; `canvasStackTransform()` and `overlayTransform()` embed identical `panX/panY/zoom` values |
| S13 | `bottom-bar/color-palette.js` (`ColorPalette`, driven on a detached `.bottom-bar`) | init builds one swatch per colour with the `+` button first; the first swatch is the default primary and no secondary exists; `colors` is a copy of the caller's array, not its alias; LMB sets primary, RMB sets secondary, picking the swatch that holds the other role swaps both roles and both classes, and re-selecting the same swatch doubles nothing; `addColor(hex, {at:'start'})` lands right after the `+` button, never before it, and `colors` matches the visible row; the pop-in class is present synchronously, cleared by the captured frame callback, and the bar keeps no inline `width`; `setPrimaryColor` moves record, element and `colors` together and rejects a non-string with a `TypeError` |

Scaffold — keep this shape and add rows as the steps land:

```html
<!doctype html>
<meta charset=utf-8>
<title>pixxle self-check</title>
<script type=module>
import {History} from '../workspace/history.js';
import {shapePixels} from '../utils.js';            // '../shapes.js' after S11
import {sixBitHexTo0xColor, intToSixBitHex} from '../utils.js';
// import {Camera} from '../controller/camera.js';  // after S12

function check(name, ok, got) {
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}` + (ok ? '' : `  got ${got}`));
}

const h = new History();
check('empty undo is null', h.undoEntry() === null, h.undoEntry());
h.record({ layerId: 1, delta: 'a' });
h.record({ layerId: 2, delta: 'b' });
check('undo newest first', h.undoEntry().delta === 'b', h.undoEntry());

const px = squarePixelsViaShape();
function squarePixelsViaShape() {
    return shapePixels(3, 3, 0xff0000ff, 'square', 5);
}
check('square size 5 area', px.length === 25, px.length);
check('hex round-trip', intToSixBitHex(sixBitHexTo0xColor('#ff0000')) === '#ff0000',
    intToSixBitHex(sixBitHexTo0xColor('#ff0000')));
</script>
```

A check that can only be judged by looking at rendered pixels belongs in the manual rows above, not on this page.

## 8. Forbidden actions

- Installing anything: no `npm`, `npx` or `node` usage, no `node_modules`, no lockfile, and no edits to `package.json` (its `"test": "echo \"Error: no test specified\" && exit 1"` stays as-is).
- Adding ESLint, Prettier, EditorConfig, TypeScript config, a bundler, a test framework or CI. `dev/self-check.html` is not a test framework: it has no runner, no dependencies, no CLI and no script entry in `package.json`, and it is never referenced from `index.html`. If it ever gains any of those, it has crossed this line.
- Renaming the public classes (`Workspace`, `Layer`, `LayerModel`, `LayerRenderer`, `Viewport`, `InputController`, `ToolManager`) outside the step that owns the change.
- Replacing the DOM swatch/layer/tool buttons with canvas-drawn UI: the product's UI is HTML; only its ownership changes.
- Collapsing the staging/commit model into immediate mode: staging is a designed feature (hover preview + one history entry per stroke).
- Bulk reformatting, quote-style changes, or comment removal outside the touched region.
- Mixing a deletion step (S2) with a behaviour change (S3/S5) in one commit.
- Reverting an accepted step: if a step fails its checklist, `git checkout --` only that step's files and retry.

## 9. Where to stop

- **S1-S6** remove the landmines: dead code, the truthiness bounds guard, the duplicated dirty model, and the history hacks. After S6 each concern lives in one file.
- **S7-S9** finish the ROADMAP's open item: tools share a base, and neither the tool UI nor the layer UI lives in `index.js`. This is the point of maximum return.
- **S10-S14** are polish — cleaner boundaries (download, camera, palette) and honest docs. They can be deferred without ever revisiting S1-S9.

If only a subset is wanted, run **S2 → S3 → S5 → S6 → S9** and stop: dead code gone, bugs fixed, dirty tracking correct, history isolated, panels extracted — roughly 40% of the total diff and most of the benefit.
