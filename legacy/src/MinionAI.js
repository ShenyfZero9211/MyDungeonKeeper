export const MINION_STATES = {
    IDLE: 'idle',
    MOVE: 'move',
    WORK: 'work',
    SLAPPED: 'slapped'
};

export class MinionAI {
    constructor(x, y, id) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.targetX = x;
        this.targetY = y;
        this.state = MINION_STATES.IDLE;
        this.speed = 2.0;
        this.baseSpeed = 2.0;
        this.slapBoost = 1.0;
        this.slapTimer = 0;
        this.currentTask = null;
        this.workProgress = 0;
        this.path = [];
    }

    slap() {
        this.slapBoost = 2.5;
        this.slapTimer = 5.0; // 5 seconds of boost
        this.state = MINION_STATES.SLAPPED;
        // Small recoil
        this.x += (Math.random() - 0.5) * 0.2;
        this.y += (Math.random() - 0.5) * 0.2;
    }

    update(dt, gridManager) {
        // Update slap boost
        if (this.slapTimer > 0) {
            this.slapTimer -= dt;
            if (this.slapTimer <= 0) {
                this.slapBoost = 1.0;
                this.slapTimer = 0;
            }
        }

        const effectiveSpeed = this.baseSpeed * this.slapBoost;

        switch (this.state) {
            case MINION_STATES.IDLE:
            case MINION_STATES.SLAPPED:
                this.findTask(gridManager);
                break;

            case MINION_STATES.MOVE:
                this.moveToTarget(dt, effectiveSpeed, gridManager);
                break;

            case MINION_STATES.WORK:
                this.doWork(dt, gridManager);
                break;
        }
    }

    findTask(gridManager) {
        const marked = gridManager.getMarkedTiles();
        if (marked.length === 0) return;

        // Proximity-based task selection: Sort by distance and pick the closest
        marked.sort((a, b) => {
            const distA = Math.hypot(a.x - this.x, a.y - this.y);
            const distB = Math.hypot(b.x - this.x, b.y - this.y);
            return distA - distB;
        });

        // Pick from the top 2 closest to maintain some natural variation, but favor proximity
        const candidateCount = Math.min(2, marked.length);
        const task = marked[Math.floor(Math.random() * candidateCount)];
        this.currentTask = task;
        
        // Find path to an ADJACENT walkable tile of the task
        this.path = this.calculatePath(task.x, task.y, gridManager);
        
        if (this.path && this.path.length > 0) {
            this.state = MINION_STATES.MOVE;
        } else {
            this.currentTask = null;
            this.state = MINION_STATES.IDLE;
        }
    }

    calculatePath(targetX, targetY, gridManager) {
        const startX = Math.floor(this.x);
        const startY = Math.floor(this.y);
        
        // BFS to find shortest path to ANY neighbor of (targetX, targetY) that is walkable
        const queue = [[{ x: startX, y: startY, path: [] }]];
        const visited = new Set();
        visited.add(`${startX},${startY}`);

        const neighborsOfTarget = gridManager.getNeighbors(targetX, targetY);
        const targetNodes = neighborsOfTarget.filter(n => gridManager.isWalkable(n.x, n.y));
        
        if (targetNodes.length === 0) {
            // Task is unreachable for now
            return null;
        }

        const isTarget = (x, y) => targetNodes.some(n => n.x === x && n.y === y);

        // Standard BFS
        let head = 0;
        const q = [{ x: startX, y: startY, path: [] }];
        
        while (head < q.length) {
            const { x, y, path } = q[head++];
            
            if (isTarget(x, y)) {
                return [...path, { x, y }];
            }

            const neighbors = gridManager.getNeighbors(x, y);
            for (const n of neighbors) {
                if (!visited.has(`${n.x},${n.y}`) && gridManager.isWalkable(n.x, n.y)) {
                    visited.add(`${n.x},${n.y}`);
                    q.push({ x: n.x, y: n.y, path: [...path, { x: n.x, y: n.y }] });
                }
            }
            
            // Limit search depth to prevent hangs
            if (q.length > 400) break;
        }

        return null;
    }

    moveToTarget(dt, speed, gridManager) {
        if (!this.currentTask || !this.path || this.path.length === 0) {
            this.state = MINION_STATES.IDLE;
            return;
        }

        // Move towards the first waypoint in path
        const waypoint = this.path[0];
        const targetX = waypoint.x + 0.5; // Center of tile
        const targetY = waypoint.y + 0.5;
        
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 0.1) {
            // Reached waypoint
            this.path.shift();
            if (this.path.length === 0) {
                this.state = MINION_STATES.WORK;
            }
            return;
        }

        this.x += (dx / dist) * speed * dt;
        this.y += (dy / dist) * speed * dt;
    }

    doWork(dt, gridManager) {
        if (!this.currentTask) {
            this.state = MINION_STATES.IDLE;
            return;
        }

        const tile = gridManager.getTile(this.currentTask.x, this.currentTask.y);
        if (!tile || !tile.marked || tile.type === 0) { // tile.type === FLOOR
            this.currentTask = null;
            this.state = MINION_STATES.IDLE;
            this.path = [];
            return;
        }

        // Mining speed
        const digPower = 20 * this.slapBoost; 
        const finished = gridManager.dig(this.currentTask.x, this.currentTask.y, digPower * dt);
        
        if (finished) {
            this.currentTask = null;
            this.state = MINION_STATES.IDLE;
            this.path = [];
        }
    }
}
