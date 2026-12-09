import { MigrationInterface, QueryRunner } from 'typeorm';

export class LibraryAddPricing1795600000000 implements MigrationInterface {
  name = 'LibraryAddPricing1795600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "library"."books" ADD "price" integer`);
    await queryRunner.query(
      `ALTER TABLE "library"."books" ADD "fine_price" integer`,
    );
    await queryRunner.query(`ALTER TABLE "library"."loans" ADD "cost" integer`);
    await queryRunner.query(
      `ALTER TABLE "library"."loans" ADD "fine_charges" integer`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "library"."loans" DROP COLUMN "fine_charges"`,
    );
    await queryRunner.query(`ALTER TABLE "library"."loans" DROP COLUMN "cost"`);
    await queryRunner.query(
      `ALTER TABLE "library"."books" DROP COLUMN "fine_price"`,
    );
    await queryRunner.query(`ALTER TABLE "library"."books" DROP COLUMN "price"`);
  }
}