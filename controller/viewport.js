// The DOM side of the view: it owns the three elements the drawing area is made
// of and turns the numbers held by `Camera` into CSS. Every view value lives on
// `this.camera`, so the canvas stack, the pixel grid and the checkerboard are
// always built from the same zoom and pan.
import {Camera} from "./camera.js";
import {isInsideCanvas} from "../geometry.js";

export class Viewport {
    // Rendering thresholds, not view state: they decide when the pixel grid
    // degenerates into a solid area and how large a checkerboard tile has to be.
    static GRID_MIN_PIXEL_SIZE = 8;
    static CHECKER_MIN_TILE_SIZE = 8;
    static CHECKER_TILE_PIXEL_FACTOR = 8;

    /**
     * @param {object} elements
     * @param {Element} elements.canvasStack
     * @param {HTMLElement} elements.pixelGrid
     * @param {HTMLElement} elements.checkerboard
     * @param {object} [limits]
     * @param {number} [limits.maxZoom]
     */
    constructor({
        canvasStack,
        pixelGrid,
        checkerboard,
    }, {
        maxZoom = Camera.DEFAULT_MAX_ZOOM,
    } = {}) {
        this.canvasStack = canvasStack;
        this.pixelGrid = pixelGrid;
        // TODO: make this a tile grid -> support isometric and non-isometric tiles
        this.checkerboard = checkerboard;

        this.camera = new Camera({maxZoom});
        this.panning = false;
    }

    // Called by `index.js` once the document size is known: the camera fits the
    // drawing area to the window, then every element is sized like the canvas.
    init(width, height) {
        this.camera.fit(width, height);
        this.applyTransform();
    }

    // The one place a pointer becomes a cell: the DOM rect comes from here, the
    // zoom from the camera. `index.js` and the tools never map coordinates.
    gridCoords(clientX, clientY) {
        return this.camera.gridCoords(clientX, clientY, this.getDrawingAreaClientBoundingRect());
    }

    getDrawingAreaClientBoundingRect() {
        return this.checkerboard.getBoundingClientRect();
    }

    onWheel(deltaY) {
        if (this.camera.zoomBy(deltaY)) this.applyTransform();
    }

    onPointerDown(e) {
        if (isInsideCanvas(this.getDrawingAreaClientBoundingRect(), e.clientX, e.clientY)) {
            this.panning = true;
            e.preventDefault();
        }
    }

    onPointerUp(e) {
        this.panning = false;
    }

    onPointerMove(e) {
        if (e.shiftKey || this.panning) {
            this.camera.panBy(e.movementX, e.movementY);
            this.applyTransform();
        }
    }

    applyTransform() {
        this.canvasStack.style.transform = this.camera.canvasStackTransform();
        this.#updatePixelGrid();
        this.#updateCheckerboard();
    }

    #updatePixelGrid() {
        const {zoom} = this.camera;

        if (zoom < Viewport.GRID_MIN_PIXEL_SIZE) {
            this.pixelGrid.style.display = 'none';
            return;
        }

        const size = this.camera.sizePx();

        this.pixelGrid.style.display = '';
        this.pixelGrid.style.setProperty('--pixel-size', zoom + 'px');
        this.pixelGrid.style.width = size.width;
        this.pixelGrid.style.height = size.height;
        this.pixelGrid.style.transform = this.camera.overlayTransform();
    }

    #updateCheckerboard() {
        const {zoom} = this.camera;
        const size = this.camera.sizePx();

        this.checkerboard.style.setProperty('--pixel-size', zoom + 'px');
        this.checkerboard.style.setProperty('--checker-size',
            Math.max(zoom * Viewport.CHECKER_TILE_PIXEL_FACTOR, Viewport.CHECKER_MIN_TILE_SIZE) + 'px');
        this.checkerboard.style.width = size.width;
        this.checkerboard.style.height = size.height;

        // Must match canvas + grid transform EXACTLY
        this.checkerboard.style.transform = this.camera.overlayTransform();
    }
}