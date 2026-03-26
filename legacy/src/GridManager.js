export const TILE_TYPES = {
    FLOOR: 0,
    EARTH: 1,
    GOLD: 2,
    ROCK: 3,
    VOID: 4
};

export class GridManager {
    constructor(width, height, tileSize) {
        this.width = width;
        this.height = height;
        this.tileSize = tileSize;
        this.grid = [];
        this.init();
    }

    init() {
        for (let y = 0; y < this.height; y++) {
            this.grid[y] = [];
            for (let x = 0; x < this.width; x++) {
                // Initial world: random earth and gold, rock at edges
                let type = TILE_TYPES.EARTH;
                if (x === 0 || x === this.width - 1 || y === 0 || y === this.height - 1) {
                    type = TILE_TYPES.ROCK;
                } else if (Math.random() > 0.95) {
                    type = TILE_TYPES.GOLD;
                } else if (x > 5 && x < 10 && y > 5 && y < 10) {
                    type = TILE_TYPES.FLOOR; // Starting room
                }

                this.grid[y][x] = {
                    type,
                    health: type === TILE_TYPES.EARTH ? 100 : (type === TILE_TYPES.GOLD ? 200 : Infinity),
                    marked: false,
                    flash: 0 // For visual feedback when marking
                };
            }
        }
    }

    getTile(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return null;
        return this.grid[y][x];
    }

    setMarked(x, y, value) {
        const tile = this.getTile(x, y);
        if (tile && (tile.type === TILE_TYPES.EARTH || tile.type === TILE_TYPES.GOLD)) {
            tile.marked = value;
            if (value) tile.flash = 1.0;
        }
    }

    dig(x, y, amount) {
        const tile = this.getTile(x, y);
        if (tile && tile.marked) {
            tile.health -= amount;
            if (tile.health <= 0) {
                tile.type = TILE_TYPES.FLOOR;
                tile.marked = false;
                tile.health = 0;
                return true; // Tile broke
            }
        }
        return false;
    }

    update(dt) {
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.grid[y][x].flash > 0) {
                    this.grid[y][x].flash -= dt * 2;
                }
            }
        }
    }

    getMarkedTiles() {
        const marked = [];
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.grid[y][x].marked) {
                    marked.push({ x, y });
                }
            }
        }
        return marked;
    }

    isWalkable(x, y) {
        const tile = this.getTile(x, y);
        return tile && tile.type === TILE_TYPES.FLOOR;
    }

    getNeighbors(x, y) {
        const neighbors = [];
        const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
        for (const [dx, dy] of dirs) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
                neighbors.push({ x: nx, y: ny });
            }
        }
        return neighbors;
    }
}
