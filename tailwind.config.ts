import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["'DM Sans'", "sans-serif"],
        body:    ["'DM Sans'", "sans-serif"],
        mono:    ["'DM Mono'", "monospace"],
      },
      colors: {
        forest:  "#FAF6EE",
        canopy:  "#FFFFFF",
        moss:    "#EFE8DA",
        lime:    "#2F6B45",
        "lime-dim": "#25573A",
        sage:    "#5F6B61",
        mist:    "#33443A",
        fog:     "#5F6B61",
        paper:   "#1F3D2B",
      },
      borderRadius: {
        xl2: "20px",
      },
    },
  },
  plugins: [],
};
export default config;
