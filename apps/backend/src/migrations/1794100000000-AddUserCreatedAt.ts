import { MigrationInterface, QueryRunner} from 'typeorm';

export class AddUserCreatedAt1794100000000 implements MigrationInterface {
    name = 'AddUserCreatedAt1794100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Existing users get the migration time, since their real creation time was never stored.
    await queryRunner.query(
      `ALTER TABLE "users" ADD "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN "createdAt"');
  }
}