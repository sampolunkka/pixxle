import {TRANSPARENT_SENTINEL} from "../const.js";
import {Debug} from "../debug.js";

export class LayerModel {
    constructor(width, height, fill = TRANSPARENT_SENTINEL) {
        this.width = width;
        this.height = height;
        this.pixels = new Uint32Array(width * height);
        this.dirtyPixels = new Set();

        if (fill !== TRANSPARENT_SENTINEL) {
            this.pixels.fill(fill);
        }

        Debug.log('LayerModel created:', width, height);
    }

    markDirty(idx) {
        this.dirtyPixels.add(idx);
    }

    markAllDirty() {
        this.dirtyPixels.clear();
        for (let i = 0; i < this.pixels.length; i++) this.dirtyPixels.add(i);
    }

    allIndices() {
        const indices = new Set();
        for (let i = 0; i < this.pixels.length; i++) indices.add(i);
        return indices;
    }

    dirtyIndices() {
        return this.dirtyPixels;
    }

    has(idx) {
        return idx >= 0 && idx < this.pixels.length;
    }

    read(idx) {
        return this.has(idx) ? this.pixels[idx] : null;
    }

    write(idx, color) {
        if (!this.has(idx)) return;
        this.pixels[idx] = color;
    }

    setPixels(pixels) {
        for (let i = 0; i < pixels.length; i++) {
            this.setPixel(pixels[i].x, pixels[i].y, pixels[i].color);
        }
    }

    setPixel(x, y, color) {
        // Check bounds
        if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;

        const idx = y * this.width + x;

        if (this.pixels[idx] !== color) {
            this.pixels[idx] = color;
            this.markDirty(idx);
        }
    }

    getPixel(x, y) {
        if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
        return this.pixels[y * this.width + x];
    }

    clear(fill = TRANSPARENT_SENTINEL) {
        this.pixels.fill(fill);
        this.markAllDirty();
    }

    clearDirty() {
        this.dirtyPixels.clear();
    }
}
