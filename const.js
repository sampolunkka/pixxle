export const Shape = Object.freeze({
    CIRCLE: 'circle',
    SQUARE: 'square',
});

export const MouseButton = Object.freeze({
    LEFT: 0,
    MIDDLE: 1,
    RIGHT: 2
})

export const TRANSPARENT_SENTINEL = 0x00000000; // RGBA format for transparent pixel
export const ERASED_SENTINEL = 0xFFFFFF00; // RGBA format for erased pixel