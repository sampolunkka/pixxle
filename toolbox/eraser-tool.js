import {ERASED_SENTINEL, Shape} from "../const.js";
import {PaintTool} from "./paint-tool.js";

export class EraserTool extends PaintTool {
    constructor() {
        super('eraser');
        this.shape = Shape.SQUARE;
    }

    paintColor() {
        return ERASED_SENTINEL;
    }
}
