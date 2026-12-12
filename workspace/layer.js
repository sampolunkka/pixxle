import {LayerRenderer} from './layer-renderer.js';
import {LayerModel} from './layer-model.js';
import {TRANSPARENT_SENTINEL} from '../const.js';
import {Debug} from '../debug.js';

export class Layer {
    constructor(width, height, canvasElement, fillColor = TRANSPARENT_SENTINEL, locked = false, zIndex = 0) {
        // Layer properties
        this.width = width;
        this.height = height;
        this.locked = locked;
        this.visible = true;
        this.zIndex = zIndex;
        this.bgColor = fillColor;
        this.name = '';
        this.stagedIdx = new Set();

        // Layer model
        this.model = new LayerModel(width, height, fillColor);

        // Overlay (staged) model
        this.overlay = new LayerModel(width, height, TRANSPARENT_SENTINEL);
        this.previousOverlay = null;

        // Canvas setup
        this.canvas = canvasElement;
        this.canvas.style.zIndex = zIndex;
        this.canvas.width = width;
        this.canvas.height = height;
        this.renderer = new LayerRenderer(this, this.canvas);
        //UUID
        this.id = crypto.randomUUID();
        Debug.log(`Layer created with id: ${this.id} canvasElement: ${canvasElement}, width: ${width}, height: ${height}, fillColor: ${fillColor}, locked: ${locked}, zIndex: ${zIndex}`);
    }

    commit() {
        const delta = {
            before: [],
            after: []
        };

        for (const idx of this.stagedIdx) {
            const x = idx % this.width;
            const y = Math.floor(idx / this.width);

            delta.before.push({
                x,
                y,
                color: this.model.pixels[idx]
            });

            delta.after.push({
                x,
                y,
                color: this.overlay.pixels[idx]
            });

            this.model.pixels[idx] = this.overlay.pixels[idx];
        }

        this.overlay.clearDirty();
        this.stagedIdx.clear();

        return delta;
    }

    stage(pixels) {
        for (const { x, y, color } of pixels) {

            const idx = y * this.width + x;

            // Check bounds
            if (x < 0 || y < 0 || x >= this.width || y >= this.height) continue;

            // Check if already staged with the same color
            if (this.overlay.pixels[idx] === color) continue;

            // Check if pixel is committed with the same color
            if (this.model.pixels[idx] === color) continue;

            this.overlay.pixels[idx] = color;
            this.overlay.markDirty(idx);
            this.stagedIdx.add(idx);
        }
    }

    // Call when for example hovering with tool and moving without drawing
    clearStaged() {
        for (const idx of this.stagedIdx) {
            this.overlay.pixels[idx] = TRANSPARENT_SENTINEL;
            this.overlay.markDirty(idx);
        }
        this.stagedIdx.clear();
    }

    getPixel(x, y) {
        return this.model.getPixel(x, y);
    }

    renderInitial() {
        this.renderer.renderInitial(this.bgColor);
    }

    render({force = false}) {
        this.renderer.render({force: force});
    }

    clear() {
        this.model = new LayerModel(this.width, this.height, this.bgColor);
        this.renderInitial();
    }

    setZIndex(zIndex) {
        this.zIndex = zIndex;
        this.canvas.style.zIndex = zIndex;
    }
}
