// workspace/layer-renderer.js
import {intToSixBitHex} from '../color.js';
import {ERASED_SENTINEL, TRANSPARENT_SENTINEL} from '../const.js';
import {Debug} from '../debug.js';

export class LayerRenderer {
    constructor(layer, canvasElement) {
        this.layer = layer;
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false;
    }

    renderInitial(color = TRANSPARENT_SENTINEL) {
        if (color === TRANSPARENT_SENTINEL) {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        } else {
            this.ctx.fillStyle = intToSixBitHex(color);
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    render({force = false}) {
        let dirty = null;
        // Render only dirty pixels: committed model dirty set plus the currently staged cells
        if (!force) {
            dirty = new Set([
                ...this.layer.model.dirtyIndices(),
                ...this.layer.stagedIdx
            ]);
        }

        let iterations = 0;
        if (force) {
            // Force render all
            for (let i = 0; i < this.layer.width * this.layer.height; i++) {
                this.#paint(i);
                iterations += 1;
            }
        } else {
            for (const i of dirty) {
                this.#paint(i);
                iterations += 1;
            }
        }

        Debug.log('render ran for', iterations, 'iterations');

        this.layer.model.clearDirty();
    }

    #paint(idx) {
        const width = this.layer.width;
        const x = idx % width;
        const y = Math.floor(idx / width);

        // Draw staged pixel (overlay) if it exists, otherwise draw committed pixel (model)
        const stagedColor = this.layer.overlay.read(idx);
        const color = stagedColor !== TRANSPARENT_SENTINEL ? stagedColor : this.layer.model.read(idx);

        if (color === TRANSPARENT_SENTINEL || color === ERASED_SENTINEL) {
            this.ctx.clearRect(x, y, 1, 1);
        } else {
            this.ctx.fillStyle = intToSixBitHex(color);
            this.ctx.fillRect(x, y, 1, 1);
        }
    }
}
