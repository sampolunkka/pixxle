import {Layer} from "./layer.js";
import {History} from "./history.js";
import {Debug} from "../debug.js";

export class Workspace {
    constructor() {
        this.width = null;
        this.height = null;

        this.layers = [];
        this.activeLayerIdx = 0;

        this.history = new History(100);

        // The layers panel assigns this in its constructor to repaint itself
        this.onLayersChanged = null;
    }

    init(width, height, canvasElements) {
        this.width = width;
        this.height = height;

        canvasElements.forEach((canvasElement) => {
            const layer = this.addLayer(canvasElement);
            layer.renderInitial();
        });

        this.activeLayerIdx = this.layers.length - 1;
        Debug.log('workspace initialized');
    }

    addLayer(canvasElement) {
        if (this.width === null) return null; // no size to give the layer yet

        const newLayer = new Layer(
            this.width,
            this.height,
            canvasElement
        );
        this.layers.push(newLayer);
        this.updateZIndices();
        this.#layersChanged();
        return newLayer;
    }

    removeLayer(idx) {
        if (idx < 0 || idx >= this.layers.length) return;

        // If removing last layer, clear instead
        if (this.layers.length === 1) {
            this.layers[0].clear();
            return;
        }

        // Entries of the removed layer can never be applied again
        this.history.dropEntriesFor(this.layers[idx].id);

        this.layers[idx].canvas.remove();
        this.layers.splice(idx, 1);

        this.#normalizeActiveLayerIdx(idx);
        this.updateZIndices();
        this.#layersChanged();
    }

    setActiveLayer(idx) {
        if (this.layers.length === 0) return;

        const clamped = Math.min(Math.max(idx, 0), this.layers.length - 1);
        this.activeLayerIdx = clamped;
        this.#layersChanged();
    }

    getActiveLayer() {
        return this.layers[this.activeLayerIdx];
    }

    getTopLayer() {
        return this.layers[this.layers.length - 1];
    }

    stage(pixels, clearStaged = false) {
        const activeLayer = this.getActiveLayer();
        if (!activeLayer) return;

        if (clearStaged) {
            activeLayer.clearStaged();
        }

        activeLayer.stage(pixels);
    }

    commit() {
        const activeLayer = this.getActiveLayer();
        if (!activeLayer) return;

        const delta = activeLayer.commit();
        if (delta.after.length === 0) return;

        this.history.record({
            layerId: activeLayer.id,
            delta
        });

        Debug.log('history recorded', this.history.entries.length, 'entries, pointer', this.history.pointer);
    }

    undo() {
        this.#applyDelta(this.history.undoEntry(), false);
    }

    redo() {
        this.#applyDelta(this.history.redoEntry(), true);
    }

    update() {
        this.layers.forEach(layer => {
            layer.render();
        });
    }

    updateZIndices() {
        this.layers.forEach((layer, index) => {
            layer.setZIndex(index + 1);
        });
        this.#layersChanged();
    }

    // Single trigger for the layers panel; assigned by the panel itself
    #layersChanged() {
        if (this.onLayersChanged) this.onLayersChanged();
    }

    // Undo and redo differ only in which side of the delta gets applied
    #applyDelta(entry, useAfter) {
        if (!entry) return;

        const layer = this.layers.find(l => l.id === entry.layerId);
        if (!layer) return; // entry belongs to a layer that has been removed

        layer.clearStaged();
        layer.stage(entry.delta[useAfter ? 'after' : 'before']);
        layer.commit();
        layer.render();
    }

    // Keep the active layer index pointing at the same layer after a removal
    #normalizeActiveLayerIdx(removedIdx) {
        if (removedIdx < this.activeLayerIdx) {
            // Layers above the removed one shift down by one
            this.activeLayerIdx = Math.max(0, this.activeLayerIdx - 1);
        } else {
            this.activeLayerIdx = Math.min(this.layers.length - 1, this.activeLayerIdx);
        }
    }
}