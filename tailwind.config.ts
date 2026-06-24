import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "nsmq-navy": "#0D1B2A",
        "nsmq-gold": "#C9A84C",
        "nsmq-admin-bg": "#F0F4F8",
        "nsmq-contest-bg": "#0A0F1E",
        "nsmq-success": "#16A34A",
        "nsmq-warning": "#EA580C",
        "nsmq-error": "#DC2626",
      },
      fontFamily: {
        heading: ["var(--font-heading)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;