import {Debug} from "../debug.js";

export default class ToolManager {
    constructor(workspace, colorPalette) {
        this.workspace = workspace;
        this.colorPalette = colorPalette;

        this.tools = null;
        this.activeToolName = null;
        this.sizeInput = null;
        this.shapeSelect = null;
        this.lastCell = null;
    }

    init(toolsMap, { defaultName, sizeInput, shapeSelect }) {
        this.tools = toolsMap;
        this.sizeInput = sizeInput;
        this.shapeSelect = shapeSelect;

        this.setActiveTool(defaultName);

        Debug.log(`toolManager initialized with tools: ${Object.keys(toolsMap).join(', ')}`);
    }

    setActiveTool(name) {
        const tool = this.tools[name];
        if (!tool) return;

        this.activeToolName = name;

        // Size and shape live on the tool, so per-tool memory needs no separate map
        this.sizeInput.value = tool.size;
        this.shapeSelect.value = tool.shape;
    }

    onPointerDown(e, coords) {
        const context = this.#context();
        this.getActiveTool().onPointerDown(context, coords.x, coords.y);
        this.lastCell = coords;
        this.workspace.update();
    }

    onPointerMove(e, coords) {
        if (this.lastCell?.x === coords.x && this.lastCell?.y === coords.y) return;
        const context = this.#context();
        this.getActiveTool().onPointerMove(context, coords.x, coords.y);
        this.lastCell = coords;
        this.workspace.update();
    }

    onPointerUp(e, coords) {
        const context = this.#context();
        this.getActiveTool().onPointerUp(context);
        this.lastCell = null;
        this.workspace.update();
    }

    setActiveToolSize(size) {
        this.getActiveTool().size = Number(size);
    }

    setActiveToolShape(shape) {
        this.getActiveTool().shape = shape;
    }

    getActiveTool() {
        return this.tools[this.activeToolName];
    }

    // Tools get the collaborators they need, never the raw Event
    #context() {
        return { workspace: this.workspace, palette: this.colorPalette };
    }
}