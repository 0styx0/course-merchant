#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/b4c2af8e1d46ce26876abb784a7d831bdb864780b91b4d6ce0342ea5b10f0104/contract.js';
import startContract from '../../snapshots/b4c2af8e1d46ce26876abb784a7d831bdb864780b91b4d6ce0342ea5b10f0104/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/f1fbffa6fb4007c6b0240ac87bccd1b469aae5fb139dcd1e42887a2974af13b8/contract.js';
import endContract from '../../snapshots/f1fbffa6fb4007c6b0240ac87bccd1b469aae5fb139dcd1e42887a2974af13b8/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Customer',
        column: col('bulkEmailUnsubscribedAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-temporal@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
