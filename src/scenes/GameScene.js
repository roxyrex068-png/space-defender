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
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.input.on('pointerdown', this.shoot, this);
        this.input.keyboard.on('keydown-SPACE', this.shoot, this);
        this.input.keyboard.on('keydown-W', () => { this.player.y -= 5; });
        this.input.keyboard.on('keydown-S', () => { this.player.y += 5; });
        this.input.keyboard.on('keydown-A', () => { this.player.x -= 5; });
        this.input.keyboard.on('keydown-D', () => { this.player.x += 5; });

        this.time.addEvent({ delay: 16, loop: true, callback: this.updateGame, callbackScope: this });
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
        if (this.gameOver) return;

        // Player movement
        const speed = 5;
        if ((this.cursors.left.isDown || this.wasd.a.isDown) && this.player.x > 20) this.player.x -= speed;
        if ((this.cursors.right.isDown || this.wasd.d.isDown) && this.player.x < this.cameras.main.width - 20) this.player.x += speed;
        if ((this.cursors.up.isDown || this.wasd.w.isDown) && this.player.y > 100) this.player.y -= speed;
        if ((this.cursors.down.isDown || this.wasd.s.isDown) && this.player.y < this.cameras.main.height - 30) this.player.y += speed;

        if (this.shootCooldown > 0) this.shootCooldown--;

        // Move bullets
        this.bullets.getChildren().forEach(b => {
            b.y += b.body.velocity.y * 0.016;
            if (b.y < 0) b.destroy();
            // Bullet hits enemy
            this.enemies.getChildren().forEach(e => {
                if (e.active && Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y) < 20) {
                    b.destroy();
                    e.destroy();
                    this.score += 100;
                    this.enemiesLeft--;
                    this.scoreText.setText(`Score: ${this.score}`);
                    this.soundManager.playHitSound();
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
            this.time.addEvent({
                delay: 1000,
                callback: () => this.startWave()
            });
        }
    }

    die() {
        this.gameOver = true;
        const highScore = this.registry.get('highScore') || 0;
        if (this.score > highScore) this.registry.set('highScore', this.score);
        this.soundManager.playGameOverSound();
        this.time.addEvent({
            delay: 500,
            callback: () => {
                this.scene.start('GameOverScene', { score: this.score });
            }
        });
    }
}
