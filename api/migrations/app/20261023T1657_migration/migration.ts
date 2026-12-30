#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/6ad488f72c99549e64a47beb5a5398ca8fa093576e4b72856bf95165cc1f8592/contract.js';
import endContract from '../../snapshots/6ad488f72c99549e64a47beb5a5398ca8fa093576e4b72856bf95165cc1f8592/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ca8a7177c4d47a88cc0b353f9f32db3180f6ce6db1c5103580625f5f2de0cb8d/contract.js';
import startContract from '../../snapshots/ca8a7177c4d47a88cc0b353f9f32db3180f6ce6db1c5103580625f5f2de0cb8d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropIndex({
        schema: 'public',
        table: 'CourseStatus',
        index: 'CourseStatus_courseId_changedAt_idx_fa8d8656',
      }),
      this.addUnique({
        schema: 'public',
        table: 'CourseStatus',
        constraint: 'CourseStatus_courseId_changedAt_key',
        columns: ['courseId', 'changedAt'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
