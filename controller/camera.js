// All view state is numbers: zoom, pan and the size of the drawing area. No DOM
// access here, so the clamping and the pointer -> cell mapping can be checked
// without a page (see dev/self-check.html). The DOM side lives in
// ./viewport.js, which owns a Camera and turns these values into CSS.
import {clientPosToGridCoords} from "../geometry.js";

export class Camera {
    static MIN_ZOOM = 1;
    static DEFAULT_MAX_ZOOM = 64;
    static WHEEL_ZOOM_FACTOR = 1.0015;
    static INITIAL_ZOOM_FACTOR = 0.8;

    /**
     * @param {object} opts
     * @param {number} [opts.width]
     * @param {number} [opts.height]
     * @param {number} [opts.minZoom]
     * @param {number} [opts.maxZoom]
     * @param {number} [opts.initialFactor]
     */
    constructor({
        width = 0,
        height = 0,
        minZoom = Camera.MIN_ZOOM,
        maxZoom = Camera.DEFAULT_MAX_ZOOM,
        initialFactor = Camera.INITIAL_ZOOM_FACTOR,
    } = {}) {
        this.width = width;
        this.height = height;
        this.minZoom = minZoom;
        this.maxZoom = maxZoom;
        this.initialFactor = initialFactor;

        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
    }

    // Fit the whole drawing area into the browser window. `floor` keeps the initial
    // zoom an integer so one pixel of the document is at least one whole screen
    // pixel; a canvas that cannot fit at minZoom still gets minZoom rather than 0.
    fit(width, height, windowWidth = window.innerWidth, windowHeight = window.innerHeight) {
        this.width = width;
        this.height = height;
        this.zoom = this.#clamp(Math.floor(Math.min(
            (windowWidth / width) * this.initialFactor,
            (windowHeight / height) * this.initialFactor,
        )));
        return this.zoom;
    }

    // A wheel event carries a scroll offset, not a zoom level; the exponent is
    // what makes the zoom feel multiplicative in both directions.
    zoomBy(deltaY) {
        return this.setZoom(this.zoom * Math.pow(Camera.WHEEL_ZOOM_FACTOR, -deltaY));
    }

    // Returns whether the zoom actually changed, so callers can skip a repaint.
    setZoom(zoom) {
        const next = this.#clamp(zoom);
        if (next === this.zoom) return false;
        this.zoom = next;
        return true;
    }

    // Returns whether anything moved; the viewport repaints regardless, because
    // `shift`+drag with a zero movement still has to re-apply the transform it
    // shares with the grid and the checkerboard.
    panBy(dx, dy) {
        if (dx === 0 && dy === 0) return false;
        this.panX += dx;
        this.panY += dy;
        return true;
    }

    gridCoords(clientX, clientY, rect) {
        return clientPosToGridCoords(rect, clientX, clientY, this.zoom);
    }

    // One place builds both strings, so the canvas stack, the pixel grid and the
    // checkerboard cannot drift apart: they share these pan and zoom values.
    canvasStackTransform() {
        return `translate(calc(-50% + ${this.panX}px), calc(-50% + ${this.panY}px)) scale(${this.zoom})`;
    }

    overlayTransform() {
        return `translate(calc(50vw - 50% + ${this.panX}px), calc(50vh - 50% + ${this.panY}px))`;
    }

    sizePx() {
        return {
            width: this.width * this.zoom + 'px',
            height: this.height * this.zoom + 'px',
        };
    }

    #clamp(zoom) {
        return Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    }
}