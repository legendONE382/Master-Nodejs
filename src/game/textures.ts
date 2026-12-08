import type Phaser from "phaser";
import type { Avatar } from "@/lib/types";
import type { GameRegionState } from "./bridge";

type Graphics = Phaser.GameObjects.Graphics;

function hex(value: string): number {
  return parseInt(value.replace("#", ""), 16);
}

function shade(color: number, amount: number): number {
  const r = Math.min(255, Math.max(0, ((color >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((color >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (color & 0xff) + amount));
  return (r << 16) | (g << 8) | b;
}

interface CharacterLook {
  skin: number;
  hair: number;
  outfit: number;
  accent: number;
  hairStyle?: Avatar["hairStyle"];
  accessory?: Avatar["accessory"];
  robe?: boolean;
}

function drawCharacter(g: Graphics, look: CharacterLook, dir: "down" | "up" | "left" | "right", frame: number) {
  g.clear();
  g.fillStyle(0x000000, 0.28);
  g.fillEllipse(16, 39, 20, 6);

  const step = frame === 0 ? 0 : 2;
  g.fillStyle(shade(look.outfit, -40));
  g.fillRect(10, 31 - step, 5, 8);
  g.fillRect(17, 31 - (frame === 0 ? 2 : 0), 5, 8);

  g.fillStyle(look.outfit);
  g.fillRoundedRect(8, 20, 16, look.robe ? 17 : 13, 4);
  g.fillStyle(look.accent);
  g.fillRect(8, 25, 16, 2);
  g.fillRoundedRect(5, 21, 4, 9, 2);
  g.fillRoundedRect(23, 21, 4, 9, 2);

  g.fillStyle(look.skin);
  g.fillRoundedRect(7, 6, 18, 16, 6);

  g.fillStyle(look.hair);
  if (dir === "up") {
    g.fillRoundedRect(7, 6, 18, 13, 6);
  } else if (look.hairStyle === "spiky") {
    g.fillRect(7, 5, 18, 6);
    g.fillTriangle(7, 8, 11, 0, 15, 8);
    g.fillTriangle(13, 8, 16, 0, 20, 8);
    g.fillTriangle(18, 8, 22, 1, 25, 8);
  } else if (look.hairStyle === "long") {
    g.fillRoundedRect(6, 5, 20, 8, 4);
    g.fillRect(6, 10, 3, 16);
    g.fillRect(23, 10, 3, 16);
  } else if (look.hairStyle === "bun") {
    g.fillRoundedRect(7, 5, 18, 7, 4);
    g.fillCircle(16, 3, 4);
  } else {
    g.fillRoundedRect(7, 5, 18, 7, 4);
  }

  if (dir !== "up") {
    g.fillStyle(0x1c1c28);
    if (dir === "left") {
      g.fillRect(10, 14, 3, 4);
    } else if (dir === "right") {
      g.fillRect(19, 14, 3, 4);
    } else {
      g.fillRect(11, 14, 3, 4);
      g.fillRect(18, 14, 3, 4);
    }
  }

  if (look.accessory === "glasses") {
    g.lineStyle(1, 0x1c1c28, 1);
    g.strokeRect(9, 12, 6, 7);
    g.strokeRect(17, 12, 6, 7);
  } else if (look.accessory === "cap") {
    g.fillStyle(look.accent);
    g.fillRoundedRect(6, 4, 20, 6, 3);
    g.fillRect(4, 9, 24, 2);
  } else if (look.accessory === "headset") {
    g.lineStyle(2, look.accent, 1);
    g.strokeCircle(16, 12, 11);
    g.fillStyle(look.accent);
    g.fillRect(4, 11, 3, 7);
    g.fillRect(25, 11, 3, 7);
  }
}

function make(scene: Phaser.Scene, key: string, width: number, height: number, draw: (g: Graphics) => void) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
}

function groundTexture(scene: Phaser.Scene, key: string, base: number, alt: number) {
  make(scene, key, 64, 64, (g) => {
    g.fillStyle(base);
    g.fillRect(0, 0, 64, 64);
    g.fillStyle(alt, 0.6);
    g.fillRect(6, 10, 6, 3);
    g.fillRect(38, 26, 8, 3);
    g.fillRect(20, 48, 6, 3);
    g.fillRect(52, 54, 5, 3);
    g.fillStyle(shade(base, 14), 0.5);
    g.fillCircle(46, 12, 3);
    g.fillCircle(14, 34, 2);
  });
}

function pathTexture(scene: Phaser.Scene, key: string, color: number) {
  make(scene, key, 64, 64, (g) => {
    g.fillStyle(color);
    g.fillRect(0, 0, 64, 64);
    g.fillStyle(shade(color, -18), 0.6);
    g.fillRect(10, 14, 8, 3);
    g.fillRect(40, 40, 8, 3);
    g.fillStyle(shade(color, 16), 0.5);
    g.fillRect(26, 6, 5, 2);
  });
}

function propTexture(scene: Phaser.Scene, key: string, kind: string, ground: number, accent: number) {
  make(scene, key, 48, 64, (g) => {
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(24, 60, 34, 8);
    switch (kind) {
      case "trees":
        g.fillStyle(shade(ground, -60));
        g.fillRect(20, 38, 8, 22);
        g.fillStyle(shade(ground, 30));
        g.fillCircle(24, 24, 18);
        g.fillStyle(shade(ground, 55));
        g.fillCircle(18, 18, 8);
        break;
      case "gears":
        g.fillStyle(shade(ground, -70));
        g.fillCircle(24, 34, 16);
        g.fillStyle(accent);
        g.fillCircle(24, 34, 6);
        g.fillStyle(shade(ground, -70));
        for (let i = 0; i < 8; i += 1) {
          const angle = (i / 8) * Math.PI * 2;
          g.fillRect(24 + Math.cos(angle) * 18 - 3, 34 + Math.sin(angle) * 18 - 3, 6, 6);
        }
        break;
      case "crates":
        g.fillStyle(shade(ground, -50));
        g.fillRect(8, 24, 32, 34);
        g.lineStyle(2, shade(ground, -80));
        g.strokeRect(8, 24, 32, 34);
        g.lineBetween(8, 24, 40, 58);
        break;
      case "towers":
      case "servers":
      case "screens":
        g.fillStyle(shade(ground, -70));
        g.fillRect(10, 8, 28, 50);
        g.fillStyle(accent);
        g.fillRect(14, 14, 20, 6);
        g.fillStyle(shade(ground, 40));
        g.fillRect(14, 26, 20, 3);
        g.fillRect(14, 34, 20, 3);
        g.fillRect(14, 42, 20, 3);
        break;
      case "crystals":
        g.fillStyle(accent);
        g.fillTriangle(24, 4, 10, 40, 38, 40);
        g.fillStyle(shade(accent, 40));
        g.fillTriangle(24, 4, 24, 40, 38, 40);
        g.fillStyle(shade(ground, -60));
        g.fillRect(10, 40, 28, 18);
        break;
      case "pipes":
        g.fillStyle(shade(ground, -60));
        g.fillRect(14, 10, 20, 48);
        g.fillStyle(accent);
        g.fillRect(10, 16, 28, 6);
        g.fillRect(10, 40, 28, 6);
        break;
      case "beacons":
        g.fillStyle(shade(ground, -70));
        g.fillRect(18, 26, 12, 32);
        g.fillStyle(accent);
        g.fillCircle(24, 18, 10);
        break;
      case "clouds":
        g.fillStyle(0xffffff, 0.85);
        g.fillCircle(18, 30, 12);
        g.fillCircle(30, 26, 14);
        g.fillRect(8, 30, 34, 12);
        break;
      case "flags":
        g.fillStyle(shade(ground, -70));
        g.fillRect(22, 8, 4, 50);
        g.fillStyle(accent);
        g.fillTriangle(26, 10, 44, 18, 26, 26);
        break;
      case "peaks":
        g.fillStyle(shade(ground, -50));
        g.fillTriangle(24, 6, 2, 58, 46, 58);
        g.fillStyle(0xffffff, 0.8);
        g.fillTriangle(24, 6, 17, 22, 31, 22);
        break;
      case "pylons":
        g.fillStyle(shade(ground, -70));
        g.fillRect(21, 10, 6, 48);
        g.fillRect(10, 18, 28, 4);
        g.fillRect(14, 30, 20, 4);
        g.fillStyle(accent);
        g.fillCircle(24, 8, 5);
        break;
      default:
        g.fillStyle(shade(ground, -50));
        g.fillEllipse(24, 44, 36, 24);
        g.fillStyle(shade(ground, -20));
        g.fillEllipse(22, 40, 22, 12);
    }
  });
}

function drawTerminal(g: Graphics, screen: number, locked: boolean, done: boolean) {
    g.fillStyle(0x000000, 0.3);
    g.fillEllipse(20, 49, 30, 6);
    g.fillStyle(0x2a2f45);
    g.fillRoundedRect(6, 12, 28, 36, 5);
    g.fillStyle(0x161a2b);
    g.fillRoundedRect(9, 15, 22, 18, 3);
    g.fillStyle(screen);
    g.fillRect(12, 19, 16, 2);
    g.fillRect(12, 24, 10, 2);
    g.fillRect(12, 29, 13, 2);
    if (locked) {
      g.fillStyle(0x9aa3b8);
      g.fillRect(17, 34, 6, 5);
      g.lineStyle(2, 0x9aa3b8);
      g.strokeCircle(20, 34, 3);
    }
    if (done) {
      g.lineStyle(3, 0x5ee6b0);
      g.beginPath();
      g.moveTo(14, 24);
      g.lineTo(18, 28);
      g.lineTo(27, 18);
      g.strokePath();
    }
    g.fillStyle(0x3d4463);
    g.fillRect(10, 44, 20, 4);
}

function drawGate(g: Graphics, accent: number, open: boolean) {
    g.fillStyle(0x000000, 0.3);
    g.fillEllipse(48, 106, 84, 10);
    g.fillStyle(0x2c3152);
    g.fillRect(8, 18, 18, 88);
    g.fillRect(70, 18, 18, 88);
    g.fillRoundedRect(4, 6, 88, 22, 6);
    g.fillStyle(open ? accent : 0x15182b);
    g.fillRect(26, 28, 44, 78);
    if (open) {
      g.fillStyle(0xffffff, 0.25);
      g.fillRect(34, 34, 10, 66);
    } else {
      g.lineStyle(3, 0x6b7396);
      for (let x = 32; x < 70; x += 10) g.lineBetween(x, 28, x, 106);
      g.fillStyle(0xffc857);
      g.fillRoundedRect(42, 58, 12, 14, 3);
      g.lineStyle(3, 0xffc857);
      g.strokeCircle(48, 58, 5);
    }
}

export function buildTextures(scene: Phaser.Scene, avatar: Avatar, regions: GameRegionState[]) {
  const look: CharacterLook = {
    skin: hex(avatar.skin),
    hair: hex(avatar.hair),
    outfit: hex(avatar.outfit),
    accent: hex(avatar.accent),
    hairStyle: avatar.hairStyle,
    accessory: avatar.accessory,
  };
  for (const dir of ["down", "up", "left", "right"] as const) {
    for (const frame of [0, 1]) {
      make(scene, `player-${dir}-${frame}`, 32, 44, (g) => drawCharacter(g, look, dir, frame));
    }
  }

  regions.forEach((region, index) => {
    const mentor = region.region.mentor;
    const mentorLook: CharacterLook = {
      skin: [0xf6d3b8, 0xc98d62, 0x9b6a45, 0xe8b796][index % 4],
      hair: [0x8a8f98, 0x5a3a22, 0x2f2a3a, 0xd9c27a][index % 4],
      outfit: hex(mentor.color),
      accent: hex(region.region.theme.accent),
      hairStyle: (["long", "bun", "short", "spiky"] as const)[index % 4],
      robe: true,
    };
    make(scene, `npc-${region.moduleSlug}`, 32, 44, (g) => drawCharacter(g, mentorLook, "down", 0));
    groundTexture(scene, `ground-${region.moduleSlug}`, hex(region.region.theme.ground), hex(region.region.theme.groundAlt));
    pathTexture(scene, `path-${region.moduleSlug}`, hex(region.region.theme.path));
    propTexture(
      scene,
      `prop-${region.moduleSlug}`,
      region.region.theme.prop,
      hex(region.region.theme.ground),
      hex(region.region.theme.accent)
    );
    make(scene, `gate-${region.moduleSlug}`, 96, 112, (g) => drawGate(g, hex(region.region.theme.accent), true));
  });

  make(scene, "npc-guide", 32, 44, (g) =>
    drawCharacter(g, { skin: 0xc98d62, hair: 0xd9c27a, outfit: 0x4b3f8f, accent: 0xffc857, robe: true, hairStyle: "bun" }, "down", 0)
  );
  groundTexture(scene, "ground-world", 0x2b2a5e, 0x25244f);
  pathTexture(scene, "path-world", 0x4a4396);
  make(scene, "water", 64, 64, (g) => {
    g.fillStyle(0x1b3a6b);
    g.fillRect(0, 0, 64, 64);
    g.fillStyle(0x2a5590, 0.7);
    g.fillRect(8, 20, 18, 3);
    g.fillRect(36, 44, 18, 3);
  });
  make(scene, "terminal-locked", 40, 52, (g) => drawTerminal(g, 0x4a5068, true, false));
  make(scene, "terminal-open", 40, 52, (g) => drawTerminal(g, 0xffc857, false, false));
  make(scene, "terminal-done", 40, 52, (g) => drawTerminal(g, 0x2f7d5b, false, true));
  make(scene, "world-gate-open", 96, 112, (g) => drawGate(g, 0x5ee6b0, true));
  make(scene, "world-gate-locked", 96, 112, (g) => drawGate(g, 0x5ee6b0, false));
  make(scene, "boss-open", 96, 112, (g) => drawGate(g, 0xff7a6b, true));
  make(scene, "boss-locked", 96, 112, (g) => drawGate(g, 0xff7a6b, false));
  make(scene, "exit-gate", 96, 112, (g) => drawGate(g, 0x6cc5ff, true));
  make(scene, "spark", 8, 8, (g) => {
    g.fillStyle(0xffffff);
    g.fillCircle(4, 4, 4);
  });
}

export function createAnimations(scene: Phaser.Scene) {
  for (const dir of ["down", "up", "left", "right"] as const) {
    const key = `walk-${dir}`;
    if (scene.anims.exists(key)) continue;
    scene.anims.create({
      key,
      frames: [{ key: `player-${dir}-0` }, { key: `player-${dir}-1` }],
      frameRate: 7,
      repeat: -1,
    });
  }
}
