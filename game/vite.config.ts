import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Relative asset URLs, so the build can be dropped into any folder, such as /game/.
  base: "./",
  plugins: [react()],
  // Only this computer can open these. Add `-- --host` to try the game on a phone.
  server: { port: 3000 },
  preview: { port: 3000 },
});
