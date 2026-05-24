import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		// Svelte plugin will be added by SvelteKit
	],
	test: {
		include: ['src/tests/**/*.spec.ts', 'src/**/*.spec.ts'],
		environment: 'node',
		globals: true,
	}
});
