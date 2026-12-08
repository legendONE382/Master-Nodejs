import Phaser from "phaser";
import { GameBridge } from "./bridge";
import { BootScene, RegionScene, WorldScene } from "./scenes";

export interface GameHandle {
  bridge: GameBridge;
  destroy: () => void;
  enterRegion: (moduleSlug: string) => void;
  exitRegion: () => void;
  refresh: (state: GameBridge["state"]) => void;
  setPaused: (paused: boolean) => void;
}

/**
 * Creates the Phaser game. Phaser is imported lazily so it never reaches the
 * server bundle.
 */
export async function createGame(
  container: HTMLElement,
  bridge: GameBridge
): Promise<GameHandle> {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    backgroundColor: "#100d26",
    scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
    physics: { default: "arcade", arcade: { gravity: { x: 0, y: 0 }, debug: false } },
    render: { antialias: true, pixelArt: false, powerPreference: "high-performance" },
    scene: [BootScene, WorldScene, RegionScene],
    audio: { noAudio: true },
    banner: false,
  });
  game.registry.set("bridge", bridge);

  let activeModuleSlug: string | null = null;
  const activeScene = () => game.scene.getScenes(true)[0];

  return {
    bridge,
    destroy: () => game.destroy(true),
    enterRegion: (moduleSlug: string) => {
      activeModuleSlug = moduleSlug;
      const active = activeScene();
      if (active) active.scene.start("Region", { moduleSlug });
    },
    exitRegion: () => {
      activeModuleSlug = null;
      const active = activeScene();
      if (active) active.scene.start("World");
    },
    refresh: (state) => {
      bridge.setState(state);
      const active = activeScene();
      if (!active) return;
      if (active.scene.key === "World") active.scene.restart();
      else if (active.scene.key === "Region" && activeModuleSlug) {
        active.scene.restart({ moduleSlug: activeModuleSlug });
      }
    },
    setPaused: (paused: boolean) => {
      const active = activeScene();
      if (!active) return;
      if (paused) active.scene.pause();
      else active.scene.resume();
    },
  };
}
