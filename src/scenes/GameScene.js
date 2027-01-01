import { COLORS, NEON_COLORS } from '@shared/config/gameConfig.js';
import { Utils } from '@shared/utils/Utils.js';
import { SoundManager } from '@shared/utils/SoundManager.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class GameScene extends Phaser.Scene {
    constructor() { super({ key: 'GameScene' }); }

    init() {
        this.player = null;
        this.bullets = null;
        this.enemies = null;
        this.enemyBullets = null;
        this.score = 0;
        this.shootCooldown = 0;
        this.enemyTimer = 0;
        this.gameOver = false;
        this.wave = 1;
        this.enemiesLeft = 0;
        this.paused = false;
        this.waveStarting = false;
        this.waveCountdown = 3;
    }

    create() {
        this.soundManager = new SoundManager(this);
        this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, COLORS.BACKGROUND).setOrigin(0);

        // Stars background
        for (let i = 0; i < 50; i++) {
            this.add.circle(
                Phaser.Math.Between(0, this.cameras.main.width),
                Phaser.Math.Between(0, this.cameras.main.height),
                Phaser.Math.Between(1, 3),
                NEON_COLORS.NEON_YELLOW
            ).setAlpha(Phaser.Math.Between(0.3, 1));
        }

        // UI
        this.scoreText = this.add.text(20, 20, 'Score: 0', {
            fontSize: '24px', fill: NEON_COLORS.NEON_CYAN, fontFamily: 'Arial Black, sans-serif'
        });
        this.waveText = this.add.text(this.cameras.main.width - 20, 20, 'Wave: 1', {
            fontSize: '24px', fill: NEON_COLORS.NEON_CYAN, fontFamily: 'Arial Black, sans-serif'
        }).setOrigin(1, 0);

        // Player
        this.player = this.add.rectangle(
            this.cameras.main.centerX, this.cameras.main.height - 60, 30, 20, NEON_COLORS.NEON_GREEN
        );

        // Groups
        this.bullets = this.add.group();
        this.enemies = this.add.group();
        this.enemyBullets = this.add.group();

        this.startWave();

        // Input
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = {
            w: this.input.keyboard.addKey('W'),
            a: this.input.keyboard.addKey('A'),
            s: this.input.keyboard.addKey('S'),
            d: this.input.keyboard.addKey('D')
        };
        this.input.on('pointerdown', this.shoot, this);
        this.input.keyboard.on('keydown-SPACE', this.shoot, this);

        // Virtual joystick for mobile
        this.joystickActive = false;
        this.joystickCenter = { x: 0, y: 0 };
        this.joystickVector = { x: 0, y: 0 };
        this.createVirtualJoystick();

        // Pause menu (ESC)
        this.input.keyboard.on('keydown-ESC', this.togglePause, this);

        // Ready/Go countdown for first wave
        this.showWaveStartCountdown();

        this.time.addEvent({ delay: 16, loop: true, callback: this.updateGame, callbackScope: this });
    }

    showWaveStartCountdown() {
        this.waveStarting = true;
        this.waveCountdown = 3;
        
        this.countdownText = this.add.text(
            this.cameras.main.centerX,
            this.cameras.main.centerY,
            '3',
            { fontSize: '72px', fill: NEON_COLORS.NEON_GREEN, fontFamily: 'Arial Black, sans-serif', stroke: '#000000', strokeThickness: 4 }
        ).setOrigin(0.5).setScrollFactor(0);
        
        this.time.addEvent({
            delay: 1000,
            repeat: 2,
            callback: () => {
                this.waveCountdown--;
                if (this.waveCountdown > 0) {
                    this.countdownText.setText(this.waveCountdown.toString());
                    this.cameras.main.shake(100, 0.01);
                } else {
                    this.countdownText.setText('GO!');
                    this.countdownText.setFill(NEON_COLORS.NEON_CYAN);
                    this.cameras.main.shake(200, 0.02);
                    this.time.addEvent({ delay: 500, callback: () => {
                        this.waveStarting = false;
                        this.countdownText.destroy();
                    }});
                }
            }
        });
    }

    togglePause() {
        if (this.gameOver) return;
        this.paused = !this.paused;
        
        if (this.paused) {
            this.pauseText = this.add.text(
                this.cameras.main.centerX,
                this.cameras.main.centerY,
                'PAUSED\nPress ESC to resume',
                { fontSize: '36px', fill: NEON_COLORS.NEON_YELLOW, fontFamily: 'Arial Black, sans-serif', align: 'center', stroke: '#000000', strokeThickness: 3 }
            ).setOrigin(0.5).setScrollFactor(0);
            
            this.pauseOverlay = this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, 0x000000, 0.5).setOrigin(0).setScrollFactor(0);
            this.pauseOverlay.setDepth(100);
            this.pauseText.setDepth(101);
        } else {
            if (this.pauseText) this.pauseText.destroy();
            if (this.pauseOverlay) this.pauseOverlay.destroy();
        }
    }

    startWave() {
        this.enemiesLeft = 5 + this.wave * 2;
        const cols = 6;
        const rows = 3;
        const spacingX = 110;
        const spacingY = 70;
        const startX = (this.cameras.main.width - (cols - 1) * spacingX) / 2;
        const startY = 80;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (Phaser.Math.Between(0, 100) > 30 + this.wave * 5) continue;
                const enemy = this.add.rectangle(
                    startX + c * spacingX,
                    startY + r * spacingY,
                    28, 20,
                    [NEON_COLORS.NEON_PINK, NEON_COLORS.NEON_RED, NEON_COLORS.NEON_ORANGE][Phaser.Math.Between(0, 2)]
                );
                enemy.row = r;
                enemy.col = c;
                enemy.dir = 1;
                enemy.speed = 40 + this.wave * 5;
                enemy.shootTimer = 0;
                this.enemies.add(enemy);
            }
        }
        this.enemyMoveDir = 1;
        this.enemyMoveX = 0;
        this.enemyMoveDown = false;
    }

    shoot() {
        if (this.gameOver || this.shootCooldown > 0) return;
        this.shootCooldown = 20;
        const bullet = this.add.rectangle(this.player.x, this.player.y - 15, 4, 12, NEON_COLORS.NEON_YELLOW);
        this.physics.add.existing(bullet);
        bullet.body.setVelocityY(-400);
        bullet.body.setAllowGravity(false);
        this.bullets.add(bullet);
        this.soundManager.playCollectSound();
    }

    updateGame() {
        if (this.gameOver || this.paused || this.waveStarting) return;

        // Player movement - keyboard + virtual joystick
        const speed = 5;
        let moveX = 0, moveY = 0;
        if (this.cursors.left.isDown || this.cursors.a.isDown) moveX -= 1;
        if (this.cursors.right.isDown || this.cursors.d.isDown) moveX += 1;
        if (this.cursors.up.isDown || this.cursors.w.isDown) moveY -= 1;
        if (this.cursors.down.isDown || this.cursors.s.isDown) moveY += 1;
        // Virtual joystick (mobile)
        if (this.joystickActive) {
            moveX += this.joystickVector.x / 50;
            moveY += this.joystickVector.y / 50;
        }
        if (moveX !== 0 || moveY !== 0) {
            const len = Math.sqrt(moveX * moveX + moveY * moveY);
            moveX = (moveX / len) * speed;
            moveY = (moveY / len) * speed;
            const newX = Phaser.Math.Clamp(this.player.x + moveX, 20, this.cameras.main.width - 20);
            const newY = Phaser.Math.Clamp(this.player.y + moveY, 100, this.cameras.main.height - 30);
            this.player.x = newX;
            this.player.y = newY;
        }

        if (this.shootCooldown > 0) this.shootCooldown--;

        // Move bullets
        this.bullets.getChildren().forEach(b => {
            b.y += b.body.velocity.y * 0.016;
            if (b.y < 0) b.destroy();
            // Bullet hits enemy
            this.enemies.getChildren().forEach(e => {
                if (e.active && Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y) < 20) {
                    b.destroy();
                    this.createExplosion(e.x, e.y, e.fillColor);
                    e.destroy();
                    this.score += 100;
                    this.enemiesLeft--;
                    this.scoreText.setText(`Score: ${this.score}`);
                    this.soundManager.playHitSound();
                    this.cameras.main.shake(50, 0.01);
                }
            });
        });

        // Move enemies
        let moveDown = false;
        const edge = this.enemyMoveDir > 0
            ? Math.max(...this.enemies.getChildren().map(e => e.x + 14))
            : Math.min(...this.enemies.getChildren().map(e => e.x - 14));
        if ((this.enemyMoveDir > 0 && edge > this.cameras.main.width - 40) ||
            (this.enemyMoveDir < 0 && edge < 40)) {
            this.enemyMoveDir *= -1;
            moveDown = true;
        }
        this.enemies.getChildren().forEach(e => {
            if (!e.active) return;
            e.x += this.enemyMoveDir * e.speed * 0.016;
            if (moveDown) e.y += 20;
            e.shootTimer += 16;
            if (e.shootTimer > 1200 - this.wave * 50) {
                e.shootTimer = 0;
                const eb = this.add.rectangle(e.x, e.y + 10, 4, 10, NEON_COLORS.NEON_PINK);
                this.physics.add.existing(eb);
                eb.body.setVelocityY(250);
                eb.body.setAllowGravity(false);
                this.enemyBullets.add(eb);
            }
        });

        // Enemy bullets vs player
        this.enemyBullets.getChildren().forEach(b => {
            b.y += b.body.velocity.y * 0.016;
            if (b.y > this.cameras.main.height) b.destroy();
            if (Phaser.Math.Distance.Between(b.x, b.y, this.player.x, this.player.y) < 20) {
                b.destroy();
                this.cameras.main.shake(200, 0.02);
                this.die();
            }
        });

        // Enemies reach bottom
        this.enemies.getChildren().forEach(e => {
            if (e.active && e.y > this.cameras.main.height - 80) {
                this.die();
            }
        });

        // Wave complete
        if (this.enemiesLeft <= 0 && this.enemies.countActive() === 0) {
            this.wave++;
            this.waveText.setText(`Wave: ${this.wave}`);
            this.score += 500;
            this.scoreText.setText(`Score: ${this.score}`);
            this.time.addEvent({ delay: 1000, callback: () => {
                this.showWaveStartCountdown();
                this.startWave();
            }});
        }
    }

    createExplosion(x, y, color) {
        const particles = this.add.particles(x, y, {
            lifespan: 500,
            quantity: 15,
            color: color,
            alpha: { start: 1, end: 0 },
            scale: { start: 0.5, end: 0 },
            speed: { min: 50, max: 200 },
            angle: { min: 0, max: 360 },
            blendMode: 'ADD'
        });
        this.time.addEvent({ delay: 500, callback: () => particles.destroy() });
    }

    die() {
        this.gameOver = true;
        this.cameras.main.shake(500, 0.03);
        this.createExplosion(this.player.x, this.player.y, NEON_COLORS.NEON_GREEN);
        const highScore = this.registry.get('highScore') || 0;
        if (this.score > highScore) this.registry.set('highScore', this.score);
        this.soundManager.playGameOverSound();
        this.time.addEvent({ delay: 500, callback: () => {
            this.scene.start('GameOverScene', { score: this.score });
        }});
    }

    createVirtualJoystick() {
        const zone = this.add.zone(0, 0, this.cameras.main.width / 2, this.cameras.main.height);
        zone.setOrigin(0, 0);
        zone.setInteractive();

        this.joystickBase = this.add.circle(80, this.cameras.main.height - 80, 50, 0x000000, 0.2);
        this.joystickBase.setStrokeStyle(2, NEON_COLORS.NEON_CYAN);
        this.joystickBase.setScrollFactor(0);
        this.joystickBase.setVisible(false);

        this.joystickKnob = this.add.circle(80, this.cameras.main.height - 80, 25, NEON_COLORS.NEON_CYAN, 0.5);
        this.joystickKnob.setScrollFactor(0);
        this.joystickKnob.setVisible(false);

        this.input.on('pointerdown', (pointer) => {
            if (pointer.x < this.cameras.main.width / 2 && !this.gameOver) {
                this.joystickActive = true;
                this.joystickCenter.x = pointer.x;
                this.joystickCenter.y = pointer.y;
                this.joystickBase.setPosition(this.joystickCenter.x, this.joystickCenter.y);
                this.joystickKnob.setPosition(this.joystickCenter.x, this.joystickCenter.y);
                this.joystickBase.setVisible(true);
                this.joystickKnob.setVisible(true);
                this.joystickVector = { x: 0, y: 0 };
            }
        }, this);

        this.input.on('pointermove', (pointer) => {
            if (this.joystickActive && !this.gameOver) {
                const dx = pointer.x - this.joystickCenter.x;
                const dy = pointer.y - this.joystickCenter.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const maxDist = 50;
                if (dist > maxDist) {
                    this.joystickVector.x = (dx / dist) * maxDist;
                    this.joystickVector.y = (dy / dist) * maxDist;
                } else {
                    this.joystickVector.x = dx;
                    this.joystickVector.y = dy;
                }
                this.joystickKnob.setPosition(this.joystickCenter.x + this.joystickVector.x, this.joystickCenter.y + this.joystickVector.y);
            }
        }, this);

        this.input.on('pointerup', () => {
            if (this.joystickActive) {
                this.joystickActive = false;
                this.joystickVector = { x: 0, y: 0 };
                this.joystickBase.setVisible(false);
                this.joystickKnob.setVisible(false);
            }
        }, this);
    }
}
