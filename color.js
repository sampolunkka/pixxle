// Pixel colours are 32-bit 0xRRGGBBAA, matching Uint32Array storage:
// sixBitHexTo0xColor('#ff0000') -> 0xFF0000FF (opaque red).
// The two alpha-0 sentinels live in const.js — TRANSPARENT_SENTINEL (0x00000000)
// and ERASED_SENTINEL (0xFFFFFF00); both render as a cleared pixel. Note the
// round-trip is not lossless: sixBitHexTo0xColor('#ffffff') is 0xFFFFFFFF,
// which is NOT ERASED_SENTINEL, so an all-white hex paints white rather than erasing.
export function sixBitHexTo0xColor(hex) {
    hex = hex.replace('#', '');
    return ((parseInt(hex, 16) << 8) | 0xFF) >>> 0;
}

// The inverse, for canvas fillStyle: the alpha byte is dropped because the renderer
// clears the pixel instead of painting the sentinel.
export function intToSixBitHex(i) {
    let hex = (i >>> 0).toString(16).padStart(8, '0');
    return '#' + hex.slice(0, 6);
}

// A random six-digit hex for the palette shuffle, channel-wise within [min, max].
export function makeRandomHex(min = 0, max = 255) {
    const clamp = v => Math.min(255, Math.max(0, v));
    min = clamp(min);
    max = clamp(max);

    const rand = () =>
        Math.floor(Math.random() * (max - min + 1) + min)
            .toString(16)
            .padStart(2, "0");

    return `#${rand()}${rand()}${rand()}`;
}
