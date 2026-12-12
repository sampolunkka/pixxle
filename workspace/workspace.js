import {Layer} from "./layer.js";
import {Debug} from "../debug.js";

export class Workspace {
    constructor() {
        this.width = null;
        this.height = null;

        this.layers = [];
        this.activeLayerIdx = 0;

        this.actionStack = [];
        this.actionIndex = -1;
        this.actionMaxSize = 100;
    }

    init(width, height, canvasElements) {
        this.width = width;
        this.height = height;

        canvasElements.forEach((canvasElement, index) => {
            const layer = this.addLayer(canvasElement);
            layer.setZIndex(index + 1);
            layer.renderInitial();
        });

        this.activeLayerIdx = this.layers.length - 1;
        Debug.log('workspace initialized');
    }

    addLayer(canvasElement) {
        const newLayer = new Layer(
            this.width,
            this.height,
            canvasElement
        );
        this.layers.push(newLayer);
        return newLayer;
    }

    removeLayer(idx) {
        if (idx < 0 || idx >= this.layers.length) return;

        // If removing last layer, clear instead
        if (this.layers.length === 1) {
            this.layers[0].clear();
            return;
        }

        /* Handle action stack when removing a layer */
        const layerId = this.layers[idx].id;

        // Count removed actions in the applied history
        const removedBeforePointer = this.actionStack
            .slice(0, this.actionIndex + 1)
            .filter(action => action.layerId === layerId).length;

        // Remove actions belonging to this layer
        this.actionStack = this.actionStack.filter(
            action => action.layerId !== layerId
        );

        // Adjust pointer
        this.actionIndex -= removedBeforePointer;

        // Maintain invariant: -1 <= actionIndex < actionStack.length
        if (this.actionStack.length === 0) {
            this.actionIndex = -1;
        }

        // # Remove layer from workspace
        this.layers[idx].canvas.remove();
        this.layers.splice(idx, 1);

        // Keep index in place when removing layers
        if (this.activeLayerIdx === idx) {
            this.activeLayerIdx = Math.min(this.layers.length - 1, this.activeLayerIdx);
        } else if (idx < this.activeLayerIdx) {
            this.activeLayerIdx = Math.max(0, this.activeLayerIdx - 1);
        } else {
            this.activeLayerIdx = Math.min(this.layers.length - 1, this.activeLayerIdx);
        }
    }

    setActiveLayer(idx) {
        this.activeLayerIdx = idx;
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

        // Discard redo history
        this.actionStack.length = this.actionIndex + 1;

        if (this.actionStack.length >= this.actionMaxSize) {
            this.actionStack.shift();
            this.actionIndex--;
        }

        this.actionStack.push({
            type: 'commit',
            layerId: activeLayer.id,
            delta
        });

        this.actionIndex++;
        Debug.log('actionStack', this.actionStack, 'actionIndex', this.actionIndex);
    }

    //TODO: Determine if need own handler for undo/redo
    undo() {
        if (this.actionIndex < 0) return;

        const action = this.actionStack[this.actionIndex];

        Debug.log('actionStack', this.actionStack, 'actionIndex', this.actionIndex, 'action', action);

        // TODO: Refactor
        if (action.type === 'commit') {
            const layer = this.layers.find(l => l.id === action.layerId);
            if (!layer) { // entry belongs to a layer that has been removed
                this.actionIndex--;
                return;
            }
            layer.clearStaged();
            layer.stage(action.delta.before);
            layer.commit();
            layer.render({force: true}); // TODO: Fix dirtying and/or overlay and remove force
        }

        this.actionIndex--;
    }

    //TODO: Determine if need own handler for undo/redo
    redo() {
        if (this.actionIndex >= this.actionStack.length - 1) return;
        this.actionIndex++;

        const action = this.actionStack[this.actionIndex];

        // TODO: Refactor
        if (action.type === 'commit') {
            const layer = this.layers.find(l => l.id === action.layerId);
            if (!layer) return; // entry belongs to a layer that has been removed
            layer.clearStaged();
            layer.stage(action.delta.after);
            layer.commit();
            layer.render({force: true}); // TODO: Fix dirtying and/or overlay and remove force
        }
    }

    update() {
        this.layers.forEach((layer, index) => {
            layer.setZIndex(index + 1);
            layer.render({force: false});
        });
    }
}