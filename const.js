export const Shape = Object.freeze({
    CIRCLE: 'circle',
    SQUARE: 'square',
});

export const MouseButton = Object.freeze({
    LEFT: 0,
    MIDDLE: 1,
    RIGHT: 2
});

// Pixel colours are 32-bit 0xRRGGBBAA, matching Uint32Array storage:
// sixBitHexTo0xColor('#ff0000') -> 0xFF0000FF (opaque red). The alpha byte is what
// the renderer keys off, so both sentinels below (alpha 0x00) draw a cleared pixel.
export const TRANSPARENT_SENTINEL = 0x00000000; // alpha 0x00 -> renders as a cleared pixel
export const ERASED_SENTINEL = 0xFFFFFF00; // alpha 0x00, RGB white -> also renders cleared
