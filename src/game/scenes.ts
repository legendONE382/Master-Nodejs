import Phaser from "phaser";
import type { GameBridge, GameQuestState, GameRegionState, Interactable } from "./bridge";
import { buildTextures, createAnimations } from "./textures";

const SPEED = 190;
const INTERACT_RADIUS = 74;

interface BaseSceneData {
  bridge: GameBridge;
}

abstract class ExplorerScene extends Phaser.Scene {
  protected bridge!: GameBridge;
  protected player!: Phaser.Physics.Arcade.Sprite;
  protected interactables: Interactable[] = [];
  protected prompt!: Phaser.GameObjects.Text;
  protected keys!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
  };
  private lastSaved = { x: 0, y: 0, at: 0 };
  private stepTimer = 0;
  protected sceneKind: "world" | "region" = "world";
  protected regionSlug = "javascript-forest";

  protected initBase(): void {
    this.bridge = this.registry.get("bridge") as GameBridge;
    this.interactables = [];
    const keyboard = this.input.keyboard;
    if (keyboard) {
      const cursors = keyboard.createCursorKeys();
      this.keys = {
        up: cursors.up,
        down: cursors.down,
        left: cursors.left,
        right: cursors.right,
        w: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        e: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        space: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      };
    }
  }

  protected createPlayer(x: number, y: number): void {
    this.player = this.physics.add.sprite(x, y, "player-down-0");
    this.player.setCollideWorldBounds(true);
    this.player.setDepth(y);
    this.player.body?.setSize(18, 14);
    this.player.body?.setOffset(7, 28);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.lastSaved = { x, y, at: 0 };
    this.prompt = this.add
      .text(0, 0, "", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "14px",
        color: "#ffffff",
        backgroundColor: "#1b1740",
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 1)
      .setDepth(5000)
      .setVisible(false);
  }

  protected addSolid(
    x: number,
    y: number,
    key: string,
    group: Phaser.Physics.Arcade.StaticGroup
  ): Phaser.Physics.Arcade.Sprite {
    const sprite = group.create(x, y, key) as Phaser.Physics.Arcade.Sprite;
    sprite.setOrigin(0.5, 1);
    sprite.setDepth(y);
    sprite.refreshBody();
    return sprite;
  }

  protected addBarrier(x: number, y: number, width: number, height: number): void {
    const zone = this.add.rectangle(x, y, width, height, 0x000000, 0);
    this.physics.add.existing(zone, true);
    this.physics.add.collider(this.player, zone);
  }

  protected addInteractable(item: Interactable): void {
    this.interactables.push(item);
  }

  protected updateBase(time: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    let vx = 0;
    let vy = 0;
    if (this.keys) {
      if (this.keys.left.isDown || this.keys.a.isDown) vx -= 1;
      if (this.keys.right.isDown || this.keys.d.isDown) vx += 1;
      if (this.keys.up.isDown || this.keys.w.isDown) vy -= 1;
      if (this.keys.down.isDown || this.keys.s.isDown) vy += 1;
      if (Phaser.Input.Keyboard.JustDown(this.keys.e) || Phaser.Input.Keyboard.JustDown(this.keys.space)) {
        this.bridge.pressInteract();
      }
    }
    vx += this.bridge.input.x;
    vy += this.bridge.input.y;
    const length = Math.hypot(vx, vy);
    if (length > 1) {
      vx /= length;
      vy /= length;
    }
    body.setVelocity(vx * SPEED, vy * SPEED);
    const moving = length > 0.1;
    const animations = this.bridge.settings.animations;

    if (moving) {
      const direction = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? "left" : "right") : vy < 0 ? "up" : "down";
      if (animations) this.player.anims.play(`walk-${direction}`, true);
      else this.player.setTexture(`player-${direction}-0`);
      this.stepTimer += 1;
      if (this.stepTimer % 26 === 0) this.bridge.emit({ type: "sound", kind: "step" });
    } else {
      this.player.anims.stop();
      this.player.setTexture(this.player.texture.key.replace(/-1$/, "-0"));
    }
    this.player.setDepth(this.player.y);

    let nearest: Interactable | null = null;
    let nearestDistance = Infinity;
    for (const item of this.interactables) {
      const distance = Math.hypot(item.x - this.player.x, item.y - this.player.y);
      if (distance < item.radius && distance < nearestDistance) {
        nearest = item;
        nearestDistance = distance;
      }
    }
    if (nearest) {
      this.prompt.setText(nearest.label).setPosition(nearest.x, nearest.y - 62).setVisible(true);
      if (this.bridge.consumeInteract()) {
        this.bridge.emit({ type: "sound", kind: "interact" });
        nearest.action();
      }
    } else {
      this.prompt.setVisible(false);
      this.bridge.consumeInteract();
    }

    if (time - this.lastSaved.at > 4000) {
      const moved = Math.hypot(this.player.x - this.lastSaved.x, this.player.y - this.lastSaved.y);
      if (moved > 40) {
        this.lastSaved = { x: this.player.x, y: this.player.y, at: time };
        this.bridge.emit({
          type: "position",
          position: { scene: this.sceneKind, region: this.regionSlug, x: Math.round(this.player.x), y: Math.round(this.player.y) },
        });
      } else {
        this.lastSaved.at = time;
      }
    }
  }
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create(): void {
    const bridge = this.registry.get("bridge") as GameBridge;
    buildTextures(this, bridge.state.profile?.avatar ?? { skin: "#e8b796", hair: "#2f2a3a", hairStyle: "short", outfit: "#2f7d5b", accent: "#f2c14e", accessory: "none" }, bridge.state.regions);
    createAnimations(this);
    const position = bridge.state.profile?.position;
    const region = bridge.state.regions.find((r) => r.moduleSlug === position?.region || r.region.slug === position?.region);
    if (position?.scene === "region" && region?.unlocked) {
      this.scene.start("Region", { moduleSlug: region.moduleSlug });
    } else {
      this.scene.start("World");
    }
    bridge.emit({ type: "ready" });
  }
}

