#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/c245cf1f1fbbea860938a795c8f1a1d4698529598daff439573fca2c549cff08/contract.js';
import endContract from '../../snapshots/c245cf1f1fbbea860938a795c8f1a1d4698529598daff439573fca2c549cff08/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/32cfb75fffdb81318f2a70497bb54f1c6f93a8c7ed24d69b8b89b9ff13c291b1/contract.js';
import startContract from '../../snapshots/32cfb75fffdb81318f2a70497bb54f1c6f93a8c7ed24d69b8b89b9ff13c291b1/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropIndex({
        schema: 'public',
        table: 'CoursePrice',
        index: 'CoursePrice_courseId_effectiveAt_idx_89f66b61',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
