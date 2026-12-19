import Phaser from "phaser";
import { allArt } from "../art";
import { RES } from "../config";
import logoUrl from "../../../public/brand/avianaa-logo.svg?url";
import girlAvatarUrl from "../assets/girl-avatar.webp?url";

/** Turns every SVG drawing into a texture, then starts the meadow. */
export class Boot extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload() {
    const urls: string[] = [];
    for (const a of allArt()) {
      const url = URL.createObjectURL(new Blob([a.svg], { type: "image/svg+xml" }));
      urls.push(url);
      this.load.svg(a.key, url, { scale: RES });
    }
    this.load.svg("logo", logoUrl, { scale: RES * 1.6 });
    this.load.image("girlAvatar", girlAvatarUrl);
    this.load.once("complete", () => urls.forEach((u) => URL.revokeObjectURL(u)));
  }

  create() {
    document.getElementById("loading")?.remove();
    this.scene.start("Hub");
  }
}