export class WorldScene extends ExplorerScene {
  private readonly width = 2400;
  private readonly height = 1500;

  constructor() {
    super("World");
  }

  create(): void {
    this.initBase();
    this.sceneKind = "world";
    const regions = this.bridge.state.regions;
    const physics = this.physics;
    physics.world.setBounds(0, 0, this.width, this.height);

    this.add.tileSprite(0, 0, this.width, this.height, "ground-world").setOrigin(0, 0).setDepth(-10);
    this.add.tileSprite(0, 0, this.width, 96, "water").setOrigin(0, 0).setDepth(-9);
    this.add.tileSprite(0, this.height - 96, this.width, 96, "water").setOrigin(0, 0).setDepth(-9);
    this.add.tileSprite(0, 0, 96, this.height, "water").setOrigin(0, 0).setDepth(-9);
    this.add.tileSprite(this.width - 96, 0, 96, this.height, "water").setOrigin(0, 0).setDepth(-9);

    const solids = physics.add.staticGroup();
    const points = regions.map((region) => ({
      region,
      x: 150 + region.region.world.x * (this.width - 300),
      y: 170 + region.region.world.y * (this.height - 340),
    }));

    const path = this.add.graphics().setDepth(-8);
    path.lineStyle(46, 0x4a4396, 0.9);
    path.beginPath();
    points.forEach((point, index) => {
      if (index === 0) path.moveTo(point.x, point.y);
      else path.lineTo(point.x, point.y);
    });
    path.strokePath();
    path.lineStyle(34, 0x5a52b0, 0.6);
    path.beginPath();
    points.forEach((point, index) => {
      if (index === 0) path.moveTo(point.x, point.y);
      else path.lineTo(point.x, point.y);
    });
    path.strokePath();

    for (let i = 0; i < 70; i += 1) {
      const x = 140 + ((i * 331) % (this.width - 280));
      const y = 140 + ((i * 197) % (this.height - 280));
      if (points.some((p) => Math.hypot(p.x - x, p.y - y) < 150)) continue;
      this.addSolid(x, y, "prop-javascript-fundamentals", solids);
    }

    const start = points[0];
    const saved = this.bridge.state.profile?.position;
    const spawn =
      saved && saved.scene === "world" && saved.x > 0 && saved.y > 0
        ? { x: Math.min(this.width - 140, Math.max(140, saved.x)), y: Math.min(this.height - 140, Math.max(140, saved.y)) }
        : { x: start.x + 110, y: start.y + 120 };
    this.createPlayer(spawn.x, spawn.y);
    physics.add.collider(this.player, solids);

    points.forEach((point) => {
      const { region } = point;
      const gateKey = region.unlocked ? "world-gate-open" : "world-gate-locked";
      const gate = this.add.image(point.x, point.y, gateKey).setOrigin(0.5, 1).setDepth(point.y);
      gate.setScale(0.9);
      this.add
        .text(point.x, point.y - 116, region.region.name, {
          fontFamily: "system-ui, sans-serif",
          fontSize: "18px",
          fontStyle: "bold",
          color: "#ffffff",
          backgroundColor: "#1b1740",
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5, 1)
        .setDepth(point.y + 1);
      this.add
        .text(point.x, point.y - 94, `${region.completed}/${region.total} missions`, {
          fontFamily: "system-ui, sans-serif",
          fontSize: "13px",
          color: region.unlocked ? "#b9f5d8" : "#ffb4a8",
        })
        .setOrigin(0.5, 1)
        .setDepth(point.y + 1);

      if (!region.unlocked) {
        this.addBarrier(point.x, point.y - 20, 110, 60);
        this.addInteractable({
          x: point.x,
          y: point.y + 40,
          radius: 110,
          label: `${region.region.name} is locked`,
          action: () =>
            this.bridge.emit({
              type: "npc",
              name: "Gate",
              role: region.region.name,
              lines: [
                `The gate to ${region.region.name} is sealed.`,
                "Pass the assessment of the region before it to open this path. Progress cannot be skipped.",
              ],
            }),
        });
      } else {
        this.addInteractable({
          x: point.x,
          y: point.y + 30,
          radius: 96,
          label: `Enter ${region.region.name}`,
          action: () => this.bridge.emit({ type: "enter-region", moduleSlug: region.moduleSlug }),
        });
      }
    });

    this.addSolid(start.x + 220, start.y + 160, "npc-guide", solids).setScale(1.2);
    this.add
      .text(start.x + 220, start.y + 104, "Dean Node", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "13px",
        color: "#ffe9a8",
      })
      .setOrigin(0.5, 1);
    this.addInteractable({
      x: start.x + 220,
      y: start.y + 150,
      radius: 90,
      label: "Talk to Dean Node",
      action: () =>
        this.bridge.emit({
          type: "npc",
          name: "Dean Node",
          role: "Academy Guide",
          lines: [
            "Welcome to the Runtime Academy. Every gate on this map is a region of the Node.js curriculum.",
            "Walk to an open gate and press E, or tap the action button, to enter. Inside, each terminal is a mission.",
            "Finish a region's missions and pass its boss gate to unlock the next region.",
          ],
        }),
    });

    this.cameras.main.setBounds(0, 0, this.width, this.height);
    this.bridge.emit({ type: "scene", scene: "world", region: "" });
  }

