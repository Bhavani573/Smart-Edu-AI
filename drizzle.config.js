import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./configs/schema.js",
  dbCredentials: {
    url: "postgresql://neondb_owner:npg_cQ56ayqfSsdH@ep-shy-mode-a87rr92x-pooler.eastus2.azure.neon.tech/Ai-Study?sslmode=require",
  },
});
