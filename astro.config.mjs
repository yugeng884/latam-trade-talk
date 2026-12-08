import tailwind from "@astrojs/tailwind";
import { defineConfig } from "astro/config";

// 言外之意 · 中拉商务沟通
// 站点主体仍是 public/ 下的静态页（app.html 工作台、intro.html 说明页等），
// Astro 只负责首页与后续要改版的营销页面。构建产物 dist/ 会自动带上 public/ 的全部文件。
export default defineConfig({
  site: "https://www.latamtalk.online",
  integrations: [tailwind()],
  build: { assets: "_assets" },
});
