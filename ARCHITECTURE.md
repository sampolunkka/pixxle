# Architecture

Plain HTML + CSS + ES modules. `index.html` supplies the DOM, `styles.css` the chrome, and every
behaviour lives in a module that receives the elements it owns. No build step, no dependencies,
no runtime outside a browser (no Node, no package installation).

## Boot sequence

`index.js` is the only module that queries the document; everything else receives elements.

1. **Module level** (`index.js:14-76`): the elements are looked up, then
   `Viewport`, `Workspace`, `ColorPalette`, `ToolManager`, `ToolPanel`, `InputController`,
   `ContextMenu`, `LayersPanel` and `DownloadPanel` are constructed. The palette is built here
   and `colorPalette.init()` runs immediately, because the bar and its colours do not depend on
   the document size; `downloadPanel.init()` wires the save flow for the same reason.
2. **On `submit` of `#setup`** (`index.js:83`), behind the `started` guard:
   `workspace.init(w, h, [foregroundCanvas])`, `viewport.init(w, h)`,
   `toolManager.init(toolsMap, {defaultName: 'pencil', ...})`, `toolPanel.init()`,
   `layersPanel.init()`, `inputController.init()`, then the panels are un-hidden.

The form node stays live after setup, so every `init()` in the tree is idempotent: a second submit
must not register a second set of listeners or a second palette.

## Module map

| Layer | Modules | Role |
|---|---|---|
| Bootstrap | `index.js`, `index.html`, `styles.css` | element lookups, construction order, the two forms |
| Document data | `workspace/workspace.js`, `layer.js`, `layer-model.js`, `layer-renderer.js`, `history.js` | layers, `Uint32Array` pixels, staged preview overlay, dirty-set rendering, undo/redo |
| Layer UI | `workspace/layers-panel.js` | the layer buttons, selecting, the Delete Layer menu, repaint on change |
| View | `controller/camera.js`, `controller/viewport.js` | zoom/pan numbers -> canvas stack, pixel grid and checkerboard CSS |
| Input | `controller/input-controller.js`, `toolbox/tool-manager.js`, `toolbox/tool-panel.js` | window events -> active tool handlers; top-bar buttons, size and shape inputs |
| Tools | `toolbox/tool.js`, `paint-tool.js`, `pencil-tool.js`, `eraser-tool.js`, `eyedropper-tool.js` | the stroke template, colour choice, hover preview, release-and-commit |
| Colour state | `bottom-bar/color-palette.js`, `color.js`, `const.js` | swatches, primary/secondary selection, hex <-> `0xRRGGBBAA`, sentinels |
| Shared maths | `geometry.js`, `shapes.js` | canvas hit test, pointer -> cell, Bresenham walk, square/circle stamps |
| Popups | `context-menu/custom-context-menu.js`, `download-panel.js` | the anchored menu, the save/download modal |
| Logging | `debug.js` | `Debug.log`, silent unless the page was opened with `?debug=1` |
| Dev-only | `dev/self-check.html`, `dev/_app-probe.html`, `dev/_s7-probe.html`, `dev/run-probes.sh` | verification harness, committed but never imported by `index.html` |

## Ownership rules

1. **A UI module owns its DOM.** `ToolPanel` owns the tool buttons and the size/shape inputs,
   `LayersPanel` owns `#layers-list`, `ColorPalette` owns `.bottom-bar`, `DownloadPanel` owns
   `#download-form`. They create elements, write state classes and never let `index.js` follow up.
2. **Domain classes receive elements, they do not look them up.** `ContextMenu` gets its element
   in the constructor; `ColorPalette` gets the bar; `Viewport` gets the three drawing-area elements.
3. **`Workspace` is the only writer of layer state** (add/select/remove/clear), and `onLayersChanged`
   - assigned by `LayersPanel` in its constructor (`layers-panel.js:13`) - is the single repaint trigger.
4. **`LayerModel` owns pixel storage** (`Uint32Array` plus the dirty set). `Layer` and
   `LayerRenderer` read and write pixels only through it, so bounds checks live in one place
   (`layer-model.js:50-65` `setPixel`/`getPixel`).
5. **`Layer.stagedIdx` is the staging authority.** `stage()` writes the `overlay` model and records
   the cell index; `commit()` turns those indices into a `{before, after}` delta; `clearStaged()` is
   the only way to discard a preview. `LayerRenderer.render()` unions `model.dirtyPixels` with
   `stagedIdx`, which is why one dirty channel is enough.
6. **`commit()` marks the model dirty and `Workspace.commit()` records the delta in history**
   (`workspace.js:93-106`). Nothing else may write committed pixels.
