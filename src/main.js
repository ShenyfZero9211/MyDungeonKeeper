import { GridManager, TILE_TYPES } from './GridManager.js';
import { MinionAI } from './MinionAI.js';
import { InteractionHandler } from './InteractionHandler.js';

class GameEngine {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.lastTime = 0;
        this.tileSize = 40;
        this.gridWidth = 25;
        this.gridHeight = 25;
        this.shakeTimer = 0;
        
        this.setupCanvas();
        this.gridManager = new GridManager(this.gridWidth, this.gridHeight, this.tileSize);
        this.minions = [];
        this.initMinions(5);
        this.interactionHandler = new InteractionHandler(this.canvas, this.gridManager, this.minions);
        
        this.particles = [];
        this.bindEvents();
        window.requestAnimationFrame(this.loop.bind(this));
    }

    setupCanvas() {
        this.canvas.width = this.gridWidth * this.tileSize;
        this.canvas.height = this.gridHeight * this.tileSize;
    }

    initMinions(count) {
        for (let i = 0; i < count; i++) {
            // Spawn in the floor area (around 7, 7)
            this.minions.push(new MinionAI(7 + Math.random() * 2, 7 + Math.random() * 2, i));
        }
    }

    bindEvents() {
        window.addEventListener('slap', (e) => {
            this.shakeTimer = 0.2;
            this.spawnParticles(e.detail.x, e.detail.y, '#ef4444', 15);
        });
    }

    spawnParticles(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                radius: Math.random() * 4 + 1,
                life: 1.0,
                color
            });
        }
    }

    loop(timestamp) {
        let dt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        // Cap dt to prevent huge jumps (e.g., when browser is backgrounded)
        if (dt > 0.1) dt = 0.1;

        this.update(dt || 0);
        this.render();

        window.requestAnimationFrame(this.loop.bind(this));
    }

    update(dt) {
        this.gridManager.update(dt);
        this.minions.forEach(minion => minion.update(dt, this.gridManager));

        // Global effects
        if (this.shakeTimer > 0) this.shakeTimer -= dt;

        // Particle update
        this.particles = this.particles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.2; // Gravity
            p.life -= dt * 2;
            return p.life > 0;
        });

        // UI Update
        document.getElementById('job-count').innerText = `Tasks: ${this.gridManager.getMarkedTiles().length}`;
    }

    render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        ctx.save();
        if (this.shakeTimer > 0) {
            ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
        }

        // 1. Render Grid
        for (let y = 0; y < this.gridHeight; y++) {
            for (let x = 0; x < this.gridWidth; x++) {
                const tile = this.gridManager.getTile(x, y);
                this.drawTile(x, y, tile);
            }
        }

        // 2. Render Minions
        this.minions.forEach(minion => this.drawMinion(minion));

        // 3. Render Particles
        this.particles.forEach(p => {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius * p.life, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.restore();
    }

    drawTile(x, y, tile) {
        const ctx = this.ctx;
        const tx = x * this.tileSize;
        const ty = y * this.tileSize;
        const isWall = tile.type !== TILE_TYPES.FLOOR;

        // Base color
        if (tile.type === TILE_TYPES.FLOOR) ctx.fillStyle = '#1e293b';
        else if (tile.type === TILE_TYPES.EARTH) ctx.fillStyle = '#422006';
        else if (tile.type === TILE_TYPES.GOLD) ctx.fillStyle = '#f59e0b';
        else if (tile.type === TILE_TYPES.ROCK) ctx.fillStyle = '#1e1b4b';

        ctx.fillRect(tx, ty, this.tileSize, this.tileSize);

        // Grid lines (subtle)
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.strokeRect(tx, ty, this.tileSize, this.tileSize);

        // Highlight walls (Top shadow effect)
        if (isWall) {
             ctx.fillStyle = 'rgba(255,255,255,0.05)';
             ctx.fillRect(tx, ty, this.tileSize, 2);
             ctx.fillStyle = 'rgba(0,0,0,0.3)';
             ctx.fillRect(tx, ty + this.tileSize - 4, this.tileSize, 4);
        }

        // Marked overlay
        if (tile.marked) {
            const glow = Math.sin(Date.now() / 200) * 0.2 + 0.3;
            ctx.fillStyle = `rgba(239, 68, 68, ${glow})`;
            ctx.fillRect(tx + 2, ty + 2, this.tileSize - 4, this.tileSize - 4);
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            ctx.strokeRect(tx + 4, ty + 4, this.tileSize - 8, this.tileSize - 8);
        }

        // Flash effect
        if (tile.flash > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${tile.flash * 0.5})`;
            ctx.fillRect(tx, ty, this.tileSize, this.tileSize);
        }
    }

    drawMinion(minion) {
        const ctx = this.ctx;
        const mx = minion.x * this.tileSize;
        const my = minion.y * this.tileSize;

        ctx.save();
        ctx.translate(mx, my);

        // Slap glow
        if (minion.slapBoost > 1) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#ef4444';
        }

        // Imp Body (Modern rounded look)
        ctx.fillStyle = minion.slapBoost > 1 ? '#ef4444' : '#6366f1';
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(-4, -6, 2, 0, Math.PI * 2);
        ctx.arc(4, -6, 2, 0, Math.PI * 2);
        ctx.fill();

        // Horns/Ears
        ctx.beginPath();
        ctx.moveTo(-10, -10); ctx.lineTo(-12, -18); ctx.lineTo(-6, -15);
        ctx.moveTo(10, -10); ctx.lineTo(12, -18); ctx.lineTo(6, -15);
        ctx.fill();

        // Work progress / Action
        if (minion.state === 'work') {
            const angle = Math.sin(Date.now() / 50) * 0.5;
            ctx.rotate(angle);
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, 0); ctx.lineTo(15, -10);
            ctx.stroke();
            
            // Digging debris
            if (Math.random() > 0.8) {
                this.spawnParticles(mx, my, '#422006', 1);
            }
        }

        ctx.restore();
    }
}

// Start Engine
document.addEventListener('DOMContentLoaded', () => {
    new GameEngine();
});
