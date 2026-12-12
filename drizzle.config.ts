import { defineConfig } from 'drizzle-kit';

// drizzle-kit only generates the SQL files: the Tauri SQL plugin embeds and applies them
// (src-tauri/src/migrations.rs), and the repository tests apply the same files.
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/infrastructure/database/schema.ts',
  out: './src/infrastructure/database/migrations',
});
