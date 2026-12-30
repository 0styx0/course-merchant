#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/b61dc9dd4644a5999f92a2513ad9c69be4ed3f7728091cefa4506541f6bdd36a/contract.js';
import endContract from '../../snapshots/b61dc9dd4644a5999f92a2513ad9c69be4ed3f7728091cefa4506541f6bdd36a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/6ad488f72c99549e64a47beb5a5398ca8fa093576e4b72856bf95165cc1f8592/contract.js';
import startContract from '../../snapshots/6ad488f72c99549e64a47beb5a5398ca8fa093576e4b72856bf95165cc1f8592/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Admin',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('passwordHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Admin',
        constraint: 'Admin_email_key',
        columns: ['email'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
