import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs from "fs";
import path from "path";
import { defineConfig } from "vite";

const DEFAULT_PMS_API_TARGET = "https://be2026.bluejaypms.com";

/**
 * Đọc địa chỉ server PMS thật từ public/config.json (khóa PMS_API_TARGET).
 * Thiếu file, lỗi JSON hoặc để trống thì dùng giá trị mặc định.
 */
function getPmsApiTarget(): string {
  try {
    const configPath = path.resolve(__dirname, "public/config.json");
    const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
    const target =
      typeof config?.PMS_API_TARGET === "string"
        ? config.PMS_API_TARGET.trim()
        : "";
    return target || DEFAULT_PMS_API_TARGET;
  } catch (error) {
    console.warn(
      "[vite.config] Không đọc được PMS_API_TARGET từ public/config.json, dùng mặc định.",
      error,
    );
    return DEFAULT_PMS_API_TARGET;
  }
}

export default defineConfig(() => {
  const pmsApiTarget = getPmsApiTarget();

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
      },
    },
    server: {
      port: 3000,
      host: "0.0.0.0",
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== "true",
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === "true" ? null : {},
      proxy: {
        "/api": {
          target: pmsApiTarget,
          changeOrigin: true,
          secure: false,
          rewrite: (p) => p.replace(/^\/api\/pms/, "/api"),
        },
      },
    },
  };
});
