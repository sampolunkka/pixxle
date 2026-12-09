import {ERASED_SENTINEL, Shape} from "../const.js";
import {Tool} from "./tool.js";
import {TRANSPARENT_SENTINEL} from "../const.js";
import {shapePixels} from "../utils.js";

export class EraserTool extends Tool {
    constructor() {
        super('Eraser');
        this.shape = Shape.SQUARE;
        this.size = 1;
    }

    getShape() {
        return this.shape;
    }

    setShape(shape) {
        this.shape = shape;
    }

    onPointerDown(workspace, x, y, colorPalette) {
        this.drawing = true;
        this.resetInterpolation();
        this.drawInterpolated(workspace, x, y, colorPalette);
    }

    onPointerMove(workspace, x, y, colorPalette) {
        if (this.drawing) {
            this.drawInterpolated(workspace, x, y, colorPalette);
        } else {
            workspace.stage(shapePixels(x, y, ERASED_SENTINEL, this.shape, this.size), true);
        }
        workspace.update();
    }

    onPointerUp(workspace, x, y, colorPalette) {
        if (this.drawing) {
            workspace.commit()
            this.drawing = false;
            this.resetInterpolation();
        }
    }

    drawInterpolated(workspace, x, y, colorPalette) {
        const color = ERASED_SENTINEL;
        if (color === null) return;

        this.interpolateTo(x, y, (px, py) => {
            workspace.stage(shapePixels(px, py, color, this.shape, this.size));
        });
    }
}