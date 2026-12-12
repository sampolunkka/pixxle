import {Shape} from "../const.js";
import {PaintTool} from "./paint-tool.js";

export class PencilTool extends PaintTool {
    constructor() {
        super('pencil');
        this.shape = Shape.SQUARE;
    }

    paintColor(palette) {
        return palette.getPrimaryColor();
    }
}
