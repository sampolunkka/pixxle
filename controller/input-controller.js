import {clientPosToGridCoords} from "../utils.js";
import {MouseButton} from "../const.js";

export class InputController extends EventTarget {
    constructor(toolManager, viewport, workspace) {
        super();

        this.toolManager = toolManager;
        this.viewport = viewport;
        this.workspace = workspace;

        this.disableInput = false;
    }

    init() {
        window.addEventListener('pointerdown', e => this.onPointerDown(e));
        window.addEventListener('pointermove', e => this.onPointerMove(e));
        window.addEventListener('pointerup', e => this.onPointerUp(e));
        window.addEventListener('wheel', e => this.onWheel(e), {passive: false});
        window.addEventListener('keydown', e => this.onKeyDown(e));
        window.addEventListener("contextmenu",e => e.preventDefault(), false);
        /*
        window.addEventListener('wheel',       e => this.#emit('wheel', e), {passive: false});
        window.addEventListener('keydown',     e => this.#emit('key', e));
        */
    }

    on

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
        //this.viewport.onKeyDown(e);
    }

    #getGridCoords(e) {
        return clientPosToGridCoords(
            this.viewport.getDrawingAreaClientBoundingRect(),
            e.clientX,
            e.clientY,
            this.viewport.getZoom());
    }

    // TODO: Add window panning and zooming support
    // TODO: Add context menu support
}
