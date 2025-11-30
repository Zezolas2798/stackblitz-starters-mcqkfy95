// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        primary: {
          DEFAULT: "#2563eb", // Um azul profissional
          foreground: "#ffffff",
        },
        secondary: {
          DEFAULT: "#f1f5f9", // Cinza muito claro para fundos
          foreground: "#0f172a",
        },
        sidebar: {
          DEFAULT: "#0f172a", // Azul escuro quase preto para o menu
          foreground: "#f8fafc",
        }
      },
    },
  },
  plugins: [],
};
export default config;