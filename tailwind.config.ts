import type { Config } from "tailwindcss";

/**
 * Aviyans design tokens. A warm "paper" canvas, deep "ink" text and a
 * playful-but-accessible accent palette. Each accent has a 600/700 shade
 * that meets WCAG AA contrast on white/paper for text and icons.
 */
const scale = (c50: string, c100: string, c200: string, c500: string, c600: string, c700: string) => ({ 50: c50, 100: c100, 200: c200, 500: c500, 600: c600, 700: c700 });

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#1D1640", soft: "#4A4370", mute: "#5C5683" },
        paper: { DEFAULT: "#FFF8EE", deep: "#FCEFD9", line: "#EEDFC6" },
        grape: scale("#F5F1FF", "#EAE2FF", "#D4C4FF", "#8358F0", "#6534D9", "#4F22B8"),
        sun: scale("#FFFBEB", "#FFF1C2", "#FFE38A", "#FFC43D", "#B57A00", "#8A5C00"),
        coral: scale("#FFF4F2", "#FFE1DB", "#FFC2B7", "#FF6B57", "#D63F2B", "#A82E1E"),
        mint: scale("#EDFDF7", "#CCF6E8", "#99EDD2", "#1FC9A0", "#0B8A6C", "#086B54"),
        sky: scale("#F0F8FF", "#D9EEFF", "#B3DCFF", "#3AA8F5", "#0B72BF", "#095A96"),
        berry: scale("#FFF0F7", "#FCDDEC", "#F8B8D7", "#E2459A", "#B8237A", "#901A5F"),
        leaf: scale("#F1FBF0", "#DAF3D6", "#B5E6AD", "#4CB944", "#2E7F28", "#22621E"),
        ocean: scale("#EFF5FF", "#DBE7FF", "#B5CDFF", "#4A7DF0", "#2554C7", "#1C419C"),
        amber: scale("#FFF8ED", "#FFEBC9", "#FFD38F", "#F59E0B", "#B45309", "#8C4006"),
        slate: scale("#F5F6FA", "#E6E8F0", "#CDD1E0", "#7480A0", "#4E5878", "#3B435D"),
      },
      fontFamily: {
        display: ['"Fredoka Variable"', "ui-rounded", "system-ui", "sans-serif"],
        body: ['"Nunito Variable"', "ui-rounded", "system-ui", "sans-serif"],
      },
      // Kid-friendly minimum: the smallest text size is 13px.
      fontSize: { xs: ["0.8125rem", { lineHeight: "1.125rem" }] },
      borderRadius: { blob: "2rem", xl2: "1.25rem" },
      boxShadow: {
        pop: "0 4px 0 0 rgba(29,22,64,0.9)",
        "pop-sm": "0 2px 0 0 rgba(29,22,64,0.9)",
        soft: "0 10px 30px -12px rgba(29,22,64,0.25)",
      },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        pop: { "0%": { transform: "scale(.9)", opacity: "0" }, "100%": { transform: "scale(1)", opacity: "1" } },
        wiggle: { "0%,100%": { transform: "rotate(0)" }, "25%": { transform: "rotate(-6deg)" }, "75%": { transform: "rotate(6deg)" } },
        rise: { "0%": { transform: "translateY(12px)", opacity: "0" }, "100%": { transform: "translateY(0)", opacity: "1" } },
        twinkle: { "0%,100%": { opacity: ".35", transform: "scale(.8)" }, "50%": { opacity: "1", transform: "scale(1.1)" } },
        sway: { "0%,100%": { transform: "rotate(-8deg)" }, "50%": { transform: "rotate(8deg)" } },
        glow: { "0%": { transform: "scale(1)", opacity: ".55" }, "70%,100%": { transform: "scale(1.7)", opacity: "0" } },
        shimmer: { "0%": { backgroundPosition: "100% 0" }, "60%,100%": { backgroundPosition: "0% 0" } },
        drop: { "0%": { transform: "translateY(-600%)" }, "70%": { transform: "translateY(0)" }, "85%": { transform: "translateY(-10%)" }, "100%": { transform: "translateY(0)" } },
      },
      animation: {
        float: "float 4s ease-in-out infinite",
        pop: "pop .35s cubic-bezier(.2,1.4,.4,1) both",
        wiggle: "wiggle .6s ease-in-out",
        rise: "rise .45s ease-out both",
        twinkle: "twinkle 2.4s ease-in-out infinite",
        drop: "drop .45s ease-in both",
        sway: "sway 2.2s ease-in-out infinite",
        glow: "glow 2.2s ease-out infinite",
        shimmer: "shimmer 3.5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
