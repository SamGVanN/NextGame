import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		globals: true,
		projects: [
			{
				// Domain, application, infrastructure: plain TypeScript in Node
				extends: true,
				test: {
					name: 'core',
					include: ['src/**/*.spec.ts'],
					exclude: ['src/tests/presentation/**'],
					environment: 'node'
				}
			},
			{
				// Interface: Svelte components and rune stores, compiled by the SvelteKit plugin and
				// rendered in a simulated DOM (choice documented in docs/DEVELOPMENT/testing.md)
				extends: true,
				plugins: [sveltekit(), svelteTesting()],
				test: {
					name: 'presentation',
					include: ['src/tests/presentation/**/*.spec.ts'],
					environment: 'happy-dom'
				}
			}
		],
		coverage: {
			provider: 'v8',
			include: [
				'src/domain/**/*.ts',
				'src/application/**/*.ts',
				'src/infrastructure/**/*.ts',
				'src/presentation/**/*.ts'
			],
			thresholds: {
				// The ranking is the heart of the project: 100% coverage is mandatory (PRD phase 01)
				'src/domain/services/ranking.service.ts': {
					statements: 100,
					branches: 100,
					functions: 100,
					lines: 100
				},
				// Keeping the manual ranks contiguous carries the same weight as the ranking itself
				'src/domain/services/rankOrder.service.ts': {
					statements: 100,
					branches: 100,
					functions: 100,
					lines: 100
				}
			}
		}
	}
});
