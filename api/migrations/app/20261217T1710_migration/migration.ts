#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1be191f6347c615efed1e699530d2f009196f7a0a3245f4221efd0af618768d6/contract.js';
import startContract from '../../snapshots/1be191f6347c615efed1e699530d2f009196f7a0a3245f4221efd0af618768d6/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c34cf2c1bfae80da38409b4a5519dd74c471d4f68d45752ae4e387755b70574f/contract.js';
import endContract from '../../snapshots/c34cf2c1bfae80da38409b4a5519dd74c471d4f68d45752ae4e387755b70574f/contract.json' with { type: 'json' };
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
