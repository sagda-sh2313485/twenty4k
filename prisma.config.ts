import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

// Neon put your database URLs in .env.local, so load that first
config({ path: ".env.local" });
config();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Migrations use the direct connection
    url: env("DATABASE_URL_UNPOOLED"),
  },
});