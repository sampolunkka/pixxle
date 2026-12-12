import {Shape} from './const.js';

// The cells a tool stamp covers, centred on (cx, cy). `size` is the diameter in
// cells, so a size-5 square fills x/cy-2..cx+2. Out-of-canvas cells are allowed
// through; the layer ignores them.
export function squarePixels(cx, cy, color, size) {
    const half = Math.floor(size / 2);
    const pixels = [];
    for (let y = cy - half; y <= cy + half; y++) {
        for (let x = cx - half; x <= cx + half; x++) {
            pixels.push({x, y, color});
        }
    }
    return pixels;
}

export function circlePixels(cx, cy, color, size) {
    const radius = Math.floor(size / 2);
    const r2 = radius * radius;
    const pixels = [];
    for (let dy = -radius; dy <= radius; dy++) {
        const dxLimit = Math.floor(Math.sqrt(r2 - dy * dy));
        for (let dx = -dxLimit; dx <= dxLimit; dx++) {
            pixels.push({x: cx + dx, y: cy + dy, color});
        }
    }
    return pixels;
}

// Unknown shape degrades to the centre cell rather than painting nothing.
export function shapePixels(cx, cy, color, shape, size) {
    switch (shape) {
        case Shape.CIRCLE: return circlePixels(cx, cy, color, size);
        case Shape.SQUARE: return squarePixels(cx, cy, color, size);
        default:           return [{x: cx, y: cy, color}];
    }
}
