import {shapePixels} from "../shapes.js";
import {Tool} from "./tool.js";

// The stroke template shared by every paint tool; subclasses only choose the colour
export class PaintTool extends Tool {
    paintColor(palette) {
        throw new Error('paintColor() must be implemented by subclass');
    }

    onPointerDown(context, x, y) {
        this.drawing = true;
        this.resetInterpolation();
        this.drawInterpolated(context, x, y);
    }

    onPointerMove(context, x, y) {
        const color = this.paintColor(context.palette);
        if (color === null) return;

        if (this.drawing) {
            this.drawInterpolated(context, x, y);
        } else {
            context.workspace.stage(shapePixels(x, y, color, this.shape, this.size), true);
        }
    }

    onPointerUp(context) {
        if (!this.drawing) return;

        context.workspace.commit();
        this.drawing = false;
        this.resetInterpolation();
    }

    drawInterpolated(context, x, y) {
        const color = this.paintColor(context.palette);
        if (color === null) return;

        this.interpolateTo(x, y, (px, py) => {
            context.workspace.stage(shapePixels(px, py, color, this.shape, this.size));
        });
    }
}
