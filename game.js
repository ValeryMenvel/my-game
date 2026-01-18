// ===== КОНФИГУРАЦИЯ ИГРЫ =====
const CONFIG = {
    DEBUG: true, // Включить отладочную информацию
    PLAYER_SPEED: 8,
    BULLET_SPEED: 12,
    ENEMY_SPEED_MIN: 2,
    ENEMY_SPEED_MAX: 5,
    ENEMY_SPAWN_INTERVAL: 1500, // мс
    PLAYER_LIVES: 3,
    LEVEL_SCORE: 1000, // очков для нового уровня
    STAR_COUNT: 100,
    PARTICLE_COUNT: 20
};

// ===== ОСНОВНОЙ КЛАСС ИГРЫ =====
class SpaceGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Состояние игры
        this.gameState = 'menu'; // menu, playing, paused, gameOver
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('space_game_high_score')) || 0;
        this.level = 1;
        this.lives = CONFIG.PLAYER_LIVES;
        
        // Игровые объекты
        this.player = null;
        this.enemies = [];
        this.bullets = [];
        this.stars = [];
        this.particles = [];
        
        // Управление
        this.keys = {};
        this.touchStartX = 0;
        this.touchStartY = 0;
        
        // Время
        this.lastTime = 0;
        this.deltaTime = 0;
        this.enemySpawnTimer = 0;
        this.gameTime = 0;
        
        // Анимация
        this.animationId = null;
        
        // Инициализация
        this.init();
    }
    
    // ===== ИНИЦИАЛИЗАЦИЯ =====
    init() {
        console.log('🎮 Инициализация игры...');
        
        // Настройка canvas
        this.setupCanvas();
        
        // Создание игровых объектов
        this.createPlayer();
        this.createStars();
        
        // Настройка управления
        this.setupControls();
        
        // Настройка UI
        this.updateUI();
        
        // Начальное состояние - меню
        this.showMenu();
        
        // Запуск игрового цикла
        this.startGameLoop();
        
        console.log('✅ Игра инициализирована');
    }
    
    setupCanvas() {
        // Функция обновления размеров canvas
        const resizeCanvas = () => {
            // Получаем размеры окна
            const width = window.innerWidth;
            const height = window.innerHeight;
            
            // Устанавливаем размеры canvas
            this.canvas.width = width;
            this.canvas.height = height;
            
            // Для Retina дисплеев (iPhone)
            const dpr = window.devicePixelRatio || 1;
            this.canvas.width = width * dpr;
            this.canvas.height = height * dpr;
            //this.ctx.scale(dpr, dpr);
            
            // CSS размеры для отображения
            this.canvas.style.width = width + 'px';
            this.canvas.style.height = height + 'px';
            
            // Обновляем звезды при изменении размера
            this.createStars();
            
            // Обновляем отладочную информацию
            if (CONFIG.DEBUG) {
                document.getElementById('screen-size').textContent = 
                    `${width}x${height} (${dpr.toFixed(1)}x)`;
            }
            
            console.log(`📐 Canvas: ${width}x${height} (DPR: ${dpr})`);
        };
        
        // Инициализируем размеры
        resizeCanvas();
        
        // Обработчики изменения размера
        window.addEventListener('resize', resizeCanvas);
        window.addEventListener('orientationchange', () => {
            // Ждем завершения поворота
            setTimeout(resizeCanvas, 100);
        });
    }
    
    createPlayer() {
        this.player = {
            x: this.canvas.width / 2 - 25,
            y: this.canvas.height * 0.8,
            width: 50,
            height: 70,
            speed: CONFIG.PLAYER_SPEED,
            color: '#00ff9d',
            lastShot: 0,
            shootCooldown: 300 // мс
        };
    }
    
    createStars() {
        this.stars = [];
        for (let i = 0; i < CONFIG.STAR_COUNT; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                speed: 0.5 + Math.random() * 1.5,
                size: Math.random() * 2 + 0.5,
                brightness: Math.random() * 0.5 + 0.5
            });
        }
    }
    
    setupControls() {
        // Клавиатура для десктопа (оставляем как есть)
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            
            if (e.code === 'Space') {
                e.preventDefault();
                this.shoot();
            }
            
            if (e.code === 'KeyP') {
                this.togglePause();
            }
            
            if (e.code === 'Enter' && this.gameState === 'menu') {
                this.startGame();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        
        // Касания для мобильных - ИСПРАВЛЕННЫЙ ДЛЯ 3.0x
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            
            if (this.gameState === 'playing') {
                const touch = e.touches[0];
                const rect = this.canvas.getBoundingClientRect();
                
                // 1. Получаем координаты касания в CSS-пикселях
                const cssX = touch.clientX - rect.left;
                const cssY = touch.clientY - rect.top;
                
                // 2. Масштабируем X координату для canvas!
                const scaleX = this.canvas.width / rect.width; // 3.0 для iPhone
                const canvasX = cssX * scaleX;
                
                console.log(`📱 CSS X: ${cssX}, Scale: ${scaleX.toFixed(1)}, Canvas X: ${canvasX}`);
                
                // 3. Двигаем игрока с МАСШТАБИРОВАННОЙ координатой
                this.player.x = canvasX - this.player.width / 2;
                
                // 4. Ограничиваем по РЕАЛЬНОМУ размеру canvas
                this.player.x = Math.max(0, 
                    Math.min(this.player.x, this.canvas.width - this.player.width));
                
                // Стрельба (Y уже правильный)
                if (cssY > rect.height * 0.6) {
                    this.shoot();
                }
            }
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            
            if (this.gameState === 'playing') {
                const touch = e.touches[0];
                const rect = this.canvas.getBoundingClientRect();
                
                // ТО ЖЕ САМОЕ масштабирование
                const cssX = touch.clientX - rect.left;
                const scaleX = this.canvas.width / rect.width;
                const canvasX = cssX * scaleX;
                
                this.player.x = canvasX - this.player.width / 2;
                this.player.x = Math.max(0, 
                    Math.min(this.player.x, this.canvas.width - this.player.width));
            }
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
        });
        
        // Добавь вспомогательный метод для ограничения позиции
        this.clampPlayerPosition = (canvasWidth) => {
            this.player.x = Math.max(0, 
                Math.min(this.player.x, canvasWidth - this.player.width));
        };
    }
    
    // ===== УПРАВЛЕНИЕ ИГРОЙ =====
    startGame() {
        if (this.gameState !== 'playing') {
            this.gameState = 'playing';
            this.score = 0;
            this.lives = CONFIG.PLAYER_LIVES;
            this.level = 1;
            this.enemies = [];
            this.bullets = [];
            this.particles = [];
            this.enemySpawnTimer = 0;
            this.gameTime = 0;
            
            // Сбрасываем позицию игрока
            this.player.x = this.canvas.width / 2 - this.player.width / 2;
            this.player.y = this.canvas.height * 0.8;
            
            // Обновляем UI
            this.updateUI();
            
            // Скрываем меню
            document.getElementById('game-menu').style.display = 'none';
            document.getElementById('game-ui').style.display = 'block';
            
            console.log('🚀 Игра началась!');
        }
    }
    
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            console.log('⏸️ Игра на паузе');
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            console.log('▶️ Игра продолжается');
        }
    }
    
    restartGame() {
        this.startGame();
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        
        // Сохраняем рекорд
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('space_game_high_score', this.highScore);
        }
        
        // Показываем экран Game Over
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('best-score').textContent = this.highScore;
        document.getElementById('game-over').style.display = 'flex';
        document.getElementById('game-ui').style.display = 'none';
        
        console.log(`💀 Game Over! Score: ${this.score}, High Score: ${this.highScore}`);
    }
    
    showMenu() {
        this.gameState = 'menu';
        document.getElementById('high-score-value').textContent = this.highScore;
        document.getElementById('game-menu').style.display = 'flex';
        document.getElementById('game-ui').style.display = 'none';
    }
    
    // ===== ИГРОВАЯ ЛОГИКА =====
    update(deltaTime) {
        if (this.gameState !== 'playing') return;
        
        this.gameTime += deltaTime;
        this.enemySpawnTimer += deltaTime;
        
        // Движение игрока (клавиатура)
        if (this.keys.ArrowLeft && this.player.x > 0) {
            this.player.x -= this.player.speed;
        }
        if (this.keys.ArrowRight && this.player.x < this.canvas.width - this.player.width) {
            this.player.x += this.player.speed;
        }
        
        // Стрельба (клавиатура - пробел)
        if (this.keys.Space) {
            this.shoot();
        }
        
        // Спавн врагов
        if (this.enemySpawnTimer >= CONFIG.ENEMY_SPAWN_INTERVAL) {
            this.spawnEnemy();
            this.enemySpawnTimer = 0;
            
            // Ускоряем спавн с уровнем
            CONFIG.ENEMY_SPAWN_INTERVAL = Math.max(500, CONFIG.ENEMY_SPAWN_INTERVAL - 50);
        }
        
        // Обновление пуль
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            this.bullets[i].y -= this.bullets[i].speed;
            
            // Удаляем пули за экраном
            if (this.bullets[i].y < -this.bullets[i].height) {
                this.bullets.splice(i, 1);
            }
        }
        
        // Обновление врагов
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.y += enemy.speed;
            
            // Проверка столкновений с пулями
            for (let j = this.bullets.length - 1; j >= 0; j--) {
                if (this.checkCollision(enemy, this.bullets[j])) {
                    // Уничтожение врага
                    this.createExplosion(enemy.x + enemy.width/2, enemy.y + enemy.height/2);
                    this.enemies.splice(i, 1);
                    this.bullets.splice(j, 1);
                    this.score += 10 * this.level;
                    
                    // Проверка нового уровня
                    if (this.score >= this.level * CONFIG.LEVEL_SCORE) {
                        this.level++;
                        console.log(`⭐ Новый уровень: ${this.level}`);
                    }
                    
                    this.updateUI();
                    break;
                }
            }
            
            // Враг улетел за экран
            if (enemy.y > this.canvas.height) {
                this.enemies.splice(i, 1);
            }
            
            // Столкновение с игроком
            if (this.checkCollision(enemy, this.player)) {
                this.createExplosion(this.player.x + this.player.width/2, this.player.y + this.player.height/2);
                this.enemies.splice(i, 1);
                this.lives--;
                this.updateUI();
                
                if (this.lives <= 0) {
                    this.gameOver();
                }
            }
        }
        
        // Обновление звезд
        for (const star of this.stars) {
            star.y += star.speed;
            if (star.y > this.canvas.height) {
                star.y = 0;
                star.x = Math.random() * this.canvas.width;
            }
        }
        
        // Обновление частиц
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.02;
            
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    spawnEnemy() {
        const size = 30 + Math.random() * 20;
        this.enemies.push({
            x: Math.random() * (this.canvas.width - size),
            y: -size,
            width: size,
            height: size,
            speed: CONFIG.ENEMY_SPEED_MIN + Math.random() * (CONFIG.ENEMY_SPEED_MAX - CONFIG.ENEMY_SPEED_MIN),
            color: `hsl(${Math.random() * 360}, 100%, 60%)`,
            type: Math.random() > 0.7 ? 'fast' : 'normal'
        });
    }
    
    shoot() {
        const now = Date.now();
        if (now - this.player.lastShot < this.player.shootCooldown) return;
        
        this.player.lastShot = now;
        
        this.bullets.push({
            x: this.player.x + this.player.width / 2 - 3,
            y: this.player.y,
            width: 6,
            height: 20,
            speed: CONFIG.BULLET_SPEED,
            color: '#ffff00'
        });
        
        // Звуковой эффект (можно добавить позже)
        // this.playSound('shoot');
    }
    
    createExplosion(x, y) {
        for (let i = 0; i < CONFIG.PARTICLE_COUNT; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                size: Math.random() * 4 + 2,
                color: `hsl(${Math.random() * 60 + 20}, 100%, 50%)`,
                life: 1.0
            });
        }
    }
    
    checkCollision(a, b) {
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }
    
    // ===== ОТРИСОВКА =====
    render() {
        // Очистка экрана
        this.ctx.fillStyle = '#000011';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Рисуем звезды
        this.renderStars();
        
        // Рисуем игрока
        this.renderPlayer();
        
        // Рисуем врагов
        this.renderEnemies();
        
        // Рисуем пули
        this.renderBullets();
        
        // Рисуем частицы
        this.renderParticles();
        
        // Рисуем дебаг информацию
        if (CONFIG.DEBUG) {
            this.renderDebugInfo();
        }
    }
    
    renderStars() {
        for (const star of this.stars) {
            this.ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
            this.ctx.beginPath();
            this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    renderPlayer() {
        // Корпус корабля
        // this.ctx.fillStyle = this.player.color;
        // this.ctx.beginPath();
        // this.ctx.moveTo(this.player.x + this.player.width/2, this.player.y);
        // this.ctx.lineTo(this.player.x + this.player.width, this.player.y + this.player.height);
        // this.ctx.lineTo(this.player.x, this.player.y + this.player.height);
        // this.ctx.closePath();
        // this.ctx.fill();
        
        // Двигатели
        // this.ctx.fillStyle = '#ff9900';
        // this.ctx.fillRect(this.player.x + 10, this.player.y + this.player.height, 10, 15);
        // this.ctx.fillRect(this.player.x + this.player.width - 20, this.player.y + this.player.height, 10, 15);
        
        // // Кабина
        // this.ctx.fillStyle = '#00ffff';
        // this.ctx.beginPath();
        // this.ctx.arc(this.player.x + this.player.width/2, this.player.y + 20, 10, 0, Math.PI * 2);
        // this.ctx.fill();

        // Бидон
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(this.player.x + 5, this.player.y, 40, 20);
        this.ctx.fillRect(this.player.x - 2, this.player.y + 5, 54, 3);
        this.ctx.fillRect(this.player.x, this.player.y + 20, 50, 50);
        this.ctx.fillRect(this.player.x - 2, this.player.y + 70, 54, 10);
        this.ctx.fill();
    }
    
    renderEnemies() {
        for (const enemy of this.enemies) {
            this.ctx.fillStyle = enemy.color;
            this.ctx.beginPath();
            this.ctx.arc(
                enemy.x + enemy.width/2,
                enemy.y + enemy.height/2,
                enemy.width/2,
                0,
                Math.PI * 2
            );
            this.ctx.fill();
            
            // Глаз врага
            this.ctx.fillStyle = '#000';
            this.ctx.beginPath();
            this.ctx.arc(
                enemy.x + enemy.width/2,
                enemy.y + enemy.height/2 - 5,
                enemy.width/6,
                0,
                Math.PI * 2
            );
            this.ctx.fill();
        }
    }
    
    renderBullets() {
        for (const bullet of this.bullets) {
            // Луч с градиентом
            const gradient = this.ctx.createLinearGradient(
                bullet.x, bullet.y,
                bullet.x, bullet.y + bullet.height
            );
            gradient.addColorStop(0, '#ffff00');
            gradient.addColorStop(1, '#ff0000');
            
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
            
            // Свечение
            this.ctx.shadowColor = '#ff0';
            this.ctx.shadowBlur = 10;
            this.ctx.fillRect(bullet.x + 1, bullet.y, bullet.width - 2, bullet.height);
            this.ctx.shadowBlur = 0;
        }
    }
    
    renderParticles() {
        for (const p of this.particles) {
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.globalAlpha = 1.0;
    }
    
    renderDebugInfo() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(10, this.canvas.height - 80, 200, 70);
        
        this.ctx.fillStyle = '#00ff9d';
        this.ctx.font = '12px Monaco, monospace';
        this.ctx.textAlign = 'left';
        
        this.ctx.fillText(`FPS: ${Math.floor(1000 / this.deltaTime)}`, 20, this.canvas.height - 60);
        this.ctx.fillText(`Enemies: ${this.enemies.length}`, 20, this.canvas.height - 45);
        this.ctx.fillText(`Bullets: ${this.bullets.length}`, 20, this.canvas.height - 30);
        this.ctx.fillText(`State: ${this.gameState}`, 20, this.canvas.height - 15);
    }
    
    // ===== ИГРОВОЙ ЦИКЛ =====
    startGameLoop() {
        const gameLoop = (timestamp) => {
            this.deltaTime = timestamp - this.lastTime;
            this.lastTime = timestamp;
            
            // Обновление игры
            this.update(this.deltaTime);
            
            // Отрисовка
            this.render();
            
            // Следующий кадр
            this.animationId = requestAnimationFrame(gameLoop);
        };
        
        this.animationId = requestAnimationFrame(gameLoop);
    }
    
    // ===== UI ОБНОВЛЕНИЕ =====
    updateUI() {
        document.getElementById('current-score').textContent = this.score;
        document.getElementById('high-score-value').textContent = this.highScore;
        document.getElementById('lives-count').textContent = this.lives;
        document.getElementById('current-level').textContent = this.level;
        
        // Обновляем отладочную информацию
        if (CONFIG.DEBUG) {
            document.getElementById('game-state').textContent = this.gameState;
        }
    }
}

// ===== ЗАПУСК ИГРЫ ПРИ ЗАГРУЗКЕ =====
window.addEventListener('load', () => {
    console.log('🚀 Загрузка игры...');
    
    // Создаем игру
    window.game = new SpaceGame();
    
    // Экспортируем для отладки в консоли
    console.log('✅ Игра готова! Доступна как window.game');
    console.log('💡 Команды:');
    console.log('• game.startGame() - начать игру');
    console.log('• game.togglePause() - пауза/продолжить');
    console.log('• game.restartGame() - перезапустить');
});