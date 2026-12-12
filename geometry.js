// Geometry shared by the camera and the input layer: does a pointer hit the canvas
// element, which grid cell is under it, and which cells a fast drag sweeps.
export function isInsideCanvas(boundingRect, clientX, clientY) {
    return (
        clientX >= boundingRect.left &&
        clientX < boundingRect.right &&
        clientY >= boundingRect.top &&
        clientY < boundingRect.bottom
    );
}

export function clientPosToGridCoords(boundingRect, clientX, clientY, zoom) {
    const x = Math.floor((clientX - boundingRect.left) / (zoom));
    const y = Math.floor((clientY - boundingRect.top) / (zoom));
    return { x, y };
}

// Bresenham line between two cells, so a pointer sample that jumps several cells
// in one event still paints every cell in between.
export function* interpolatePositions(x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);

    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;

    let error = dx - dy;

    while (true) {
        yield { x: x0, y: y0 };

        if (x0 === x1 && y0 === y1) break;

        const e2 = 2 * error;

        if (e2 > -dy) {
            error -= dy;
            x0 += sx;
        }

        if (e2 < dx) {
            error += dx;
            y0 += sy;
        }
    }
}
