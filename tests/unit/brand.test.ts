import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const pub = path.resolve(__dirname, "../../public");

describe("brand assets", () => {
  it("ships every icon the web app manifest references", () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(pub, "manifest.webmanifest"), "utf8"));
    expect(manifest.short_name).toBe("Avianaa");
    expect(manifest.icons.some((i: { purpose: string }) => i.purpose === "maskable")).toBe(true);
    for (const icon of manifest.icons) expect(fs.existsSync(path.join(pub, icon.src)), icon.src).toBe(true);
  });
  it("has the logo files, and the SVGs are font-independent (no <text>)", () => {
    for (const f of ["avianaa-logo.svg", "avianaa-logo-white.svg", "avianaa-logo-black.svg", "avianaa-logo-adaptive.svg", "avianaa-a.svg", "avianaa-a-white.svg", "avianaa-app-icon.svg"]) {
      const svg = fs.readFileSync(path.join(pub, "brand", f), "utf8");
      expect(svg).toContain("<title>");
      expect(svg).not.toContain("<text");
    }
    const fav = fs.readFileSync(path.join(pub, "favicon.svg"), "utf8");
    expect(fav).toContain("prefers-color-scheme:dark"); // readable in light and dark browser tabs
    expect(fs.existsSync(path.join(pub, "apple-touch-icon.png"))).toBe(true);
  });
});
