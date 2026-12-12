import {Debug} from '../debug.js';

export class LayersPanel {
    constructor({ workspace, layersList, addLayerButton, canvasStack, contextMenu, workspaceElement }) {
        this.workspace = workspace;
        this.layersList = layersList;
        this.addLayerButton = addLayerButton;
        this.canvasStack = canvasStack;
        this.contextMenu = contextMenu;
        this.workspaceElement = workspaceElement;

        // One repaint trigger: any change to the layer list repaints this panel
        this.workspace.onLayersChanged = () => this.#render();
        this.wired = false;
    }

    init() {
        if (this.wired) return; // the setup form can be submitted more than once
        this.wired = true;

        this.addLayerButton.addEventListener('click', () => this.#onAddLayerClick());
        this.layersList.addEventListener('click', (e) => this.#onLayerButtonClick(e));
        this.layersList.addEventListener('contextmenu', (e) => this.#onLayerContext(e));
        this.workspaceElement.addEventListener('mousedown', (e) => this.#onWorkspaceMouseDown(e));
    }

    // Workspace.addLayer guards against an uninitialised workspace
    #onAddLayerClick() {
        const newCanvas = this.#createLayerCanvas();

        // addLayer notifies, so the panel repaints on its own
        this.workspace.addLayer(newCanvas);
        this.workspace.update();
    }

    // Layer's constructor sizes the canvas, so the panel only creates and inserts it
    #createLayerCanvas() {
        const canvasElement = document.createElement('canvas');
        canvasElement.className = 'workspace-canvas';
        this.canvasStack.appendChild(canvasElement);
        return canvasElement;
    }

    #onLayerButtonClick(e) {
        const btn = e.target.closest('.button-layer');
        if (!btn || btn.classList.contains('locked')) return;

        const idx = this.#layerIndexFrom(btn);
        if (idx === null) return;

        Debug.log('Selecting layer', idx);
        // setActiveLayer notifies, so the active button follows automatically
        this.workspace.setActiveLayer(idx);
    }

    #onLayerContext(e) {
        const item = e.target.closest('.button-layer');
        if (!item) return;

        e.preventDefault();

        this.contextMenu.open(e.clientX, e.clientY, [
            {
                label: 'Delete Layer',
                onClick: () => {
                    const idx = this.#layerIndexFrom(item);
                    if (idx === null) return;
                    this.workspace.removeLayer(idx);
                }
            }
        ], item);
    }

    // The menu closes on any press outside of it
    #onWorkspaceMouseDown(e) {
        const menuElement = this.contextMenu.contextMenuElement;
        if (!menuElement || menuElement.contains(e.target)) return;

        this.contextMenu.close();
    }

    // The one place a layer button is turned back into an index
    #layerIndexFrom(button) {
        const idx = Number(button.dataset.layer);
        return Number.isInteger(idx) ? idx : null;
    }

    #createLayerListItem(index, layer, isActive) {
        // Name button
        const item = document.createElement('button');

        item.className = 'button-layer' +
            (isActive ? ' active' : '') +
            (layer.locked ? ' locked' : '');
        item.type = 'button';
        item.textContent = `${index + 1}`;
        item.title = item.textContent;
        item.dataset.layer = index;

        return item;
    }

    #render() {
        this.layersList.innerHTML = '';
        for (let i = this.workspace.layers.length - 1; i >= 0; i--) {
            const layer = this.workspace.layers[i];
            const isActive = i === this.workspace.activeLayerIdx;
            this.layersList.appendChild(this.#createLayerListItem(i, layer, isActive));
        }
    }
}
