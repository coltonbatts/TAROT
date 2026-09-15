import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Bind the dev server to IPv4 loopback: Vite defaults to `localhost`, which resolves to
  // ::1 here, so anything probing 127.0.0.1 (readiness checks, some tooling) gets a refusal
  // from a server that is plainly running. Production output is unaffected.
  server: { host: "127.0.0.1" },
});
