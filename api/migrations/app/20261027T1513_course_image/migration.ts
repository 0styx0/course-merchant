#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0a0f394315bdf55b9d82c9b13e979fd3e01d07b4be075469fe66d36b976a855d/contract.js';
import startContract from '../../snapshots/0a0f394315bdf55b9d82c9b13e979fd3e01d07b4be075469fe66d36b976a855d/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/7b1c762993fb85dab40d8f9242304b4e077285cdc0e011cebb8e04ddf84af5af/contract.js';
import endContract from '../../snapshots/7b1c762993fb85dab40d8f9242304b4e077285cdc0e011cebb8e04ddf84af5af/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'CourseImage',
        columns: [
          col('bytes', 'bytea', { notNull: true, codecRef: { codecId: 'pg/bytea@1' } }),
          col('courseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-temporal@1' },
          }),
        ],
        constraints: [primaryKey(['courseId'])],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CourseImage',
        foreignKey: {
          name: 'CourseImage_courseId_fkey',
          columns: ['courseId'],
          references: { schema: 'public', table: 'Course', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
