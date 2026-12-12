// workspace/layer-renderer.js
import {intToSixBitHex} from '../utils.js';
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
        const width = this.layer.width;
        const committed = this.layer.model.pixels;
        const staged = this.layer.overlay.pixels;

        let dirty;
        // Render only dirty pixels
        if (!force) {
            dirty = new Set([
                ...this.layer.model.dirtyPixels,
                ...this.layer.overlay.dirtyPixels
            ]);
        } else {
            // Force render all
            dirty = new Set(Array.from({length: width * this.layer.height}, (_, i) => i))
        }

        let iterations = 0;
        for (const i of dirty) {
            const x = i % width;
            const y = Math.floor(i / width);

            // Draw staged pixel (overlay) if it exists, otherwise draw committed pixel (model)
            const color = staged[i] !== TRANSPARENT_SENTINEL ? staged[i] : committed[i];
            if (color === TRANSPARENT_SENTINEL || color === ERASED_SENTINEL) {
                this.ctx.clearRect(x, y, 1, 1);
            } else {
                this.ctx.fillStyle = intToSixBitHex(color);
                this.ctx.fillRect(x, y, 1, 1);
            }

            iterations += 1;
        }

        Debug.log('render ran for', iterations, 'iterations');


        this.layer.model.clearDirty();
        this.layer.overlay.clearDirty();
    }
}
