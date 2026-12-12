# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- New toolbar design
- Project structure and initial files
- Custom context menu for layers list
- Checkerboard background for drawing area
- Handle input in input-controller
- Handle workspace view in viewport
- Undo/redo functionality

### Changed
- Make workspace, toolManager singletons
- Make layers list follow canvas edge
- Remove singleton pattern from toolManager and workspace

### Fixed
- First render slowness
- Draw stopping before canvas edge when going outside the canvas
- Hover not starting after submit when cursor is on canvas

### Changed
- Undo/redo lives in `workspace/history.js` with a 100-entry cap and per-layer dropping (S6)
- Every paint tool now extends `toolbox/paint-tool.js`; tool size and shape are remembered per tool instance (S7)
- The tool buttons, size/shape inputs, the layer list, the save/download modal and the context menu are built and wired by their own modules (`toolbox/tool-panel.js`, `workspace/layers-panel.js`, `download-panel.js`) instead of by `index.js` (S8, S9, S10)
- Zoom, pan and the pointer-to-cell maths live in `controller/camera.js`; `controller/viewport.js` only turns those numbers into CSS (S12)
- `utils.js` is split into `geometry.js`, `shapes.js` and `color.js`, and `ContextMenu` is a class that receives its element (S11); the orphaned `preview-window.js` is gone (S1)
- Palette selection is JavaScript state: each swatch record keeps its hex and parsed colour, `.active-primary` / `.active-secondary` are derived from that state, and the bar no longer carries an inline width (S13)
- Duplicated CSS is merged (one rule for both bars, one for both panel buttons, one for the three context groups), dead rules and custom properties are deleted, and the missing state rules `.button-layer.active.locked`, `.button-layer:focus-visible` and `.button-primary.disabled` are added (S14)
- New `ARCHITECTURE.md`; `ROADMAP.md` rewritten to list only product work that is still open

### Fixed (this refactor)
- Pointer coordinates are bounded by the canvas, so a stroke dragged past an edge no longer reappears at the start of the next row (S3)
- A single click paints: a tool stamps on press instead of waiting for the first move (S7)
- `z` / `y` no longer throw after a layer is deleted; entries of a removed layer are dropped from both stacks (S3, S6)
- One dirty channel drives repaints, so a single cell paints instead of the whole surface (S2, S5)
- The download revokes its object URL once the file is handed over and reuses one offscreen canvas (S3.5, now in `download-panel.js`)
- Zoom cannot pass the documented maximum, and the canvas stack, pixel grid and checkerboard share one transform (S12)
- The palette bar no longer animates a width it never changes (S13)