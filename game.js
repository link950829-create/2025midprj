// Canvas 設定
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOver');
const healthDisplay = document.getElementById('healthDisplay');
const scoreDisplay = document.getElementById('scoreDisplay');
const gradeDisplay = document.getElementById('gradeDisplay');
const speedDisplay = document.getElementById('speedDisplay');
const finalScoreDisplay = document.getElementById('finalScore');
const finalGradeDisplay = document.getElementById('finalGrade');
const finalSpeedDisplay = document.getElementById('finalSpeed');

// 遊戲狀態
let gameState = 'start'; // start, playing, paused, gameOver
let score = 0;
let health = 100;
let gradeMessage = '不及格'; // 成績訊息
let gameSpeed = 1.0; // 遊戲速度倍率
let animationId = null; // 用於控制遊戲循環

// 玩家 (x→0 符號)
const player = {
    x: canvas.width / 2 - 25,
    y: canvas.height - 80,
    width: 50,
    height: 50,
    speed: 5,
    moveLeft: false,
    moveRight: false
};

// 子彈陣列
let bullets = [];

// 敵人陣列 (極限公式)
let enemies = [];
let enemySpawnTimer = 0;
let enemySpawnRate = 90; // 每90幀生成一個敵人

// 極限公式範例
const limitFormulas = [
    'lim(x²)',
    'lim(sin x)',
    'lim(1/x)',
    'lim(eˣ)',
    'lim(ln x)',
    'lim(x³)',
    'lim(√x)',
    'lim(cos x)'
];

// 數線背景
let gridLines = [];
for (let i = 0; i <= canvas.height; i += 40) {
    gridLines.push(i);
}

// ========== 遊戲功能 ==========

// 更新成績訊息
function updateGradeMessage() {
    if (score < 60) {
        gradeMessage = '不及格';
    } else if (score >= 60 && score < 70) {
        gradeMessage = '壓線飛過';
    } else if (score >= 70 && score < 80) {
        gradeMessage = '感覺不錯';
    } else if (score >= 80 && score < 90) {
        gradeMessage = 'chin yang有保喔';
    } else if (score >= 90) {
        gradeMessage = '起飛了';
    }
    gradeDisplay.textContent = gradeMessage;
}

// ========== 事件監聽 ==========

// 開始遊戲（點擊開始畫面）
startScreen.addEventListener('click', () => {
    startGame();
});

// 鍵盤控制
document.addEventListener('keydown', (e) => {
    if (gameState !== 'playing') return;
    
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        player.moveLeft = true;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        player.moveRight = true;
    }
    if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        shootBullet();
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        player.moveLeft = false;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        player.moveRight = false;
    }
});

// 發射子彈 (x→0)
function shootBullet() {
    bullets.push({
        x: player.x + player.width / 2 - 15,
        y: player.y,
        width: 30,
        height: 20,
        speed: 8
    });
}

// 生成敵人 (極限公式)
function spawnEnemy() {
    const formula = limitFormulas[Math.floor(Math.random() * limitFormulas.length)];
    const width = 80;
    const height = 40;
    
    enemies.push({
        x: Math.random() * (canvas.width - width),
        y: -height,
        width: width,
        height: height,
        speed: Math.random() * 1.5 + 1,
        formula: formula,
        isDestroyed: false,
        hitByBullet: false,
        destroyTimer: 0
    });
}

