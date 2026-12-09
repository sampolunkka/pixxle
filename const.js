export const Shape = Object.freeze({
    CIRCLE: 'circle',
    SQUARE: 'square',
});

export const Key = {
    ARROW_LEFT: 37,
    ARROW_UP: 38,
    ARROW_RIGHT: 39,
    ARROW_DOWN: 40
}

export const MouseButton = {
    LEFT: 0,
    MIDDLE: 1,
    RIGHT: 2
}

export const TRANSPARENT_SENTINEL = 0x00000000; // RGBA format for transparent pixel
export const ERASED_SENTINEL = 0xFFFFFF00; // RGBA format for erased pixel