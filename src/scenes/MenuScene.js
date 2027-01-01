import { COLORS, NEON_COLORS } from '@shared/config/gameConfig.js';
import { Utils } from '@shared/utils/Utils.js';
import { SoundManager } from '@shared/utils/SoundManager.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class MenuScene extends Phaser.Scene {
    constructor() { super({ key: 'MenuScene' }); }
    create() {
        this.soundManager = new SoundManager(this);
        this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, COLORS.BACKGROUND).setOrigin(0);
        this.add.text(this.cameras.main.centerX, 120, 'SPACE DEFENDER', {
            fontSize: '64px', fill: NEON_COLORS.NEON_CYAN, fontFamily: 'Arial Black, sans-serif'
        }).setOrigin(0.5);
        const startBtn = Utils.createButton(this, this.cameras.main.centerX, 260, 'Start Game', () => {
            this.soundManager.playMenuSound();
            this.scene.start('GameScene');
        }, { backgroundColor: NEON_COLORS.NEON_CYAN, fontSize: '28px', fill: '#000000' });
        startBtn.setOrigin(0.5);
        const settingsBtn = Utils.createButton(this, this.cameras.main.centerX, 340, 'Settings', () => {
            this.soundManager.playMenuSound();
            this.scene.start('SettingsScene');
        }, { backgroundColor: NEON_COLORS.NEON_PURPLE, fontSize: '24px', fill: '#ffffff' });
        settingsBtn.setOrigin(0.5);
        const highScore = Utils.getHighScore('space-defender');
        this.registry.set('highScore', highScore);
        this.add.text(this.cameras.main.centerX, 420, `Best: ${Utils.formatScore(highScore)}`, {
            fontSize: '24px', fill: NEON_COLORS.NEON_YELLOW, fontFamily: 'Arial Black, sans-serif'
        }).setOrigin(0.5);
    }
}
