import {Workspace} from './workspace/workspace.js';
import {LayersPanel} from './workspace/layers-panel.js';
import {DownloadPanel} from './download-panel.js';
import {ContextMenu} from "./context-menu/custom-context-menu.js";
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

// 64 is the documented zoom ceiling, passed explicitly: the old module-level
// `maxZoom = 500` used to be ignored because it never reached the Viewport.
const viewport = new Viewport({canvasStack, pixelGrid, checkerboard}, {maxZoom: 64});
const workspace = new Workspace();
const colorPalette = new ColorPalette(paletteContainer, colors);
// The palette builds its swatches and listeners in init(), not in the constructor.
// It stays at module scope because neither the bar nor `colors` depends on Create,
// and `colors` itself is copied by the palette, so this list is never mutated.
colorPalette.init();
const toolManager = new ToolManager(workspace, colorPalette);
const toolPanel = new ToolPanel({ toolManager, toolButtons, sizeInput: toolSize, shapeSelect: toolShape });
const inputController = new InputController(toolManager, viewport, workspace);

// Layer UI
const addLayerButton = document.getElementById('add-layer-button');
const contextMenu = new ContextMenu(contextMenuElement);
const layersPanel = new LayersPanel({ workspace, layersList, addLayerButton, canvasStack, contextMenu, workspaceElement });

// Save / Download
const downloadPanel = new DownloadPanel({ inputController, pixelGrid, workspace, saveButton, downloadForm, cancelDownloadButton, filenameInput });
downloadPanel.init();

// The Create form can be re-submitted (it is hidden after setup, but the node
// stays live and scripts can still submit it); without this guard every submit
// would register another set of window/document listeners.
let started = false;

setupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (started) return;
    started = true;

    const width = Number(document.getElementById('width').value);
    const height = Number(document.getElementById('height').value);

    workspace.init(width, height, [foregroundCanvas]);
    viewport.init(width, height);
    toolManager.init(toolsMap, { defaultName: 'pencil', sizeInput: toolSize, shapeSelect: toolShape });
    toolPanel.init();
    layersPanel.init();
    inputController.init();

    setupForm.classList.add('hidden');
    canvasStack.classList.remove('hidden');
    pixelGrid.classList.remove('hidden');
    layersContainer.classList.remove('hidden');
    paletteContainer.classList.remove('hidden');
    toolsContainer.classList.remove('hidden');
    checkerboard.classList.remove('hidden');
});