#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/c245cf1f1fbbea860938a795c8f1a1d4698529598daff439573fca2c549cff08/contract.js';
import startContract from '../../snapshots/c245cf1f1fbbea860938a795c8f1a1d4698529598daff439573fca2c549cff08/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ca8a7177c4d47a88cc0b353f9f32db3180f6ce6db1c5103580625f5f2de0cb8d/contract.js';
import endContract from '../../snapshots/ca8a7177c4d47a88cc0b353f9f32db3180f6ce6db1c5103580625f5f2de0cb8d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'EnrollmentEmail',
        columns: [
          col('emailId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('enrollmentId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['emailId'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'EnrollmentEmail',
        index: 'EnrollmentEmail_enrollmentId_idx_ee5e79c5',
        columns: ['enrollmentId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'EnrollmentEmail',
        foreignKey: {
          name: 'EnrollmentEmail_emailId_fkey',
          columns: ['emailId'],
          references: { schema: 'public', table: 'EmailOutbox', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'EnrollmentEmail',
        foreignKey: {
          name: 'EnrollmentEmail_enrollmentId_fkey',
          columns: ['enrollmentId'],
          references: { schema: 'public', table: 'Enrollment', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
