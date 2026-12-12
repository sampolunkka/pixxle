import {Shape} from "../const.js";
import {interpolatePositions} from "../geometry.js";

export class Tool {
    constructor(name) {
        this.name = name;
        this.lastPosition = null;

        // The tool instance is the only settings source: switching tools cannot restore stale values
        this.size = 1;
        this.shape = Shape.SQUARE;
        this.drawing = false;
    }

    // context = { workspace, palette }, built once per handler by ToolManager.
    // These stubs document the contract for tools that do not paint (EyedropperTool).
    onPointerDown(context, x, y) {
        throw new Error('onPointerDown() must be implemented by subclass');
    }

    onPointerMove(context, x, y) {
        throw new Error('onPointerMove() must be implemented by subclass');
    }

    onPointerUp(context) {
        throw new Error('onPointerUp() must be implemented by subclass');
    }

    interpolateTo(x, y, callback) {
        if (!this.lastPosition) {
            this.lastPosition = { x, y };
            callback(x, y);
            return;
        }

        for (const pos of interpolatePositions(
            this.lastPosition.x,
            this.lastPosition.y,
            x,
            y
        )) {
            callback(pos.x, pos.y);
        }

        this.lastPosition = { x, y };
    }

    resetInterpolation() {
        this.lastPosition = null;
    }
}