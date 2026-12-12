export class ToolPanel {
    constructor({ toolManager, toolButtons, sizeInput, shapeSelect }) {
        this.toolManager = toolManager;
        this.toolButtons = [...toolButtons];
        this.sizeInput = sizeInput;
        this.shapeSelect = shapeSelect;

        this.wired = false;
    }

    init() {
        if (this.wired) return; // the setup form can be submitted more than once
        this.wired = true;

        for (const btn of this.toolButtons) {
            if (btn.classList.contains('disabled')) continue;
            btn.addEventListener('click', () => this.select(btn.dataset.tool));
        }

        this.sizeInput.addEventListener('input', () =>
            this.toolManager.setActiveToolSize(this.sizeInput.value));
        this.shapeSelect.addEventListener('change', () =>
            this.toolManager.setActiveToolShape(this.shapeSelect.value));

        this.syncActiveClass();
    }

    select(name) {
        this.toolManager.setActiveTool(name);
        this.syncActiveClass();
    }

    // The active class is derived from the manager's state, never tracked separately
    syncActiveClass() {
        for (const btn of this.toolButtons) {
            btn.classList.toggle('active', btn.dataset.tool === this.toolManager.activeToolName);
        }
    }
}
