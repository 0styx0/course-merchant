#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0a0f394315bdf55b9d82c9b13e979fd3e01d07b4be075469fe66d36b976a855d/contract.js';
import endContract from '../../snapshots/0a0f394315bdf55b9d82c9b13e979fd3e01d07b4be075469fe66d36b976a855d/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/5dbf3608c278f5ad46ee505cb8cd7caa01ab5c630d0b6824b6008d23128c8e36/contract.js';
import startContract from '../../snapshots/5dbf3608c278f5ad46ee505cb8cd7caa01ab5c630d0b6824b6008d23128c8e36/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'Course',
        column: 'summary',
        type: 'text',
        temporaryDefault: sql`''`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
