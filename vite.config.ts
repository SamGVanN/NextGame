import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit()
	],
	server: {
		watch: {
			// The Rust build folder holds thousands of files: watching it stalls the dev server
			ignored: ['**/src-tauri/**']
		}
	}
});