  update(time: number): void {
    this.updateBase(time);
  }
}

export class RegionScene extends ExplorerScene {
  private moduleSlug = "";
  private regionState!: GameRegionState;
  private readonly width = 2000;
  private readonly height = 1300;

  constructor() {
    super("Region");
  }

  init(data: { moduleSlug?: string }): void {
    this.moduleSlug = data?.moduleSlug ?? "";
  }

  create(): void {
    this.initBase();
    this.sceneKind = "region";
    const found = this.bridge.state.regions.find((r) => r.moduleSlug === this.moduleSlug) ?? this.bridge.state.regions[0];
    this.regionState = found;
    this.regionSlug = found.region.slug;
    const moduleSlug = found.moduleSlug;
    const quests = found.quests;
    const rows = Math.ceil(quests.length / 5);
    const worldHeight = Math.max(this.height, 420 + rows * 230);
    const worldWidth = this.width;
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);

    this.add.tileSprite(0, 0, worldWidth, worldHeight, `ground-${moduleSlug}`).setOrigin(0, 0).setDepth(-10);

    const solids = this.physics.add.staticGroup();
    const road = this.add.graphics().setDepth(-9);
    road.lineStyle(70, Phaser.Display.Color.HexStringToColor(found.region.theme.path).color, 0.95);
    road.beginPath();
    road.moveTo(220, 220);
    road.lineTo(worldWidth - 220, 220);
    road.strokePath();

    const layout: { quest: GameQuestState; x: number; y: number }[] = [];
    quests.forEach((quest, index) => {
      const row = Math.floor(index / 5);
      const column = index % 5;
      const x = row % 2 === 0 ? 420 + column * 290 : worldWidth - 420 - column * 290;
      const y = 420 + row * 230;
      layout.push({ quest, x, y });
    });
    for (let i = 0; i < layout.length - 1; i += 1) {
      road.lineStyle(56, Phaser.Display.Color.HexStringToColor(found.region.theme.path).color, 0.9);
      road.beginPath();
      road.moveTo(layout[i].x, layout[i].y);
      road.lineTo(layout[i + 1].x, layout[i + 1].y);
      road.strokePath();
    }

