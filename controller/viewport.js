import {Key} from "../const.js";
import {isInsideCanvas} from "../utils.js";

export class Viewport extends EventTarget {
    static MIN_ZOOM = 1;
    static WHEEL_ZOOM_FACTOR = 1.0015;
    static GRID_MIN_PIXEL_SIZE = 8;

    static CHECKER_MIN_TILE_SIZE = 8;
    static CHECKER_TILE_PIXEL_FACTOR = 8;

    static INITIAL_ZOOM_FACTOR = 0.8;

    /**
     * @param {object} opts
     * @param {Element} opts.canvasStack
     * @param {HTMLElement} opts.grid
     * @param {HTMLElement} opts.checkerboard
     * @param maxZoom = 64
     */
    constructor({
                    canvasStack,
                    pixelGrid,
                    checkerboard
                },
                maxZoom = 64,) {
        super();

        this.canvasStack = canvasStack;
        this.pixelGrid = pixelGrid;
        this.checkerboard = checkerboard; // TODO: make this a tile grid -> support isometric and non-isometric tiles

        this.width = 0;
        this.height = 0;
        this.maxZoom = maxZoom;

        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;

        this.panning = false;
    }

    init(width, height) {
        this.width = width;
        this.height = height;
        this.zoom = this.#clampZoom(this.getInitialZoom());
        this.applyTransform();
    }

    getZoom() {
        return this.zoom;
    }

    setZoom(zoom) {
        const next = this.#clampZoom(zoom);
        if (next === this.zoom) return;

        this.zoom = next;
        this.applyTransform();
    }

    onWheel(deltaY) {
        this.setZoom(this.zoom * Math.pow(Viewport.WHEEL_ZOOM_FACTOR, -deltaY));
    }

    onPointerUp(e) {
        this.panning = false;
    }

    onPointerDown(e) {
        if (isInsideCanvas(this.getDrawingAreaClientBoundingRect(), e.clientX, e.clientY)) {
            this.panning = true;
            e.preventDefault();
        }
    }

    onPointerMove(e) {
        if (e.shiftKey || this.panning) {

            this.panX += e.movementX;
            this.panY += e.movementY;

            this.applyTransform();
        }
    }

    onKeyDown(e) {
        if (e.keyCode === Key.ARROW_UP) {
            this.panY += 10;
        }
        if (e.keyCode === Key.ARROW_DOWN) {
            this.panY -= 10;
        }
        if (e.keyCode === Key.ARROW_LEFT) {
            this.panX += 10;
        }
        if (e.keyCode === Key.ARROW_RIGHT) {
            this.panX -= 10;
        }

        this.applyTransform();
    }

    getInitialZoom() {
        const maxZoomWidth = (window.innerWidth / this.width) * Viewport.INITIAL_ZOOM_FACTOR;
        const maxZoomHeight = (window.innerHeight / this.height) * Viewport.INITIAL_ZOOM_FACTOR;
        return Math.floor(Math.min(maxZoomWidth, maxZoomHeight));
    }

    applyTransform() {
        const {zoom, panX, panY} = this;

        this.canvasStack.style.transform =
            `translate(calc(-50% + ${panX}px), calc(-50% + ${panY}px)) scale(${zoom})`;

        this.updatePixelGrid();
        this.updateCheckerboard();

        this.dispatchEvent(new CustomEvent('viewchange', {
            detail: {zoom, panX, panY},
        }));
    }

    getDrawingAreaClientBoundingRect() {
        return this.checkerboard.getBoundingClientRect();
    }

    updatePixelGrid() {
        const pixelSize = this.zoom;

        if (pixelSize < Viewport.GRID_MIN_PIXEL_SIZE) {
            this.pixelGrid.style.display = 'none';
            return;
        }

        this.pixelGrid.style.display = '';
        this.pixelGrid.style.setProperty('--pixel-size', pixelSize + 'px');
        this.pixelGrid.style.width = this.width * this.zoom + 'px';
        this.pixelGrid.style.height = this.height * this.zoom + 'px';
        this.pixelGrid.style.transform = this.#overlayTransform();
    }

    updateCheckerboard() {
        const pixelSize = this.zoom;

        const checkerSize = Math.max(
            pixelSize * Viewport.CHECKER_TILE_PIXEL_FACTOR, Viewport.CHECKER_MIN_TILE_SIZE);

        this.checkerboard.style.setProperty('--pixel-size', pixelSize + 'px');
        this.checkerboard.style.setProperty('--checker-size', checkerSize + 'px');
        this.checkerboard.style.width = this.width * this.zoom + 'px';
        this.checkerboard.style.height = this.height * this.zoom + 'px';

        // Must match canvas + grid transform EXACTLY
        this.checkerboard.style.transform = this.#overlayTransform();
    }

    #overlayTransform() {
        return `translate(calc(50vw - 50% + ${this.panX}px), calc(50vh - 50% + ${this.panY}px))`;
    }

    #clampZoom(zoom) {
        return Math.max(Viewport.MIN_ZOOM, Math.min(this.maxZoom, zoom));
    }
}
