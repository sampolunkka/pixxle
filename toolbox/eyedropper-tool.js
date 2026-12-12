import {Tool} from "./tool.js";

export class EyedropperTool extends Tool {
    constructor() {
        super('eyedropper');
    }

    onPointerDown(context, x, y) {
        const layer = context.workspace.getTopLayer();
        const color = layer.getPixel(x, y);

        context.palette.setPrimaryColor(color);
    }
}