#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/7b1c762993fb85dab40d8f9242304b4e077285cdc0e011cebb8e04ddf84af5af/contract.js';
import startContract from '../../snapshots/7b1c762993fb85dab40d8f9242304b4e077285cdc0e011cebb8e04ddf84af5af/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/8912398855e121e525c4a173e5ff5e94e8faeab45f108f18d0cc21a2531bd677/contract.js';
import endContract from '../../snapshots/8912398855e121e525c4a173e5ff5e94e8faeab45f108f18d0cc21a2531bd677/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.alterColumnType({
        schema: 'public',
        table: 'Course',
        column: 'description',
        type: 'jsonb',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