// 碰撞檢測
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// 更新遊戲
function update() {
    if (gameState !== 'playing') return;

    // 更新玩家位置
    if (player.moveLeft && player.x > 0) {
        player.x -= player.speed * gameSpeed;
    }
    if (player.moveRight && player.x < canvas.width - player.width) {
        player.x += player.speed * gameSpeed;
    }

    // 更新子彈
    bullets = bullets.filter(bullet => {
        bullet.y -= bullet.speed * gameSpeed;
        return bullet.y > -bullet.height;
    });

    // 更新敵人
    enemySpawnTimer++;
    if (enemySpawnTimer > enemySpawnRate / gameSpeed) {
        spawnEnemy();
        enemySpawnTimer = 0;
    }

    enemies = enemies.filter(enemy => {
        if (!enemy.isDestroyed) {
            enemy.y += enemy.speed * gameSpeed;
            
            // 檢查子彈碰撞
            for (let i = bullets.length - 1; i >= 0; i--) {
                if (checkCollision(bullets[i], enemy)) {
                    bullets.splice(i, 1);
                    enemy.isDestroyed = true;
                    enemy.hitByBullet = true; // 標記為被子彈擊中
                    enemy.destroyTimer = 30; // 顯示爆炸30幀
                    score += 1; // 改成 +1 分
                    scoreDisplay.textContent = score;
                    updateGradeMessage(); // 更新成績評語
                    break;
                }
            }
            
            // 檢查玩家碰撞
            if (checkCollision(player, enemy)) {
                health -= 25;
                healthDisplay.textContent = health;
                enemy.isDestroyed = true;
                enemy.hitByBullet = false; // 標記為碰到玩家
                enemy.destroyTimer = 30;
                
                if (health <= 0) {
                    gameOver();
                }
            }
            
            // 檢查敵人是否到達底部
            if (enemy.y >= canvas.height) {
                health -= 10; // 到達底部扣 10 點血
                healthDisplay.textContent = health;
                
                if (health <= 0) {
                    gameOver();
                }
                return false; // 移除敵人
            }
        }
        
        // 處理被摧毀的敵人
        if (enemy.isDestroyed) {
            enemy.destroyTimer--;
            return enemy.destroyTimer > 0;
        }
        
        return enemy.y < canvas.height;
    });
}

// 繪製遊戲
function draw() {
    // 清空畫布 (白色背景)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 繪製數線背景
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    
    // 水平線
    gridLines.forEach(y => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    });
    
    // 垂直線
    for (let x = 0; x <= canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    
    // 繪製座標軸 (中間)
    ctx.strokeStyle = '#999';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();

    if (gameState !== 'playing') return;

    // 繪製玩家 (x→0)
    ctx.fillStyle = '#2563eb';
    ctx.font = 'bold 24px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText('x→0', player.x + player.width / 2, player.y + player.height / 2 + 8);
    
    // 繪製玩家邊框
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2;
    ctx.strokeRect(player.x, player.y, player.width, player.height);

    // 繪製子彈 (小的 x→0)
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 14px Courier New';
    bullets.forEach(bullet => {
        ctx.fillText('x→0', bullet.x + bullet.width / 2, bullet.y + bullet.height / 2 + 5);
        
        // 子彈邊框
        ctx.strokeStyle = '#b91c1c';
        ctx.lineWidth = 1;
        ctx.strokeRect(bullet.x, bullet.y, bullet.width, bullet.height);
    });

    // 繪製敵人 (極限公式)
    enemies.forEach(enemy => {
        if (!enemy.isDestroyed) {
            // 正常敵人 (極限公式)
            ctx.fillStyle = '#f8f8f8';
            ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
            
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 2;
            ctx.strokeRect(enemy.x, enemy.y, enemy.width, enemy.height);
            
            ctx.fillStyle = '#333';
            ctx.font = 'bold 16px Courier New';
            ctx.textAlign = 'center';
            ctx.fillText(enemy.formula, enemy.x + enemy.width / 2, enemy.y + enemy.height / 2 + 6);
        } else {
            // 爆炸效果
            const explosionSize = enemy.width * (1 + (30 - enemy.destroyTimer) / 30);
            const alpha = enemy.destroyTimer / 30;
            
            ctx.globalAlpha = alpha;
            
            // 爆炸圓圈
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, explosionSize / 2, 0, Math.PI * 2);
            ctx.fill();
            
            // 內圈
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, explosionSize / 3, 0, Math.PI * 2);
            ctx.fill();
            
            // 判斷是被子彈擊中還是碰到玩家
            if (enemy.hitByBullet) {
                // 被子彈擊中：顯示 "✓" 符號
                ctx.fillStyle = '#22c55e';
                ctx.font = 'bold 30px Courier New';
                ctx.textAlign = 'center';
                ctx.fillText('✓', enemy.x + enemy.width / 2, enemy.y + enemy.height / 2 + 10);
            } else {
                // 碰到玩家：顯示 "✗" 符號
                ctx.fillStyle = '#dc2626';
                ctx.font = 'bold 30px Courier New';
                ctx.textAlign = 'center';
                ctx.fillText('✗', enemy.x + enemy.width / 2, enemy.y + enemy.height / 2 + 10);
            }
            
            ctx.globalAlpha = 1;
        }
    });
}

