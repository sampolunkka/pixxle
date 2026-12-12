import {clientPosToGridCoords} from "../geometry.js";
import {MouseButton} from "../const.js";

export class InputController extends EventTarget {
    constructor(toolManager, viewport, workspace) {
        super();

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
            case MouseButton.LEFT : this.toolManager.onPointerDown(e, this.#getGridCoords(e)); break;
            case MouseButton.RIGHT : this.viewport.onPointerDown(e); break;
        }
    }

    onPointerMove(e) {
        if (this.disableInput) return;
        this.viewport.onPointerMove(e);
        this.toolManager.onPointerMove(e, this.#getGridCoords(e));
    }

    onPointerUp(e) {
        if (this.disableInput) return;
        switch (e.button) {
            case MouseButton.LEFT : this.toolManager.onPointerUp(e, this.#getGridCoords(e)); break;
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

    #getGridCoords(e) {
        return clientPosToGridCoords(
            this.viewport.getDrawingAreaClientBoundingRect(),
            e.clientX,
            e.clientY,
            this.viewport.getZoom());
    }
}