7. **Colours are `0xRRGGBBAA` uint32s.** `sixBitHexTo0xColor('#ff0000')` -> `0xff0000ff`;
   `intToSixBitHex` is the only safe way to print a colour, because the round-trip is not lossless:
   `'#ffffff'` -> `0xffffffff`, which is *not* `ERASED_SENTINEL` (`0xffffff00`). Both alpha-0 sentinels
   render as a cleared pixel.
8. **`Camera` owns view numbers, `Viewport` owns CSS.** Zoom clamps (`Camera.setZoom`,
   `maxZoom: 64` passed by `index.js:58`), pan and the pointer -> cell mapping are DOM-free;
   `canvasStackTransform()` and `overlayTransform()` are the only place the transform strings are
   built, so the canvas stack, the pixel grid and the checkerboard cannot drift apart.
9. **Selection state lives in JS and CSS classes are derived from it** (S13 for the palette, S8 for
   tools): `ToolPanel.syncActiveClass()` toggles `.active` from `ToolManager.activeToolName`, and
   `ColorPalette.#syncClasses()` toggles `.active-primary` / `.active-secondary` from its own records.
   No code reads a class back as the source of truth.
10. **Logging goes through `Debug.log`**, which is silent unless `?debug=1` is in the URL.

## Palette state model (S13)

`ColorPalette` keeps one record per colour:

```js
{ hex: '#ff6b6b', color: 0xff6b6bff, swatch: <button> }
```

* `colors` is copied in the constructor (`colors.slice()`), so the caller's array is never mutated
  and stays aligned with the visible swatches after `addColor(hex, {at: 'start' | 'end'})`.
* `#select(role, swatch)` is the only place a press is interpreted: LMB sets primary, RMB sets
  secondary, and picking the swatch that already holds the other role swaps both roles. `setPrimaryColor`
  (used by `EyedropperTool`) routes through `#select`, so record, element and `colors` move together.
* `#syncClasses()` re-derives `.active-primary` / `.active-secondary` from that state, which is why
  re-selecting the same swatch cannot accumulate rings and why a swap leaves exactly one of each.
* `addColor` adds the pop-in class `.swatch-enter` and clears it on the next frame; no inline `width`
  is written on the bar any more, and the parent no longer animates its own width.

## State classes and the CSS that must match them

| Written by | Class | CSS rule |
|---|---|---|
| `layers-panel.js:94` | `.button-layer` + `.active` / `.locked` | `.button-layer.active`, `.button-layer.locked`, `.button-layer.active.locked`, `.button-layer:focus-visible` |
| `tool-panel.js:36` | `.active` on a `.button-tool` | `.button-tool.active` |
| `index.html:37-51` | `.disabled` on unused tools | `.button-tool.disabled` |
| `color-palette.js:99-100` | `.active-primary` / `.active-secondary` | `.button-swatch.active-primary`, `.button-swatch.active-secondary` |
| `color-palette.js:112-113` | `.swatch-enter` | `.swatch-enter` (cleared on the next frame) |
| `index.html:23` | `.disabled` on `#clear-button` | `.button-primary.disabled` |
| every panel module | `.hidden` | `.hidden { display: none !important; }` |

A class written by JS with no matching rule is a bug (that is smell 38); a rule whose class JS no
longer writes is dead weight (smell 39, swept in S14).

## How to verify

Serve once, then run the harness:

```bash
cd /Users/sampo/WebstormProjects/pixxle && python3 -m http.server 8000   # manual browsing
sh dev/run-probes.sh dev/self-check.html dev/_s7-probe.html dev/_app-probe.html
```

| Page | Proves | Expected |
|---|---|---|
| `dev/self-check.html` | the pure logic: `History`, `LayerModel` bounds and dirty sets, `Camera` clamping and transforms, the shape stamps, colour conversion | **73 lines, all `PASS`** |
| `dev/_s7-probe.html` | a real canvas + `LayerModel` + `LayerRenderer` in an iframe | **25 lines, all `PASS`** |
| `dev/_app-probe.html` | the real `index.html`: A1 boot, A2 clicks paint, A3 hover preview, A4 eraser, A5 edge clamp, A6 undo/redo, A8/A9 layers and menu, A10 undo across deleted layers, A11 zoom/pan/grid, A12 palette, plus 14 `CSS:` rows on the consolidated stylesheet | **102 lines, all `PASS`** |

Pointer events, context menus, form submits and file downloads cannot be driven by text: they need
the manual pass in section 7 of `REFACTORING.md` (scenarios A1-A13) with `python3 -m http.server 8000`
and `http://localhost:8000/?debug=1`.

The `dev/` pages are committed like any other source file, but `index.html` never imports them,
so the shipped app never loads them; `REFACTORING.md` section 1 is the place that pins what each
page proves and how many `PASS` rows it must print.
