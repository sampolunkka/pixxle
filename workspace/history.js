export class History {
    constructor(limit = 100) {
        this.entries = [];
        this.pointer = -1;
        this.limit = limit;
    }

    // entry = { layerId, delta: { before, after } }
    record(entry) {
        // Entries after the pointer are redo history; a new stroke discards them
        this.entries.length = this.pointer + 1;

        // Keep the applied history within the cap, dropping the oldest entry
        if (this.entries.length >= this.limit) {
            this.entries.shift();
            this.pointer--;
        }

        this.entries.push(entry);
        this.pointer++;
    }

    undoEntry() {
        if (this.pointer < 0) return null;
        return this.entries[this.pointer--];
    }

    redoEntry() {
        if (this.pointer >= this.entries.length - 1) return null;
        return this.entries[++this.pointer];
    }

    // Call when a layer is removed: entries belonging to it can never be applied again
    dropEntriesFor(layerId) {
        const applied = this.entries.slice(0, this.pointer + 1);
        const removedBeforePointer = applied.filter(entry => entry.layerId === layerId).length;

        this.entries = this.entries.filter(entry => entry.layerId !== layerId);
        this.pointer -= removedBeforePointer;
        if (this.entries.length === 0) this.pointer = -1;
    }
}
