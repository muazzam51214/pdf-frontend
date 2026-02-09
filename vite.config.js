import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        editor: "editor/index.html",
        dashboard: "dashboard/index.html",
        signup: "signup/index.html",
        signin: "signin/index.html"
      },
    },
  },
});
