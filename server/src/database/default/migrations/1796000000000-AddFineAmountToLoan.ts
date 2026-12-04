
import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFineAmountToLoan1796000000000
  implements MigrationInterface
{
  name = 'AddFineAmountToLoan1796000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "library"."loans"
      ADD COLUMN "fine_amount" integer NOT NULL DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "library"."loans"
      DROP COLUMN "fine_amount"
    `);
  }
}
