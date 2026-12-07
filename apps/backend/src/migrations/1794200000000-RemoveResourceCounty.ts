import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveResourceCounty1794200000000 implements MigrationInterface {
  name = 'RemoveResourceCounty1794200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_resources_county"`);
    await queryRunner.query(`ALTER TABLE "resources" DROP COLUMN "county"`);
    await queryRunner.query(`DROP TYPE "public"."county"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."county" AS ENUM('Suffolk', 'Middlesex', 'Norfolk', 'Essex', 'Worcester', 'Plymouth', 'Hampden', 'Hampshire', 'Berkshire', 'Barnstable', 'Bristol', 'Dukes', 'Nantucket', 'Franklin')`,
    );
    await queryRunner.query(
      `ALTER TABLE "resources" ADD "county" "public"."county"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_resources_county" ON "resources" ("county")`,
    );
  }
}
