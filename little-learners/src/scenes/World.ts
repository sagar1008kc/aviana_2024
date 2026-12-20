import Phaser from "phaser";
import { controls, heroKey, DPR, GRASS_TOP, GROUND_Y, RES, WORLD_H, WORLD_W, vibrate, type ColorName, type Learnable } from "../config";
import { ANIMALS, THINGS, butterflyInfo, flowerInfo } from "../learn";
import { FLOWER_COLOR_NAMES } from "../art";
import { sfx } from "../audio";
import { EMOJI_FONT } from "../words";

type Img = Phaser.GameObjects.Image;

const ISLANDS = [
  { x: 900, y: 380, key: "islandL", w: 440, deco: [["roseBushPeach", -95, 0.62], ["tulipBush", 70, 0.6]] },
  { x: 1300, y: 270, key: "islandS", w: 250, deco: [["sunflower", -30, 0.7], ["sunflower", 20, 0.6]] },
  { x: 1660, y: 160, key: "islandM", w: 330, deco: [["pinkBush", 0, 0.5]] },
  { x: 2230, y: 390, key: "islandM", w: 330, deco: [["daisy", -60, 0.8], ["hibiscus", 50, 0.8]] },
  { x: 2600, y: 270, key: "islandS", w: 250, deco: [] },
  { x: 3560, y: 380, key: "islandL", w: 440, deco: [["roseBush", 0, 0.55]] },
  { x: 3920, y: 270, key: "islandS", w: 250, deco: [["tulipBush", 0, 0.45]] },
] as const;

const STAR_SPOTS: [number, number][] = [
  [900, 350], [1300, 240], [1610, 130], [1720, 130], [2230, 360], [2600, 240], [3560, 350], [3920, 240],
  [520, 500], [1500, 520], [2000, 500], [2950, 480], [3250, 520], [4200, 520], [300, 560], [2450, 560],
];

/** Where an object at world x with this scroll factor should sit to appear near x when the camera is there. */
const px = (x: number, sf: number) => x * sf + 640 * (1 - sf);

export class World extends Phaser.Scene {
  private heroBody!: Phaser.GameObjects.Zone;
  private hero!: Img;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private lastGround = 0;
  private wasGround = true;
  private walkT = 0;
  private walkFrame = false;
  private facing = 1;
  private touchingIsland = -1;
  private flowers: Img[] = [];
  private planted: Img[] = [];
  private stars: Img[] = [];
  private freeSpots: number[] = [];
  private sparkles!: Phaser.GameObjects.Particles.ParticleEmitter;
  private puffs!: Phaser.GameObjects.Particles.ParticleEmitter;
  private nightRect!: Phaser.GameObjects.Rectangle;
  private fireflies: Img[] = [];
  private rainbows: Img[] = [];
  private night = false;
  private playing = false;
  private bendT = 0;
  /** One of each animal, so a helping quest can show a feeling over it. */
  private animalByKey: Record<string, Img> = {};
  private moodTag?: Phaser.GameObjects.Container;
  private moodTarget?: Img;
  private moodDir = 0;

  constructor() {
    super("World");
  }

  create() {
    this.flowers = [];
    this.planted = [];
    this.stars = [];
    this.fireflies = [];
    this.rainbows = [];
    this.animalByKey = {};
    this.moodTag = undefined;
    this.moodTarget = undefined;
    this.moodDir = 0;
    this.night = false;
    this.playing = true;
    this.wasGround = true;
    const cam = this.cameras.main;
    cam.setBounds(0, -3000, WORLD_W, 3000 + WORLD_H);
    this.physics.world.setBounds(0, -3000, WORLD_W, 3000 + WORLD_H);

    this.buildBackdrop();
    this.buildGround();
    this.buildIslands();
    this.buildAnimals();
    this.buildButterflies();
    this.buildHero();
    this.buildStars();
    this.buildNight();

    this.sparkles = this.add.particles(0, 0, "spark", {
      speed: { min: 90, max: 260 }, scale: { start: 0.55, end: 0 }, lifespan: 650, rotate: { min: 0, max: 180 },
      tint: [0xfff59d, 0xffffff, 0x81d4fa, 0xf8bbd0, 0xc5e1a5], emitting: false,
    }).setDepth(5500);
    this.puffs = this.add.particles(0, 0, "puff", {
      speedX: { min: -90, max: 90 }, speedY: { min: -40, max: -5 }, scale: { start: 0.5, end: 1.1 }, alpha: { start: 0.8, end: 0 },
      lifespan: 450, emitting: false,
    }).setDepth(645);

    // Tap empty grass to plant a flower; tap empty sky for a little sparkle.
    this.input.on("pointerdown", (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length) return;
      const wp = p.positionToCamera(cam) as Phaser.Math.Vector2;
      if (wp.y > GRASS_TOP + 8 && wp.y < WORLD_H - 8) {
        this.plant(wp.x, Math.max(wp.y, GRASS_TOP + 30), undefined, p);
      } else if (wp.y < GRASS_TOP) {
        this.sparkles.explode(6, wp.x, wp.y);
        sfx.sparkle();
      }
    });

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = this.input.keyboard!.addKeys("W,A,S,D") as Record<string, Phaser.Input.Keyboard.Key>;

