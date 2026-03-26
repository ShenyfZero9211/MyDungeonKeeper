export class InteractionHandler {
    constructor(canvas, gridManager, minions) {
        this.canvas = canvas;
        this.gridManager = gridManager;
        this.minions = minions;
        this.isMouseDown = false;
        this.lastX = -1;
        this.lastY = -1;
        this.mode = 'mark'; // mark or unmark
        this.init();
    }

    init() {
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        window.addEventListener('mouseup', () => this.isMouseDown = false);
    }

    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    }

    handleMouseDown(e) {
        const pos = this.getMousePos(e);
        const tileX = Math.floor(pos.x / this.gridManager.tileSize);
        const tileY = Math.floor(pos.y / this.gridManager.tileSize);

        // Check for slapping minions first
        for (const minion of this.minions) {
            const dx = minion.x - (pos.x / this.gridManager.tileSize);
            const dy = minion.y - (pos.y / this.gridManager.tileSize);
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 1.5) { // Hit box
                minion.slap();
                this.triggerSlapEffect(pos.x, pos.y);
                return; // Slapped, don't mark
            }
        }

        const tile = this.gridManager.getTile(tileX, tileY);
        if (tile) {
            this.isMouseDown = true;
            this.mode = tile.marked ? 'unmark' : 'mark';
            this.gridManager.setMarked(tileX, tileY, this.mode === 'mark');
        }
    }

    handleMouseMove(e) {
        if (!this.isMouseDown) return;

        const pos = this.getMousePos(e);
        const tileX = Math.floor(pos.x / this.gridManager.tileSize);
        const tileY = Math.floor(pos.y / this.gridManager.tileSize);

        if (tileX !== this.lastX || tileY !== this.lastY) {
            this.gridManager.setMarked(tileX, tileY, this.mode === 'mark');
            this.lastX = tileX;
            this.lastY = tileY;
        }
    }

    triggerSlapEffect(x, y) {
        // This will be handled by main particles or just a screen shake
        window.dispatchEvent(new CustomEvent('slap', { detail: { x, y } }));
    }
}
