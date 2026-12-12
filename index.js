import {Workspace} from './workspace/workspace.js';
import {LayersPanel} from './workspace/layers-panel.js';
import {contextMenu} from "./context-menu/custom-context-menu.js";
import {PencilTool} from "./toolbox/pencil-tool.js";
import ToolManager from "./toolbox/tool-manager.js";
import {ToolPanel} from "./toolbox/tool-panel.js";
import {EraserTool} from "./toolbox/eraser-tool.js";
import {ColorPalette} from "./bottom-bar/color-palette.js";
import {InputController} from "./controller/input-controller.js";
import {Viewport} from "./controller/viewport.js";
import {Debug} from "./debug.js";

const setupForm = document.getElementById('setup');
const foregroundCanvas = document.getElementById('foreground-canvas');
const canvasStack = document.querySelector('.canvas-stack');
const workspaceElement = document.querySelector('.workspace');

const pixelGrid = document.getElementById('pixel-grid');

const toolSize = document.getElementById('tool-size');
const toolShape = document.getElementById('tool-shape');
const layersList = document.getElementById('layers-list');

const saveButton = document.getElementById('save-button');
const downloadForm = document.getElementById('download-form');
const cancelDownloadButton = document.getElementById('cancel-download-button');
const filenameInput = document.getElementById('filename-input');

const paletteContainer = document.querySelector('.bottom-bar');
const layersContainer = document.querySelector('.right-bar');
const toolsContainer = document.querySelector('.top-bar');
const checkerboard = document.getElementById('checkerboard-background');
const contextMenuElement = document.getElementById('custom-context-menu');

const toolButtons = document.querySelectorAll('.button-tool');

const toolsMap = {
    pencil: new PencilTool(),
    eraser: new EraserTool()
};

const colors = [
    "#ffa502", // warm amber
    "#ff6b6b", // coral red
    "#ff9ff3", // soft pink
    "#48dbfb", // sky blue
    "#1dd1a1", // mint green
    "#10ac84", // teal
    "#54a0ff", // bright blue
    "#5f27cd", // royal purple
    "#222f3e", // deep navy
    "#c8d6e5", // light gray-blue
];

const viewport = new Viewport({canvasStack, pixelGrid, checkerboard}, 64);
const workspace = new Workspace();
const colorPalette = new ColorPalette(paletteContainer, colors);
const toolManager = new ToolManager(workspace, colorPalette);
const toolPanel = new ToolPanel({ toolManager, toolButtons, sizeInput: toolSize, shapeSelect: toolShape });
const inputController = new InputController(toolManager, viewport, workspace);

// Layer UI
const addLayerButton = document.getElementById('add-layer-button');
const layersPanel = new LayersPanel({ workspace, layersList, addLayerButton, canvasStack, contextMenu, workspaceElement });

// Save / Download

saveButton.addEventListener('click', (e) => {
    //TODO: Helper method for toggling disableinput on controller and showing/hiding grid
    inputController.disableInput = true;
    pixelGrid.classList.add('hidden');
    downloadForm.classList.remove('hidden');
})

downloadForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const filename = filenameInput.value || 'untitled.png';
    const compositeCanvas = new OffscreenCanvas(workspace.width, workspace.height);
    const ctx = compositeCanvas.getContext('2d');
    const layers = workspace.layers;

    for (let i = 0; i < layers.length; i++) {
        ctx.drawImage(layers[i].canvas, 0, 0);
    }

    compositeCanvas.convertToBlob()
        .then(blob => {
            const objectUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = objectUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(objectUrl);
        })
        .catch(console.error)
        .finally(() => {
            //TODO: Helper method for toggling disableinput on controller and showing/hiding grid
            inputController.disableInput = false;
            pixelGrid.classList.remove('hidden');
            downloadForm.classList.add('hidden');
        });
})

cancelDownloadButton.addEventListener('click', () => {
    filenameInput.value = '';
    inputController.disableInput = false;
    pixelGrid.classList.remove('hidden');
    downloadForm.classList.add('hidden');
})

setupForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const width = Number(document.getElementById('width').value);
    const height = Number(document.getElementById('height').value);

    workspace.init(width, height, [foregroundCanvas]);
    viewport.init(width, height);
    toolManager.init(toolsMap, { defaultName: 'pencil', sizeInput: toolSize, shapeSelect: toolShape });
    toolPanel.init();
    layersPanel.init();
    contextMenu.init(contextMenuElement);
    inputController.init();

    setupForm.classList.add('hidden');
    canvasStack.classList.remove('hidden');
    pixelGrid.classList.remove('hidden');
    layersContainer.classList.remove('hidden');
    paletteContainer.classList.remove('hidden');
    toolsContainer.classList.remove('hidden');
    checkerboard.classList.remove('hidden');
});