    cam.startFollow(this.hero, true, 0.1, 0.1, 0, 60);
    this.layout();
    this.scale.on("resize", this.layout, this);

    const ev = this.game.events;
    const handlers: [string, (...a: never[]) => void][] = [
      ["start", () => (this.playing = true)],
      ["toggleNight", () => this.setNight(!this.night)],
      ["rain", (seconds: number) => this.afterRain(seconds)],
      ["cheer", () => this.cheer()],
      ["mood", (m: { animal: string; emoji: string } | null) => this.showMood(m)],
    ];
    for (const [e, fn] of handlers) ev.on(e, fn);
    this.events.once("shutdown", () => {
      this.scale.off("resize", this.layout, this);
      for (const [e, fn] of handlers) ev.off(e, fn);
    });
  }

  private layout() {
    const w = this.scale.width, h = this.scale.height;
    const cam = this.cameras.main;
    cam.setSize(w, h);
    // Portrait phones: zoom in a little more and leave room under the meadow for the thumb buttons.
    const portrait = h > w * 1.1;
    const zoom = portrait ? Math.min(h / WORLD_H, w / 430) : Math.min(h / WORLD_H, w / 600);
    cam.setZoom(zoom);
    const pad = portrait ? (100 * DPR) / zoom : 0;
    cam.setBounds(0, -3000, WORLD_W, 3000 + WORLD_H + pad);
  }

  // ---------- helpers ----------

  private img(x: number, y: number, key: string, scale = 1, depth = y) {
    return this.add.image(x, y, key).setOrigin(0.5, 1).setScale(scale / RES).setDepth(depth);
  }

  /** Make anything tappable: it wiggles, sparkles and tells the child what it is. */
  private learnable(obj: Img, info: Learnable, opts: { pixel?: boolean; radius?: number; wiggle?: "squash" | "hop" | "none" } = {}) {
    if (opts.radius) {
      const r = opts.radius * RES;
      obj.setInteractive({ hitArea: new Phaser.Geom.Circle(obj.width / 2, obj.height / 2, r), hitAreaCallback: Phaser.Geom.Circle.Contains, useHandCursor: true });
    } else if (opts.pixel) {
      obj.setInteractive({ pixelPerfect: true, alphaTolerance: 20, useHandCursor: true });
    } else {
      obj.setInteractive({ useHandCursor: true });
    }
    obj.on("pointerdown", (p: Phaser.Input.Pointer) => {
      const wp = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      this.sparkles.explode(10, wp.x, wp.y);
      sfx.pop();
      vibrate();
      const kind = opts.wiggle ?? "squash";
      if (kind === "hop") {
        if (!obj.getData("hopping")) {
          obj.setData("hopping", true);
          this.tweens.add({ targets: obj, y: obj.y - 36, duration: 180, yoyo: true, ease: "Quad.out", onComplete: () => obj.setData("hopping", false) });
        }
      } else if (kind === "squash" && !obj.getData("squashing")) {
        obj.setData("squashing", true);
        const sx = obj.scaleX, sy = obj.scaleY;
        this.tweens.add({
          targets: obj, scaleX: sx * 1.1, scaleY: sy * 0.9, duration: 110, yoyo: true, ease: "Sine.out",
          onComplete: () => { obj.setScale(sx, sy); obj.setData("squashing", false); },
        });
      }
      this.game.events.emit("learn", info, obj, p.x, p.y);
    });
    return obj;
  }

  // ---------- building the meadow ----------

  private buildBackdrop() {
    // Rainbow, mountains, far forest and near hills move slower than the ground: that is what makes it feel deep.
    const rb = this.img(px(1750, 0.15), GRASS_TOP + 10, "rainbow", 1.1, 3.5).setScrollFactor(0.15, 1).setAlpha(0.55);
    this.learnable(rb, THINGS.rainbow, { pixel: true, wiggle: "none" });
    this.rainbows.push(rb);

    const mountains: [number, number, number][] = [[250, 1.05, 0.25], [1900, 0.85, 0.25], [3700, 1.15, 0.25]];
    for (const [x, s, sf] of mountains) {
      const m = this.img(px(x, sf), GRASS_TOP + 20, "mountain", s, 2).setScrollFactor(sf, 1);
      this.learnable(m, THINGS.mountain, { pixel: true, wiggle: "none" });
    }
    // Distant floating islands that gently bob, just for wonder.
    for (const [x, y, s] of [[1200, 230, 0.35], [2900, 170, 0.3], [4300, 260, 0.33]] as const) {
      const isl = this.add.image(px(x, 0.35), y, "islandM").setScale(s / RES).setScrollFactor(0.35, 1).setDepth(3).setAlpha(0.85);
      this.tweens.add({ targets: isl, y: y - 12, duration: 2600 + x % 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    }
    for (let x = -200; x < WORLD_W * 0.45 + 2400; x += 1590) this.img(x, GRASS_TOP + 22, "forestFar", 1, 4).setScrollFactor(0.45, 1).setOrigin(0, 1);
    for (let x = -200; x < WORLD_W * 0.7 + 2400; x += 1590) this.img(x, GRASS_TOP + 26, "hillsNear", 1, 5).setScrollFactor(0.7, 1).setOrigin(0, 1);
    for (const x of [600, 700, 1400, 2500, 3300, 3400]) {
      const p = this.img(px(x, 0.85), GRASS_TOP + 14, "pine", 0.55 + (x % 3) * 0.1, 6).setScrollFactor(0.85, 1);
      this.learnable(p, THINGS.pine, { pixel: true });
    }
  }

  private buildGround() {
    this.add.tileSprite(0, GRASS_TOP - 10, WORLD_W, WORLD_H - GRASS_TOP + 10, "ground").setOrigin(0).setTileScale(1 / RES).setDepth(10);
    // Rich soil below the meadow (only seen on tall phone screens).
    this.add.rectangle(0, WORLD_H - 6, WORLD_W, 606, 0x6d432b).setOrigin(0).setDepth(10);
    const soil = new Phaser.Math.RandomDataGenerator(["soil"]);
    for (let i = 0; i < 120; i++) {
      this.add.ellipse(soil.between(0, WORLD_W), soil.between(WORLD_H + 20, WORLD_H + 300), soil.between(8, 22), soil.between(5, 12), 0x8d6e63, 0.7).setDepth(11);
    }

    const ground = this.add.zone(WORLD_W / 2, GROUND_Y + 40, WORLD_W, 80);
    this.physics.add.existing(ground, true);
    this.registry.set("ground", ground);

    // Big trees and bushes stand behind the path; animals and the pond sit in front of it.
    this.learnable(this.img(150, GROUND_Y - 8, "tree", 1, 600), THINGS.tree, { pixel: true });
    this.learnable(this.img(2960, GROUND_Y - 10, "tree", 0.8, 600), THINGS.tree, { pixel: true });
    this.learnable(this.img(4290, GROUND_Y - 8, "tree2", 0.95, 600), THINGS.tree, { pixel: true });

    const behind: [string, number, number][] = [
      ["roseBush", 330, 0.85], ["tulipBush", 470, 0.8], ["pinkBush", 1420, 0.85], ["pinkBush", 1610, 0.8], ["pinkBush", 1790, 0.75],
      ["roseBushPeach", 2460, 0.7], ["tulipBush", 3360, 0.75], ["roseBush", 4020, 0.7],
    ];
    for (const [key, x, s] of behind) this.learnable(this.img(x, GROUND_Y - 4, key, s, 620), THINGS[key], { pixel: true });
    for (const x of [2060, 2100, 2140, 3780]) this.learnable(this.img(x, GROUND_Y - 6, "sunflower", 0.9 + (x % 7) * 0.03, 615), THINGS.sunflower, { pixel: true });

    const front: [string, number, number][] = [["daisy", 1980, 700], ["hibiscus", 2040, 706], ["daisy", 760, 712], ["hibiscus", 3880, 708]];
    for (const [key, x, y] of front) this.learnable(this.img(x, y, key, 0.9), THINGS[key], { pixel: true });

    this.learnable(this.img(3060, 712, "pond", 1, 660), THINGS.pond, { pixel: true, wiggle: "none" });

    // A meadow full of little flowers to tap, count and brush past.
    const rnd = new Phaser.Math.RandomDataGenerator(["aviyans"]);
    for (let i = 0; i < 170; i++) {
      const x = rnd.between(20, WORLD_W - 20);
      const y = rnd.between(GRASS_TOP + 16, WORLD_H - 18);
      if (x > 2810 && x < 3310 && y > 640) continue; // keep the pond clear
      const color = rnd.pick(FLOWER_COLOR_NAMES);
      const f = this.add.image(x, y, `f_${color}`).setScale(rnd.realInRange(0.8, 1.25) / RES).setDepth(y - 30).setAngle(rnd.between(-20, 20));
      this.learnable(f, flowerInfo(color), { radius: 22, wiggle: "squash" });
      this.flowers.push(f);
    }
  }

  private buildIslands() {
    const platforms = this.physics.add.staticGroup();
    ISLANDS.forEach((d, i) => {
      const isl = this.add.image(d.x, d.y, d.key).setOrigin(0.5, 0).setScale(1 / RES, 0.75 / RES).setDepth(610);
      this.tweens.add({ targets: isl, scaleX: 1.015 / RES, duration: 2200 + i * 170, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      this.learnable(isl, THINGS.island, { pixel: true, wiggle: "none" });
      for (const [key, dx, s] of d.deco) {
        const o = this.img(d.x + dx, d.y + 30, key, s, 611);
        this.learnable(o, THINGS[key], { pixel: true });
      }
      const z = this.add.zone(d.x, d.y + 32, d.w - 46, 20);
      platforms.add(z);
      const b = z.body as Phaser.Physics.Arcade.StaticBody;
      b.checkCollision.down = false;
      b.checkCollision.left = false;
      b.checkCollision.right = false;
      z.setData("idx", i);
    });
    this.registry.set("platforms", platforms);
  }

  private buildAnimals() {
    const add = (key: string, x: number, y: number, range: [number, number], speed: number, scale = 1) => {
      const a = this.img(x, y, key, scale);
      this.learnable(a, ANIMALS[key], { pixel: true, wiggle: "hop" });
      this.wander(a, range, speed);
      this.animalByKey[key] ??= a;
      return a;
    };
    add("goat", 720, 676, [560, 960], 55);
    const ch = add("chicken", 1180, 694, [1040, 1360], 70, 0.85);
    this.time.addEvent({ delay: 2600, loop: true, callback: () => { if (!ch.getData("moving")) this.tweens.add({ targets: ch, angle: 22, duration: 140, yoyo: true, repeat: 1 }); } });
    add("cow", 1880, 666, [1720, 2080], 40, 0.95);
    add("sheep", 2420, 686, [2300, 2700], 45, 0.9);
    const duck = this.img(3000, 700, "duck", 0.75, 680);
    this.learnable(duck, ANIMALS.duck, { pixel: true, wiggle: "hop" });
    this.wander(duck, [2890, 3220], 35, false);
    this.animalByKey.duck = duck;
    const frog = this.img(3265, 712, "frog", 0.75, 712);
    this.learnable(frog, ANIMALS.frog, { pixel: true, wiggle: "hop" });
    this.animalByKey.frog = frog;
    this.time.addEvent({ delay: 3800, loop: true, callback: () => this.tweens.add({ targets: frog, y: 680, duration: 200, yoyo: true, ease: "Quad.out" }) });
    add("bunny", 3720, 692, [3560, 3960], 80, 0.85);
    add("goat", 4300, 670, [4200, 4360], 45, 0.8);
  }

  private wander(a: Img, [min, max]: [number, number], speed: number, rock = true) {
    const go = () => {
      const tx = Phaser.Math.Between(min, max);
      if (Math.abs(tx - a.x) < 30) return this.time.delayedCall(1200, go);
      a.setFlipX(tx < a.x).setData("moving", true);
      const bob = rock ? this.tweens.add({ targets: a, angle: { from: -3, to: 3 }, yoyo: true, repeat: -1, duration: 200 }) : null;
      this.tweens.add({
        targets: a, x: tx, duration: (Math.abs(tx - a.x) / speed) * 1000, ease: "Sine.inOut",
        onComplete: () => {
          bob?.stop();
          a.setAngle(0).setData("moving", false);
          this.time.delayedCall(Phaser.Math.Between(1500, 5000), go);
        },
      });
    };
    this.time.delayedCall(Phaser.Math.Between(400, 3000), go);
  }

  private buildButterflies() {
    const cols: ColorName[] = ["blue", "yellow", "pink", "orange", "purple"];
    const homes = [400, 1000, 1550, 2150, 2700, 3200, 3700, 4100];
    homes.forEach((hx, i) => {
      const color = cols[i % cols.length];
      const b = this.add.image(hx, 520, `bf_${color}`).setScale(1 / RES).setDepth(700);
      const s = b.scaleX;
      this.tweens.add({ targets: b, scaleX: s * 0.3, duration: 110 + i * 7, yoyo: true, repeat: -1 });
      const fly = (fast = false) => {
        this.tweens.add({
          targets: b, x: hx + Phaser.Math.Between(-260, 260), y: Phaser.Math.Between(fast ? 200 : 380, 610),
          duration: fast ? 700 : Phaser.Math.Between(1800, 3600), ease: "Sine.inOut", onComplete: () => fly(),
        });
      };
      fly();
      this.learnable(b, butterflyInfo(color), { radius: 30, wiggle: "none" });
      b.on("pointerdown", () => {
        this.tweens.killTweensOf(b);
        this.tweens.add({ targets: b, scaleX: s * 0.3, duration: 80, yoyo: true, repeat: -1 });
        fly(true);
      });
    });
  }

  private buildHero() {
    this.heroBody = this.add.zone(600, GROUND_Y - 59, 38, 118);
    this.physics.add.existing(this.heroBody);
    const body = this.heroBody.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true).setMaxVelocity(400, 1200);
    this.physics.add.collider(this.heroBody, this.registry.get("ground"));
    this.physics.add.collider(this.heroBody, this.registry.get("platforms"), (_h, z) => {
      this.touchingIsland = (z as Phaser.GameObjects.Zone).getData("idx");
    });
    this.hero = this.img(600, GROUND_Y, heroKey("b"), 1, 640);
    this.learnable(this.hero, THINGS.hero, { pixel: true, wiggle: "none" });
  }

  private buildStars() {
    this.freeSpots = STAR_SPOTS.map((_, i) => i);
    Phaser.Utils.Array.Shuffle(this.freeSpots);
    for (let i = 0; i < 8; i++) this.spawnStar();
  }

  private spawnStar() {
    const idx = this.freeSpots.shift();
    if (idx === undefined) return;
    const [x, y] = STAR_SPOTS[idx];
    const s = this.add.image(x, y, "star").setScale(0).setDepth(650).setData("spot", idx);
    this.tweens.add({ targets: s, scale: 0.75 / RES, duration: 400, ease: "Back.out" });
    this.tweens.add({ targets: s, y: y - 10, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    this.tweens.add({ targets: s, angle: { from: -8, to: 8 }, duration: 1300, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    this.stars.push(s);
  }

  private collect(s: Img) {
    this.stars.splice(this.stars.indexOf(s), 1);
    this.tweens.killTweensOf(s);
    sfx.chime();
    vibrate(20);
    this.sparkles.explode(16, s.x, s.y);
    this.tweens.add({ targets: s, scale: 1.2 / RES, alpha: 0, y: s.y - 50, duration: 350, onComplete: () => s.destroy() });
    this.freeSpots.push(s.getData("spot"));
    this.time.delayedCall(5000, () => this.spawnStar());
    this.game.events.emit("star");
  }

  private buildNight() {
    this.nightRect = this.add.rectangle(-20000, -20000, 60000, 60000, 0x3a4a8c).setOrigin(0).setScrollFactor(0).setDepth(5000).setAlpha(0).setBlendMode(Phaser.BlendModes.MULTIPLY);
    for (let i = 0; i < 46; i++) {
      const f = this.add.image(Phaser.Math.Between(0, WORLD_W), Phaser.Math.Between(420, 700), "glow").setDepth(5001).setAlpha(0).setScale(0.55 / RES).setBlendMode(Phaser.BlendModes.ADD);
      this.fireflies.push(f);
    }
  }

  // ---------- magic ----------

  private plant(x: number, y: number, color?: ColorName, pointer?: Phaser.Input.Pointer) {
    const c = color ?? Phaser.Utils.Array.GetRandom(FLOWER_COLOR_NAMES);
    const f = this.add.image(x, y, `bloom_${c}`).setOrigin(0.5, 1).setScale(0).setDepth(y);
    this.tweens.add({ targets: f, scale: 0.85 / RES, duration: 600, ease: "Back.out" });
    this.tweens.add({ targets: f, angle: { from: -5, to: 5 }, duration: 1600, yoyo: true, repeat: -1, ease: "Sine.inOut", delay: 600 });
    this.learnable(f, flowerInfo(c), { pixel: true });
    this.sparkles.explode(12, x, y - 30);
    this.puffs.explode(4, x, y);
    sfx.grow();
    vibrate(15);
    this.planted.push(f);
    if (this.planted.length > 60) this.planted.shift()?.destroy();
    this.game.events.emit("planted", c, pointer?.x, pointer?.y);
  }

  private setNight(night: boolean) {
    this.night = night;
    this.game.events.emit("night", night);
    this.tweens.add({ targets: this.nightRect, alpha: night ? 1 : 0, duration: 1600, ease: "Sine.inOut" });
    this.tweens.add({ targets: this.rainbows, alpha: night ? 0.08 : 0.55, duration: 1600 });
    for (const f of this.fireflies) {
      this.tweens.killTweensOf(f);
      if (night) {
        const fx = f.x, fy = f.y;
        this.tweens.add({ targets: f, alpha: { from: 0, to: 0.9 }, duration: 500 + Math.random() * 600, yoyo: true, repeat: -1, delay: 1000 + Math.random() * 2000, repeatDelay: Math.random() * 900 });
        this.tweens.add({ targets: f, x: fx + Phaser.Math.Between(-80, 80), y: fy + Phaser.Math.Between(-50, 50), duration: 3000 + Math.random() * 3000, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      } else this.tweens.add({ targets: f, alpha: 0, duration: 400 });
    }
  }

  private afterRain(seconds: number) {
    const hx = this.heroBody.x;
    for (let i = 0; i < 7; i++) {
      this.time.delayedCall(1500 + i * ((seconds * 1000 - 1500) / 7), () => {
        const x = Phaser.Math.Clamp(hx + Phaser.Math.Between(-520, 520), 40, WORLD_W - 40);
        this.plant(x, Phaser.Math.Between(GRASS_TOP + 40, WORLD_H - 20));
      });
    }
    this.time.delayedCall(seconds * 1000 - 800, () => {
      // After rain, a bright rainbow appears near you.
      const rb = this.img(px(hx + 300, 0.15), GRASS_TOP + 10, "rainbow", 0.9, 1).setScrollFactor(0.15, 1).setAlpha(0);
      this.learnable(rb, THINGS.rainbow, { pixel: true, wiggle: "none" });
      this.rainbows.push(rb);
      this.tweens.add({ targets: rb, alpha: 0.75, duration: 1500, hold: 9000, yoyo: true, onComplete: () => { rb.destroy(); this.rainbows.splice(this.rainbows.indexOf(rb), 1); } });
    });
  }

  private cheer() {
    const b = this.heroBody.body as Phaser.Physics.Arcade.Body;
    if (b.blocked.down || b.touching.down) b.setVelocityY(-520);
    this.sparkles.explode(24, this.hero.x, this.hero.y - 80);
  }

  /** A feeling bubble over the animal a helping quest is about (null clears it). */
  private showMood(m: { animal: string; emoji: string } | null) {
    this.moodTag?.destroy();
    this.moodTag = undefined;
    this.moodTarget = m ? this.animalByKey[m.animal] : undefined;
    // Clear the old arrow; the next frame points to the new friend if they're off screen.
    this.game.events.emit("moodDir", (this.moodDir = 0));
    if (!m || !this.moodTarget) return;
    const c = this.add.container(0, 0).setDepth(5200);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.12).fillCircle(0, 4, 38);
    g.fillStyle(0xffffff, 1).fillCircle(0, 0, 38);
    g.fillTriangle(-10, 32, 10, 32, 0, 52);
    g.lineStyle(4, 0xf06292, 1).strokeCircle(0, 0, 38);
    const t = this.add.text(0, 0, m.emoji, { fontFamily: EMOJI_FONT, fontSize: "46px", padding: { top: 6, bottom: 6 } }).setOrigin(0.5);
    c.add([g, t]);
    c.setScale(0.2);
    this.tweens.add({ targets: c, scale: 1, duration: 350, ease: "Back.out" });
    this.tweens.add({ targets: t, angle: { from: -8, to: 8 }, duration: 700, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    this.moodTag = c;
  }

  // ---------- every frame ----------

  update(time: number, dt: number) {
    const body = this.heroBody.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;
    if (onGround) this.lastGround = time;

    const k = this.keys, c = this.cursors;
    const left = this.playing && (c.left.isDown || k.A.isDown || controls.left);
    const right = this.playing && (c.right.isDown || k.D.isDown || controls.right);
    const jumpPressed =
      this.playing &&
      (Phaser.Input.Keyboard.JustDown(c.up) || Phaser.Input.Keyboard.JustDown(c.space) || Phaser.Input.Keyboard.JustDown(k.W) || controls.jump);
    controls.jump = false;

    const speed = 270;
    const target = left === right ? 0 : left ? -speed : speed;
    body.setVelocityX(Phaser.Math.Linear(body.velocity.x, target, onGround ? 0.35 : 0.15));
    if (target !== 0) this.facing = target > 0 ? 1 : -1;

    if (jumpPressed && time - this.lastGround < 130) {
      body.setVelocityY(-900);
      this.lastGround = 0;
      sfx.boing();
      vibrate(10);
      this.puffs.explode(5, this.heroBody.x, this.heroBody.y + 59);
      this.tweens.add({ targets: this.hero, scaleY: 1.12 / RES, scaleX: 0.9 / RES, duration: 120, yoyo: true });
    }

    if (onGround && !this.wasGround) {
      sfx.land();
      this.puffs.explode(6, this.heroBody.x, this.heroBody.y + 59);
      this.tweens.add({ targets: this.hero, scaleY: 0.86 / RES, scaleX: 1.1 / RES, duration: 90, yoyo: true });
      if (this.touchingIsland >= 0) this.game.events.emit("landedIsland", this.touchingIsland);
    }
    this.touchingIsland = -1;
    this.wasGround = onGround;

    // Pick the drawing: jumping, walking (two steps) or standing.
    const moving = Math.abs(body.velocity.x) > 40;
    let frame = heroKey("b");
    if (!onGround) frame = heroKey("jump");
    else if (moving) {
      this.walkT += dt;
      if (this.walkT > 140) {
        this.walkT = 0;
        this.walkFrame = !this.walkFrame;
      }
      frame = this.walkFrame ? heroKey("a") : heroKey("b");
    }
    this.hero.setTexture(frame).setFlipX(this.facing < 0);
    const bob = onGround && moving ? Math.abs(Math.sin(time / 70)) * 4 : 0;
    const feet = this.heroBody.y + 59;
    this.hero.setPosition(this.heroBody.x, feet + 5 - bob).setDepth(feet >= 630 ? feet : 900);

    // The feeling bubble follows its animal; tell the UI which way to walk when it's off screen.
    if (this.moodTag && this.moodTarget) {
      const a = this.moodTarget;
      this.moodTag.setPosition(a.x, a.y - a.displayHeight - 50);
      const view = this.cameras.main.worldView;
      const dir = a.x < view.x + 20 ? -1 : a.x > view.right - 20 ? 1 : 0;
      if (dir !== this.moodDir) this.game.events.emit("moodDir", (this.moodDir = dir));
    }

    // Stars
    for (const s of this.stars.slice()) {
      if (Math.abs(s.x - this.heroBody.x) < 48 && Math.abs(s.y - this.heroBody.y) < 80 && s.scale > 0.1) this.collect(s);
    }

    // Flowers bend as you brush past them.
    this.bendT += dt;
    if (moving && onGround && this.bendT > 90) {
      this.bendT = 0;
      for (const f of this.flowers) {
        if (Math.abs(f.x - this.heroBody.x) < 26 && !f.getData("bend")) {
          f.setData("bend", true);
          const a = f.angle;
          this.tweens.add({ targets: f, angle: a + 30 * Math.sign(body.velocity.x), duration: 160, yoyo: true, ease: "Sine.out", onComplete: () => { f.setAngle(a); f.setData("bend", false); } });
        }
      }
    }
  }
}
