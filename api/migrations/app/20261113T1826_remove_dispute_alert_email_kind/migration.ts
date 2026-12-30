#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/b4c2af8e1d46ce26876abb784a7d831bdb864780b91b4d6ce0342ea5b10f0104/contract.js';
import endContract from '../../snapshots/b4c2af8e1d46ce26876abb784a7d831bdb864780b91b4d6ce0342ea5b10f0104/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/8912398855e121e525c4a173e5ff5e94e8faeab45f108f18d0cc21a2531bd677/contract.js';
import startContract from '../../snapshots/8912398855e121e525c4a173e5ff5e94e8faeab45f108f18d0cc21a2531bd677/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';

const { sql: db, contract } = postgres({ contract: contractFromJson<End>(endContract) });

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dataTransform(contract, 'delete-dispute-alert-emails', {
        check: () =>
          db.public.EmailOutbox.select('id')
            // @ts-expect-error the end contract of this applied migration no longer lists dispute_alert; its SQL is in ops.json
            .where((f, fns) => fns.eq(f.kind, 'dispute_alert'))
            .limit(1),
        run: () =>
          // @ts-expect-error the end contract of this applied migration no longer lists dispute_alert; its SQL is in ops.json
          db.public.EmailOutbox.delete().where((f, fns) => fns.eq(f.kind, 'dispute_alert')),
      }),
      this.dropCheckConstraint({
        schema: 'public',
        table: 'EmailOutbox',
        constraint: 'EmailOutbox_kind_check_cba6a3d8',
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'EmailOutbox',
        constraint: 'EmailOutbox_kind_check_1434f8a5',
        expression: sql`"kind" IN ('access_granted', 'already_owned', 'access_suspended')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