    for (let i = 0; i < 60; i += 1) {
      const x = 120 + ((i * 271) % (worldWidth - 240));
      const y = 320 + ((i * 173) % (worldHeight - 380));
      if (layout.some((l) => Math.hypot(l.x - x, l.y - y) < 120)) continue;
      if (Math.abs(y - 220) < 90) continue;
      this.addSolid(x, y, `prop-${moduleSlug}`, solids);
    }

    const saved = this.bridge.state.profile?.position;
    const spawn =
      saved && saved.scene === "region" && saved.region === found.region.slug
        ? { x: Math.min(worldWidth - 140, Math.max(140, saved.x)), y: Math.min(worldHeight - 140, Math.max(140, saved.y)) }
        : { x: 260, y: 250 };
    this.createPlayer(spawn.x, spawn.y);
    this.physics.add.collider(this.player, solids);

    this.add.image(150, 220, "exit-gate").setOrigin(0.5, 1).setScale(0.75).setDepth(220);
    this.addInteractable({
      x: 150,
      y: 250,
      radius: 90,
      label: "Return to the world map",
      action: () => this.bridge.emit({ type: "exit-region" }),
    });

    const mentorX = 520;
    const mentorY = 210;
    this.addSolid(mentorX, mentorY, `npc-${moduleSlug}`, solids).setScale(1.25);
    this.add
      .text(mentorX, mentorY - 58, `${found.region.mentor.name} · ${found.region.mentor.role}`, {
        fontFamily: "system-ui, sans-serif",
        fontSize: "13px",
        color: "#ffffff",
        backgroundColor: "#1b1740",
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(mentorY + 1);
    this.addInteractable({
      x: mentorX,
      y: mentorY,
      radius: 96,
      label: `Talk to ${found.region.mentor.name}`,
      action: () =>
        this.bridge.emit({
          type: "npc",
          name: found.region.mentor.name,
          role: found.region.mentor.role,
          lines: [
            `Welcome to ${found.region.name}. ${found.region.tagline}`,
            `${quests.filter((q) => q.status === "completed").length} of ${quests.length} missions are complete here.`,
            "Walk to a glowing terminal and press E to begin a mission. Finished missions show a green tick.",
          ],
        }),
    });

    for (const { quest, x, y } of layout) {
      const key = quest.boss
        ? quest.status === "completed"
          ? "boss-open"
          : quest.status === "locked"
            ? "boss-locked"
            : "boss-open"
        : quest.status === "completed"
          ? "terminal-done"
          : quest.status === "locked"
            ? "terminal-locked"
            : "terminal-open";
      const sprite = quest.boss
        ? this.add.image(x, y, key).setOrigin(0.5, 1).setScale(0.8).setDepth(y)
        : this.addSolid(x, y, key, solids);
      sprite.setDepth(y);
      if (quest.status === "available" || quest.status === "active") {
        if (this.bridge.settings.animations) {
          this.tweens.add({ targets: sprite, alpha: { from: 1, to: 0.72 }, duration: 900, yoyo: true, repeat: -1 });
        }
      }
      this.add
        .text(x, y - (quest.boss ? 96 : 60), quest.title, {
          fontFamily: "system-ui, sans-serif",
          fontSize: "12px",
          align: "center",
          color: quest.status === "locked" ? "#b6afdc" : "#ffffff",
          backgroundColor: "#1b1740",
          padding: { x: 6, y: 2 },
          wordWrap: { width: 190 },
        })
        .setOrigin(0.5, 1)
        .setDepth(y + 2);

      this.addInteractable({
        x,
        y: y - 10,
        radius: quest.boss ? 110 : 86,
        label:
          quest.status === "locked"
            ? "Mission locked"
            : quest.status === "completed"
              ? `${quest.title} · review`
              : quest.boss
                ? `Challenge the ${found.region.name} gate`
                : `Start: ${quest.title}`,
        action: () => {
          if (quest.status === "locked") {
            this.bridge.emit({
              type: "npc",
              name: found.region.mentor.name,
              role: found.region.mentor.role,
              lines: ["That mission is locked. Complete the mission before it first."],
            });
            return;
          }
          this.bridge.emit({ type: "quest", questSlug: quest.slug });
        },
      });
    }

    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);
    this.bridge.emit({ type: "scene", scene: "region", region: found.region.slug });
  }

  update(time: number): void {
    this.updateBase(time);
  }
}
