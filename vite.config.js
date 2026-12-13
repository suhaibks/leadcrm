import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function legalPages() {
  function install(server) {
    server.middlewares.use((req, _res, next) => {
      const [path, query = ""] = req.url.split("?");
      if (["/privacy", "/terms"].includes(path)) req.url = path + "/index.html" + (query ? "?" + query : "");
      next();
    });
  }
  return { name: "leadcrm-legal-pages", configureServer: install, configurePreviewServer: install };
}

export default defineConfig({ plugins: [legalPages(), react()] });
