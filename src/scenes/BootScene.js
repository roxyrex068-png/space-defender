import Phaser from 'phaser';
window.Phaser = Phaser;

export class BootScene extends Phaser.Scene {
    constructor() { super({ key: 'BootScene' }); }
    preload() { }
    create() {
        this.registry.set('volume', 1.0);
        this.registry.set('score', 0);
        this.registry.set('highScore', 0);
        this.scene.start('MenuScene');
    }
}
