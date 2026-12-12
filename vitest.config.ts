import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['src/**/*.spec.ts'],
		environment: 'node',
		globals: true,
		coverage: {
			provider: 'v8',
			include: ['src/domain/**/*.ts'],
			thresholds: {
				// The ranking is the heart of the project: 100% coverage is mandatory (PRD phase 01)
				'src/domain/services/ranking.service.ts': {
					statements: 100,
					branches: 100,
					functions: 100,
					lines: 100
				}
			}
		}
	}
});
