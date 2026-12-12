import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['src/**/*.spec.ts'],
		environment: 'node',
		globals: true,
		coverage: {
			provider: 'v8',
			include: ['src/domain/**/*.ts', 'src/application/**/*.ts', 'src/infrastructure/**/*.ts'],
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