// 遊戲結束
function gameOver() {
    gameState = 'gameOver';
    finalScoreDisplay.textContent = score;
    finalGradeDisplay.textContent = gradeMessage;
    finalSpeedDisplay.textContent = gameSpeed.toFixed(1);
    gameOverScreen.style.display = 'flex';
}

// 重新開始
function restartGame() {
    gameState = 'playing';
    score = 0;
    health = 100;
    gradeMessage = '不及格';
    bullets = [];
    enemies = [];
    enemySpawnTimer = 0;
    player.x = canvas.width / 2 - 25;
    
    scoreDisplay.textContent = score;
    healthDisplay.textContent = health;
    gradeDisplay.textContent = gradeMessage;
    gameOverScreen.style.display = 'none';
}

// 遊戲主循環
function gameLoop() {
    update();
    draw();
    animationId = requestAnimationFrame(gameLoop);
}

// ========== 遊戲控制按鈕 ==========

// Start 按鈕
function startGame() {
    if (gameState === 'start') {
        startScreen.style.display = 'none';
        gameState = 'playing';
        gameLoop();
    } else if (gameState === 'paused') {
        gameState = 'playing';
        gameLoop();
    }
}

// Pause 按鈕
function pauseGame() {
    if (gameState === 'playing') {
        gameState = 'paused';
        if (animationId) {
            cancelAnimationFrame(animationId);
        }
        
        // 顯示暫停文字
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = 'bold 48px Courier New';
        ctx.textAlign = 'center';
        ctx.fillText('⏸ 遊戲暫停', canvas.width / 2, canvas.height / 2);
        ctx.font = 'bold 24px Courier New';
        ctx.fillText('按 Start 繼續', canvas.width / 2, canvas.height / 2 + 50);
    }
}

// Reset 按鈕
function resetGame() {
    // 重置所有遊戲變數
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    
    gameState = 'start';
    score = 0;
    health = 100;
    gradeMessage = '不及格';
    gameSpeed = 1.0;
    bullets = [];
    enemies = [];
    enemySpawnTimer = 0;
    player.x = canvas.width / 2 - 25;
    
    // 更新顯示
    scoreDisplay.textContent = score;
    healthDisplay.textContent = health;
    gradeDisplay.textContent = gradeMessage;
    speedDisplay.textContent = gameSpeed.toFixed(1);
    gameOverScreen.style.display = 'none';
    startScreen.style.display = 'flex';
    
    // 清空畫布
    draw();
}

// Speed+ 按鈕
function speedUp() {
    if (gameSpeed < 3.0) {
        gameSpeed += 0.2;
        gameSpeed = Math.round(gameSpeed * 10) / 10; // 保留一位小數
        speedDisplay.textContent = gameSpeed.toFixed(1);
    }
}

// Speed- 按鈕
function speedDown() {
    if (gameSpeed > 0.2) {
        gameSpeed -= 0.2;
        gameSpeed = Math.round(gameSpeed * 10) / 10; // 保留一位小數
        speedDisplay.textContent = gameSpeed.toFixed(1);
    }
}

// ========== 作弊功能 ==========
function cheatAddScore() {
    if (gameState === 'playing') {
        score += 10;
        scoreDisplay.textContent = score;
        updateGradeMessage();
        
        // 視覺反饋：讓按鈕閃一下
        const btn = document.getElementById('cheatButton');
        btn.textContent = ' +10 分！';
        setTimeout(() => {
            btn.textContent = ' 作弊按鈕 +10分';
        }, 500);
    }
}