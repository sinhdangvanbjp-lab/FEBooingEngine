import { createRoot } from "react-dom/client";
import "./index.css";
import { applyTheme } from "./theme";
import { loadRuntimeConfig } from "./config/runtimeConfig";

async function bootstrap() {
  // Đồng bộ theme tokens vào CSS variables ngay khi khởi động
  applyTheme();

  // Đảm bảo tải xong runtime config (/config.json + fallback .env) trước khi khởi tạo & render App
  await loadRuntimeConfig();

  // Tải tenant-payments.json trước khi render (cần cho mã VietQR)
  const { vietQrService } = await import("./services/vietQrService");
  await vietQrService.load();

  const { default: App } = await import("./App.tsx");
  createRoot(document.getElementById("root")!).render(<App />);
}

bootstrap();
