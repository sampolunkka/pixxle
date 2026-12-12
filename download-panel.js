import {Debug} from './debug.js';

export class DownloadPanel {
    constructor({ inputController, pixelGrid, workspace, saveButton, downloadForm, cancelDownloadButton, filenameInput }) {
        Object.assign(this, { inputController, pixelGrid, workspace, saveButton, downloadForm, cancelDownloadButton, filenameInput });
    }

    init() {
        if (this.listenersReady) return;
        this.saveButton.addEventListener('click', () => this.open());
        // #download-button is a type="submit" inside #download-form: the save runs
        // on form submit, while #save-button only opens the modal.
        this.downloadForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.save();
        });
        this.cancelDownloadButton.addEventListener('click', () => this.cancel());
        this.listenersReady = true;
    }

    open() {
        this.inputController.disableInput = true;
        this.pixelGrid.classList.add('hidden');
        this.downloadForm.classList.remove('hidden');
    }

    close() {
        this.inputController.disableInput = false;
        this.pixelGrid.classList.remove('hidden');
        this.downloadForm.classList.add('hidden');
    }

    cancel() {
        this.filenameInput.value = '';
        this.close();
    }

    save() {
        if (this.workspace.width === null) return this.cancel();

        const filename = this.filenameInput.value || 'untitled.png';
        const compositeCanvas = new OffscreenCanvas(this.workspace.width, this.workspace.height);
        const ctx = compositeCanvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        for (const layer of this.workspace.layers) {
            ctx.drawImage(layer.canvas, 0, 0);
        }

        Debug.log('download', 'composite', filename);
        compositeCanvas.convertToBlob()
            .then(blob => {
                const objectUrl = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = objectUrl;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                link.remove();
                URL.revokeObjectURL(objectUrl);
                this.close();
            })
            .catch(() => this.close());
    }
}
