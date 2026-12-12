import {MouseButton} from "../const.js";

export class InputController {
    constructor(toolManager, viewport, workspace) {
        this.toolManager = toolManager;
        this.viewport = viewport;
        this.workspace = workspace;

        this.disableInput = false;
        this.wired = false;
    }

    init() {
        if (this.wired) return; // one set of window listeners, whatever re-runs setup
        window.addEventListener('pointerdown', e => this.onPointerDown(e));
        window.addEventListener('pointermove', e => this.onPointerMove(e));
        window.addEventListener('pointerup', e => this.onPointerUp(e));
        window.addEventListener('wheel', e => this.onWheel(e), {passive: false});
        window.addEventListener('keydown', e => this.onKeyDown(e));
        window.addEventListener("contextmenu",e => e.preventDefault(), false);
    }

    onPointerDown(e) {
        if (this.disableInput) return;
        switch (e.button) {
            case MouseButton.LEFT : this.toolManager.onPointerDown(e, this.viewport.gridCoords(e.clientX, e.clientY)); break;
            case MouseButton.RIGHT : this.viewport.onPointerDown(e); break;
        }
    }

    onPointerMove(e) {
        if (this.disableInput) return;
        this.viewport.onPointerMove(e);
        this.toolManager.onPointerMove(e, this.viewport.gridCoords(e.clientX, e.clientY));
    }

    onPointerUp(e) {
        if (this.disableInput) return;
        switch (e.button) {
            case MouseButton.LEFT : this.toolManager.onPointerUp(e, this.viewport.gridCoords(e.clientX, e.clientY)); break;
            case MouseButton.RIGHT : this.viewport.onPointerUp(e); break;
        }
    }

    onWheel(e) {
        if (this.disableInput) return;
        if (e.ctrlKey || e.metaKey) return;

        e.preventDefault();
        this.viewport.onWheel(e.deltaY);
    }

    onKeyDown(e) {
        if (this.disableInput) return;
        if (e.key.toLowerCase() === 'z') {
            this.workspace.undo();
        } else if (e.key.toLowerCase() === 'y') {
            this.workspace.redo();
        }
    }
}
