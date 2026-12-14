/*
 * The migrations as delivered build the same database as the ones they replaced. Before the first
 * delivery, migration 3 of phase 10 (banner, optional platform) was folded into migration 1
 * (docs/PRD/phase-10-banner-and-fields/PRD.md). The fixture is the structure that migrations 1, 2
 * and 3 built, recorded just before the folding.
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { schemaOf } from '../helpers/schemaOf';
import { createTestDriver, migrationFiles } from './betterSqliteDriver';

const BEFORE_FOLDING = JSON.parse(
  readFileSync(new URL('../fixtures/schema/before-folding-phase-10.json', import.meta.url), 'utf8')
) as { migrations: string[]; schema: Record<string, unknown> };

describe('migration history', () => {
  it('has the two migrations of the delivery, the third one folded into the first', () => {
    expect(BEFORE_FOLDING.migrations).toEqual([
      '0000_init.sql',
      '0001_seed_reference_lists.sql',
      '0002_phase10_banner_optional_platform.sql',
    ]);
    expect(migrationFiles()).toEqual(['0000_init.sql', '0001_seed_reference_lists.sql']);
  });

  it('builds the same tables, columns, foreign keys and indexes as migrations 1, 2 and 3 did', () => {
    expect(schemaOf(createTestDriver().sqlite)).toEqual(BEFORE_FOLDING.schema);
  });
});
