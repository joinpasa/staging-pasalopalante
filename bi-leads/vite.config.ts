import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite builds the React app into /dist. Netlify serves it and runs /netlify/functions.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
