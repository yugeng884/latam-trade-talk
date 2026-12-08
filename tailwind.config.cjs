const defaultTheme = require("tailwindcss/defaultTheme");

module.exports = {
  content: ["./src/**/*.{astro,html,js,jsx,ts,tsx,vue}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter Variable", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", ...defaultTheme.fontFamily.sans],
        serif: ["Songti SC", "STSong", "SimSun", "Noto Serif SC", "Source Han Serif SC", "Georgia", "serif"],
        kai: ["Kaiti SC", "STKaiti", "KaiTi", "FangSong", "serif"],
      },
      colors: {
        ink: "var(--c-ink)",
        ink2: "var(--c-ink2)",
        ink3: "var(--c-ink3)",
        paper: "var(--c-paper)",
        card: "var(--c-card)",
        navy: "var(--c-navy)",
        blue: "var(--c-blue)",
        amber: "var(--c-amber)",
        ok: "var(--c-ok)",
      },
      backgroundColor: { default: "var(--c-paper)", offset: "var(--c-card)" },
      textColor: { default: "var(--c-ink)", offset: "var(--c-ink2)" },
      borderColor: { default: "var(--c-line)" },
      borderRadius: { card: "22px", pill: "999px" },
      boxShadow: {
        card: "0 1px 0 rgba(255,255,255,.9) inset, 0 18px 40px -24px rgba(120,86,20,.35)",
        lift: "0 28px 60px -32px rgba(120,86,20,.45)",
      },
      maxWidth: { measure: "62ch" },
    },
  },
  plugins: [require("tailwindcss-fluid-type")],
};
