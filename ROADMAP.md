# Roadmap

Structural work lives in [REFACTORING.md](REFACTORING.md): steps S1-S14 are all shipped.
Everything below is product work. Items the refactor deliberately left unfinished are
listed here, so this file describes the tree as it is.

## Done

### Input handling is its own module (was: Decouple input handling from index.js)
`controller/input-controller.js` maps window `pointer*` / `wheel` / `keydown` events onto
`ToolManager` and `Viewport`; `index.js` registers no window listeners at all (S5, S12).

### Layer UI is its own module (was: Decouple layer UI from index.js)
`workspace/layers-panel.js` builds the list, selects layers, deletes them and repaints
itself when `Workspace` reports a change (S9).

### Window panning and zooming (was: InputController: add window panning and zooming support)
Wheel zoom goes through `Camera.zoomBy` clamped to 64; shift-drag and right-button drag pan;
the pixel grid and the checkerboard are rebuilt from the same numbers as the canvas stack (S12).

### Context menu support (was: InputController: add context menu support)
Right-clicking a layer button opens `ContextMenu` beside it, flipping sides near the viewport
edge (S9); `ContextMenu` owns the `contextmenu` contract instead of `index.js` (S11).
Not covered: a menu for tools or colours.

## TODO

- [ ] Wire Clear button to active-layer clear - `Layer.clear()` exists but nothing calls it;
      `#clear-button` (index.html:23) only carries the `disabled` class
- [ ] Arrow-key panning (use `e.code`, not `keyCode`)
- [ ] Lock / hide UI - `layers-panel.js:94` writes `.locked` and styles.css dims it, but no
      control sets `Layer.locked`; `Layer.visible` is never read
- [ ] Eyedropper tool in the toolbar - `toolbox/eyedropper-tool.js` exists and
      `ColorPalette.setPrimaryColor` (added in S13) is its hook; the `eyedropper` button
      stays `disabled` in index.html:49
- [ ] Optional document-preview panel (preview window) - the orphan module was deleted in
      S1; rebuilding it is a feature, not a refactor
- [ ] Remember the palette and the active layer between sessions
- [ ] Tiles / isometric grid (the `TODO` in `controller/viewport.js:32`)
