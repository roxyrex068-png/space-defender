import { NEON_COLORS } from '../../../../shared/config/gameConfig.js';
import { Utils } from '../../../../shared/utils/Utils.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class SettingsScene extends Phaser.Scene {
    constructor() { super({ key: 'SettingsScene' }); }
    create() {
        this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, 0x1a1a2e).setOrigin(0);
        Utils.createButton(this, 50, 50, '← Back', () => {
            this.scene.start('MenuScene');
        }, { backgroundColor: NEON_COLORS.NEON_CYAN, fontSize: '20px', fill: '#000000' });
        this.add.text(this.cameras.main.centerX, 150, 'Settings', {
            fontSize: '40px', fill: NEON_COLORS.NEON_CYAN, fontFamily: 'Arial Black, sans-serif'
        }).setOrigin(0.5);
        Utils.createButton(this, this.cameras.main.centerX, 300, 'Reset High Score', () => {
            this.registry.set('highScore', 0);
            this.scene.restart();
        }, { backgroundColor: NEON_COLORS.NEON_PINK, fontSize: '20px', fill: '#ffffff' }).setOrigin(0.5);
    }
}