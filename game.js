// game.js

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const moneyDisplay = document.getElementById('money');
const livesDisplay = document.getElementById('lives');
const placeTowerBtn = document.getElementById('placeTowerBtn');

// Game Constants
const TILE_SIZE = 40;
const MAP_WIDTH = canvas.width / TILE_SIZE;
const MAP_HEIGHT = canvas.height / TILE_SIZE;
const TOWER_COST = 25;

// Game State
let money = 100;
let lives = 10;
let towers = [];
let enemies = [];
let wave = 0;
let placingTower = false;

// Map Definition (0: empty, 1: path, 2: tower placement)
// This is a very simple example map.
// The path goes from left to right.
const gameMap = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // Enemy path
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
];

// Pathfinding (simple linear path for now)
const path = [];
for (let i = 0; i < MAP_WIDTH; i++) {
    path.push({ x: i * TILE_SIZE + TILE_SIZE / 2, y: 5 * TILE_SIZE + TILE_SIZE / 2 });
}

// Enemy Class
class Enemy {
    constructor(x, y, health, speed) {
        this.x = x;
        this.y = y;
        this.health = health;
        this.speed = speed;
        this.pathIndex = 0;
        this.radius = TILE_SIZE / 3;
        this.color = 'red';
    }

    update() {
        if (this.pathIndex < path.length) {
            const target = path[this.pathIndex];
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < this.speed) {
                this.x = target.x;
                this.y = target.y;
                this.pathIndex++;
            } else {
                this.x += (dx / distance) * this.speed;
                this.y += (dy / distance) * this.speed;
            }
        } else {
            // Enemy reached the end
            lives--;
            updateUI();
            return true; // Indicate enemy reached end
        }
        return false;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.strokeStyle = 'black';
        ctx.stroke();

        // Health bar
        const barWidth = TILE_SIZE * 0.8;
        const barHeight = 5;
        const healthPercentage = this.health / 100; // Assuming max health is 100 for now
        ctx.fillStyle = 'red';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - barHeight - 2, barWidth, barHeight);
        ctx.fillStyle = 'green';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - barHeight - 2, barWidth * healthPercentage, barHeight);
    }
}

// Tower Class
class Tower {
    constructor(x, y) {
        this.x = x; // Center x of the tile
        this.y = y; // Center y of the tile
        this.range = TILE_SIZE * 3; // 3 tiles range
        this.damage = 40;
        this.fireRate = 60; // Frames between shots
        this.lastShot = 0;
        this.color = 'blue';
        this.radius = TILE_SIZE / 2 - 5;
    }

    update(enemies) {
        this.lastShot++;
        if (this.lastShot >= this.fireRate) {
            const target = this.findTarget(enemies);
            if (target) {
                this.shoot(target);
                this.lastShot = 0;
            }
        }
    }

    findTarget(enemies) {
        for (const enemy of enemies) {
            const dx = enemy.x - this.x;
            const dy = enemy.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < this.range) {
                return enemy; // Target the first enemy in range
            }
        }
        return null;
    }

    shoot(target) {
        target.health -= this.damage;
        // console.log(`Tower shot enemy, new health: ${target.health}`);
    }

    draw() {
        // Draw tower body
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.strokeStyle = 'black';
        ctx.stroke();

        // Draw range circle (for debugging/placement)
        if (placingTower) {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(0, 0, 255, 0.3)';
            ctx.stroke();
        }
    }
}

// Game Functions
function updateUI() {
    moneyDisplay.textContent = money;
    livesDisplay.textContent = lives;
    placeTowerBtn.disabled = money < TOWER_COST;
}

function drawMap() {
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const tileType = gameMap[y][x];
            ctx.beginPath();
            ctx.rect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            if (tileType === 1) {
                ctx.fillStyle = '#aaffaa'; // Path
            } else if (tileType === 2) {
                ctx.fillStyle = '#ccccff'; // Tower placement (not used in this simple map yet)
            } else {
                ctx.fillStyle = '#dddddd'; // Empty
            }
            ctx.fill();
            ctx.strokeStyle = '#999999';
            ctx.stroke();
        }
    }
}

function spawnEnemy() {
    // Spawn at the start of the path
    const startPoint = path[0];
    enemies.push(new Enemy(startPoint.x, startPoint.y, 100, 1));
}

let enemySpawnTimer = 0;
const ENEMY_SPAWN_INTERVAL = 240; // Spawn every 4 seconds (60 frames per second)

function update() {
    // Update enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        if (enemy.update()) { // If enemy reached end
            enemies.splice(i, 1);
            if (lives <= 0) {
                alert('遊戲結束！');
                // Optionally reset game or show game over screen
                return; // Stop updating
            }
        } else if (enemy.health <= 0) {
            money += 10; // Reward for killing enemy
            updateUI();
            enemies.splice(i, 1);
        }
    }

    // Update towers
    towers.forEach(tower => tower.update(enemies));

    // Spawn enemies
    enemySpawnTimer++;
    if (enemySpawnTimer >= ENEMY_SPAWN_INTERVAL) {
        spawnEnemy();
        enemySpawnTimer = 0;
    }

    // Check for game over
    if (lives <= 0) {
        alert('遊戲結束！');
        // Optionally reset game or show game over screen
        return; // Stop updating
    }

    requestAnimationFrame(draw);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height); // Clear canvas

    drawMap();

    towers.forEach(tower => tower.draw());
    enemies.forEach(enemy => enemy.draw());

    requestAnimationFrame(update); // Call update after drawing
}

// Event Listeners
placeTowerBtn.addEventListener('click', () => {
    if (money >= TOWER_COST) {
        placingTower = !placingTower; // Toggle placing mode
        placeTowerBtn.textContent = placingTower ? '取消放置' : `放置塔 (費用: ${TOWER_COST})`;
        if (placingTower) {
            canvas.style.cursor = 'crosshair';
        } else {
            canvas.style.cursor = 'default';
        }
    } else {
        alert('金錢不足！');
    }
});

canvas.addEventListener('click', (event) => {
    if (placingTower) {
        const rect = canvas.getBoundingClientRect();
        const mouseX = event.clientX - rect.left;
        const mouseY = event.clientY - rect.top;

        const gridX = Math.floor(mouseX / TILE_SIZE);
        const gridY = Math.floor(mouseY / TILE_SIZE);

        // Check if the clicked tile is a valid placement spot (not on path)
        if (gridY >= 0 && gridY < MAP_HEIGHT && gridX >= 0 && gridX < MAP_WIDTH && gameMap[gridY][gridX] === 0) {
            // Check if a tower already exists at this spot
            const existingTower = towers.find(t =>
                Math.floor(t.x / TILE_SIZE) === gridX && Math.floor(t.y / TILE_SIZE) === gridY
            );

            if (!existingTower) {
                const towerX = gridX * TILE_SIZE + TILE_SIZE / 2;
                const towerY = gridY * TILE_SIZE + TILE_SIZE / 2;
                towers.push(new Tower(towerX, towerY));
                money -= TOWER_COST;
                updateUI();
                placingTower = false; // Exit placing mode after placement
                placeTowerBtn.textContent = `放置塔 (費用: ${TOWER_COST})`;
                canvas.style.cursor = 'default';
            } else {
                alert('此處已有塔！');
            }
        } else {
            alert('無法在此處放置塔！');
        }
    }
});

// Initial setup
updateUI();
draw(); // Start the game loop
