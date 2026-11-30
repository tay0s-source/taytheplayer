import Phaser from 'phaser';
import { scenes } from './scenes';
import { setupMobile } from './ui/mobile';
import './ui/mobile.css';

// Software WebGL can be slower than Canvas for this 2D game.
const probe = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
const gpuInfo = probe?.getExtension('WEBGL_debug_renderer_info');
const gpuName = probe && gpuInfo ? String(probe.getParameter(gpuInfo.UNMASKED_RENDERER_WEBGL)) : '';
const software = /SwiftShader|llvmpipe|softpipe|software rasterizer|Microsoft Basic Render/i.test(gpuName);
const renderType = probe && !software ? Phaser.WEBGL : Phaser.CANVAS;
probe?.getExtension('WEBGL_lose_context')?.loseContext();

const game = new Phaser.Game({
  type: renderType,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#0b0f2a',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
  input: { gamepad: true, activePointers: 3 },
  scene: scenes,
});

(window as unknown as { __game: Phaser.Game }).__game = game;
setupMobile(game);
