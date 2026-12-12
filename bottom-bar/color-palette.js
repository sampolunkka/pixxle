// The bottom bar's colour palette: it owns the swatch buttons, which of them
// hold the primary and the secondary role, and the colour a tool asks for.
// Selection lives in fields (`primary` / `secondary`, each a `{swatch, hex, color}`
// record) and the `.active-primary` / `.active-secondary` classes the CSS styles
// are derived from that state, so the left-click and the right-click handler are
// one routine instead of two mirrored copies of class juggling.
import {makeRandomHex, sixBitHexTo0xColor} from "../color.js";
import {MouseButton} from "../const.js";

export class ColorPalette {
    // `#records` maps each swatch element to its colour record; `#built` makes
    // init() idempotent, as the other panels' init() does.
    #records = new Map();
    #built = false;

    constructor(paletteElement, colors) {
        this.paletteElement = paletteElement;
        // Copied, so `index.js`'s own array is never mutated behind its back, and
        // kept in the same order as the visible swatches: the two cannot diverge.
        this.colors = [...colors];

        // The two selected swatches; `color` is the parsed 0xRRGGBBAA, cached once
        // per swatch so a pointer event never re-parses a hex.
        this.primary = undefined;
        this.secondary = undefined;

        this.addColorButton = undefined;
    }

    // Builds the `+` button and the swatch row and registers every listener; the
    // constructor no longer touches the DOM. Called once by `index.js`.
    init() {
        if (this.#built) return;
        this.#built = true;

        this.addColorButton = this.#createAddColorButton();
        for (const hex of this.colors) {
            this.#insertSwatch(hex, { at: 'end', animate: false });
        }

        // The default primary is the first swatch, found by class: the old
        // `children[1]` meant "after the add button" only by insertion order.
        this.#select('primary', this.#firstSwatch());
    }

    // Add a colour to the palette. `at` makes explicit what `if (append ||
    // this.colors.length < 1)` left implicit (that test was always true, since
    // `addColor` pushed first): the `+` button starts a new colour into the row,
    // building the palette itself appends.
    addColor(hex, { at = 'end', animate = true } = {}) {
        const swatch = this.#insertSwatch(hex, { at, animate });
        this.colors.splice(this.#colorIndex(swatch), 0, hex);
        return swatch;
    }

    // The colour tools read: never null after init(), and free of hex parsing.
    getPrimaryColor() {
        return this.primary ? this.primary.color : null;
    }

    getSecondaryColor() {
        return this.secondary ? this.secondary.color : null;
    }

    // The eyedropper path: the primary keeps its swatch but changes colour, so
    // the record, the element and `this.colors` all move together (the old
    // version touched only the element). A hex string is required, matching what
    // the palette stores; an eyedropper that grows into the app has to convert
    // its 0xRRGGBBAA pixel with `intToSixBitHex` first.
    setPrimaryColor(hex) {
        if (typeof hex !== 'string') {
            throw new TypeError(`setPrimaryColor expects a hex string, got ${hex}`);
        }
        if (!this.primary) return;
        this.#recolor(this.primary, hex);
    }

    // The one selection routine behind both mouse buttons. `role` is the role the
    // click assigns (left button -> primary, right button -> secondary); picking
    // the swatch that currently holds the other role swaps the two, exactly as
    // the duplicated handlers did.
    #select(role, swatch) {
        const picked = this.#records.get(swatch);
        if (!picked) return;

        const other = role === 'primary' ? 'secondary' : 'primary';
        if (this[other] === picked) {
            // The colour losing this role does not vanish, it moves to the other.
            this[other] = this[role];
        }
        this[role] = picked;
        this.#syncClasses();
    }

    // Both classes are derived from the two fields on every selection, so they
    // cannot accumulate on a swatch that is no longer chosen.
    #syncClasses() {
        for (const swatch of this.#records.keys()) {
            swatch.classList.toggle('active-primary', swatch === this.primary?.swatch);
            swatch.classList.toggle('active-secondary', swatch === this.secondary?.swatch);
        }
    }

    #insertSwatch(hex, { at = 'end', animate = true } = {}) {
        const swatch = document.createElement('button');
        swatch.classList.add('button-swatch');
        if (animate) {
            // The pop-in is `.swatch-enter` (styles.css:305); dropping it on the
            // next frame starts the transition. No width is written on the bar —
            // the old inline-width dance could leave a stuck `width` when no
            // CSS transition ran, and forced a reflow per added swatch.
            swatch.classList.add('swatch-enter');
            requestAnimationFrame(() => swatch.classList.remove('swatch-enter'));
        }
        swatch.dataset.color = hex;
        swatch.style.backgroundColor = hex;

        const record = { swatch, hex, color: sixBitHexTo0xColor(hex) };
        this.#records.set(swatch, record);
        this.#wireSwatch(swatch);

        const first = this.#firstSwatch();
        if (at === 'start' && first) {
            this.paletteElement.insertBefore(swatch, first);
        } else {
            this.paletteElement.appendChild(swatch);
        }
        return swatch;
    }

    #wireSwatch(swatch) {
        // LMB picks the primary colour.
        swatch.addEventListener('click', (e) => {
            if (e.button !== MouseButton.LEFT) return;
            this.#select('primary', swatch);
        });
        // RMB picks the secondary colour.
        swatch.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.#select('secondary', swatch);
        });
    }

    #createAddColorButton() {
        const button = document.createElement('button');
        button.textContent = '+';
        button.classList.add('button-swatch', 'button-add-item');
        button.id = 'add-color-button';
        button.addEventListener('click', () => {
            // A random colour per press, entering at the start of the row.
            this.addColor(makeRandomHex(40, 220), { at: 'start' });
        });
        this.paletteElement.appendChild(button);
        return button;
    }

    // The swatch row only: the `+` button carries `button-swatch` for its styling
    // but is not a colour, hence the `:not(.button-add-item)` part.
    #swatchElements() {
        return [...this.paletteElement.querySelectorAll('.button-swatch:not(.button-add-item)')];
    }

    #firstSwatch() {
        return this.#swatchElements()[0] ?? null;
    }

    // Position of a swatch within the row, which is also its index in `colors`.
    #colorIndex(swatch) {
        return this.#swatchElements().indexOf(swatch);
    }

    #recolor(record, hex) {
        record.hex = hex;
        record.color = sixBitHexTo0xColor(hex);
        record.swatch.dataset.color = hex;
        record.swatch.style.backgroundColor = hex;
        const index = this.#colorIndex(record.swatch);
        if (index >= 0) this.colors[index] = hex;
    }
}