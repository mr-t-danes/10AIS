class TankGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        this.player = {
            x: this.width / 2,
            y: this.height - 60,
            width: 40,
            height: 40,
            speed: 5,
            color: '#4CAF50',
            direction: 0
        };
        
        this.enemies = [];
        this.bullets = [];
        this.enemyBullets = [];
        this.score = 0;
        this.lives = 3;
        this.gameRunning = false;
        this.paused = false;
        this.keys = {};
        
        this.enemySpawnTimer = 0;
        this.enemySpawnInterval = 120;
        this.enemySpeed = 1;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.updateUI();
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            if (e.key === ' ') {
                e.preventDefault();
                this.playerShoot();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('pauseBtn').addEventListener('click', () => {
            this.togglePause();
        });
    }
    
    startGame() {
        this.gameRunning = true;
        this.paused = false;
        this.score = 0;
        this.lives = 3;
        this.enemies = [];
        this.bullets = [];
        this.enemyBullets = [];
        this.player.x = this.width / 2;
        this.player.y = this.height - 60;
        this.updateUI();
        this.gameLoop();
    }
    
    togglePause() {
        if (this.gameRunning) {
            this.paused = !this.paused;
            if (!this.paused) {
                this.gameLoop();
            }
        }
    }
    
    gameLoop() {
        if (!this.gameRunning || this.paused) return;
        
        this.update();
        this.draw();
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        this.handleInput();
        this.updateBullets();
        this.updateEnemyBullets();
        this.updateEnemies();
        this.spawnEnemies();
        this.checkCollisions();
        this.updateUI();
        
        if (this.lives <= 0) {
            this.gameOver();
        }
    }
    
    handleInput() {
        if (this.keys['a'] && this.player.x > 0) {
            this.player.x -= this.player.speed;
            this.player.direction = -1;
        }
        if (this.keys['d'] && this.player.x < this.width - this.player.width) {
            this.player.x += this.player.speed;
            this.player.direction = 1;
        }
        if (this.keys['w'] && this.player.y > this.height / 2) {
            this.player.y -= this.player.speed;
        }
        if (this.keys['s'] && this.player.y < this.height - this.player.height) {
            this.player.y += this.player.speed;
        }
    }
    
    playerShoot() {
        if (!this.gameRunning || this.paused) return;
        
        this.bullets.push({
            x: this.player.x + this.player.width / 2 - 2,
            y: this.player.y,
            width: 4,
            height: 10,
            speed: 8,
            color: '#ffeb3b'
        });
    }
    
    updateBullets() {
        this.bullets = this.bullets.filter(bullet => {
            bullet.y -= bullet.speed;
            return bullet.y > -bullet.height;
        });
    }
    
    updateEnemyBullets() {
        this.enemyBullets = this.enemyBullets.filter(bullet => {
            bullet.y += bullet.speed;
            return bullet.y < this.height;
        });
    }
    
    updateEnemies() {
        this.enemies.forEach(enemy => {
            enemy.x += enemy.speedX;
            
            if (enemy.x <= 0 || enemy.x >= this.width - enemy.width) {
                enemy.speedX = -enemy.speedX;
                enemy.y += 20;
            }
            
            if (Math.random() < 0.005) {
                this.enemyShoot(enemy);
            }
        });
        
        this.enemies = this.enemies.filter(enemy => enemy.y < this.height);
    }
    
    spawnEnemies() {
        this.enemySpawnTimer++;
        
        if (this.enemySpawnTimer >= this.enemySpawnInterval) {
            this.enemySpawnTimer = 0;
            
            const enemy = {
                x: Math.random() * (this.width - 40),
                y: 40,
                width: 35,
                height: 35,
                speedX: (Math.random() - 0.5) * 2,
                color: '#f44336',
                points: 100
            };
            
            this.enemies.push(enemy);
        }
    }
    
    enemyShoot(enemy) {
        this.enemyBullets.push({
            x: enemy.x + enemy.width / 2 - 2,
            y: enemy.y + enemy.height,
            width: 4,
            height: 8,
            speed: 3,
            color: '#ff9800'
        });
    }
    
    checkCollisions() {
        this.bullets.forEach((bullet, bulletIndex) => {
            this.enemies.forEach((enemy, enemyIndex) => {
                if (this.isColliding(bullet, enemy)) {
                    this.bullets.splice(bulletIndex, 1);
                    this.enemies.splice(enemyIndex, 1);
                    this.score += enemy.points;
                }
            });
        });
        
        this.enemyBullets.forEach((bullet, bulletIndex) => {
            if (this.isColliding(bullet, this.player)) {
                this.enemyBullets.splice(bulletIndex, 1);
                this.lives--;
            }
        });
        
        this.enemies.forEach((enemy, enemyIndex) => {
            if (this.isColliding(enemy, this.player)) {
                this.enemies.splice(enemyIndex, 1);
                this.lives--;
            }
        });
    }
    
    isColliding(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    draw() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        this.drawBackground();
        this.drawPlayer();
        this.drawEnemies();
        this.drawBullets();
        this.drawEnemyBullets();
        
        if (this.paused) {
            this.drawPausedScreen();
        }
    }
    
    drawBackground() {
        this.ctx.fillStyle = '#2c3e50';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        this.ctx.strokeStyle = '#34495e';
        this.ctx.lineWidth = 1;
        for (let i = 0; i < this.width; i += 40) {
            this.ctx.beginPath();
            this.ctx.moveTo(i, 0);
            this.ctx.lineTo(i, this.height);
            this.ctx.stroke();
        }
        for (let i = 0; i < this.height; i += 40) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, i);
            this.ctx.lineTo(this.width, i);
            this.ctx.stroke();
        }
    }
    
    drawPlayer() {
        this.ctx.save();
        this.ctx.translate(this.player.x + this.player.width / 2, this.player.y + this.player.height / 2);
        
        this.ctx.fillStyle = this.player.color;
        this.ctx.fillRect(-this.player.width / 2, -this.player.height / 2, this.player.width, this.player.height);
        
        this.ctx.fillStyle = '#2e7d32';
        this.ctx.fillRect(-this.player.width / 2 + 5, -this.player.height / 2 + 5, this.player.width - 10, this.player.height - 10);
        
        this.ctx.fillStyle = '#81c784';
        this.ctx.fillRect(-3, -this.player.height / 2 - 8, 6, 12);
        
        this.ctx.restore();
    }
    
    drawEnemies() {
        this.enemies.forEach(enemy => {
            this.ctx.fillStyle = enemy.color;
            this.ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
            
            this.ctx.fillStyle = '#c62828';
            this.ctx.fillRect(enemy.x + 5, enemy.y + 5, enemy.width - 10, enemy.height - 10);
            
            this.ctx.fillStyle = '#ef5350';
            this.ctx.fillRect(enemy.x + enemy.width / 2 - 3, enemy.y + enemy.height, 6, 8);
        });
    }
    
    drawBullets() {
        this.bullets.forEach(bullet => {
            this.ctx.fillStyle = bullet.color;
            this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        });
    }
    
    drawEnemyBullets() {
        this.enemyBullets.forEach(bullet => {
            this.ctx.fillStyle = bullet.color;
            this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        });
    }
    
    drawPausedScreen() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        this.ctx.fillStyle = 'white';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('PAUSED', this.width / 2, this.height / 2);
        
        this.ctx.font = '24px Arial';
        this.ctx.fillText('Click Pause to Resume', this.width / 2, this.height / 2 + 40);
    }
    
    gameOver() {
        this.gameRunning = false;
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        this.ctx.fillStyle = 'white';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('GAME OVER', this.width / 2, this.height / 2 - 40);
        
        this.ctx.font = '32px Arial';
        this.ctx.fillText(`Final Score: ${this.score}`, this.width / 2, this.height / 2 + 20);
        
        this.ctx.font = '24px Arial';
        this.ctx.fillText('Click Start to Play Again', this.width / 2, this.height / 2 + 60);
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('lives').textContent = this.lives;
    }
}

const game = new TankGame();
