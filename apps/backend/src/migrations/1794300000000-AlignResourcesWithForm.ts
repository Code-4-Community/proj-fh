import { MigrationInterface, QueryRunner } from 'typeorm';

/** Referral questions the form answers with Yes / No / Maybe instead of a boolean. */
const REFERRAL_COLUMNS = [
  'can_refer_directly',
  'has_referral_contact',
  'provides_followup',
];

const OLD_TAG_GROUPS = [
  'population',
  'intake_process',
  'required_documentation',
  'contact_method',
  'red_flag',
  'food_assistance_type',
  'food_type',
  'pricing',
  'frequency',
  'estimated_wait_time',
  'housing_service_type',
  'accessibility',
  'cultural_competency',
  'program_observation',
];
const NEW_TAG_GROUPS = [
  ...OLD_TAG_GROUPS,
  'language',
  'dietary_restriction',
  'allergy',
];

const enumValues = (values: string[]) =>
  values.map((value) => `'${value}'`).join(', ');

/**
 * Aligns the resources schema with the vetting form in apps/frontend/src/components/submitResource/formSections.ts,
 * which is the source of truth:
 * - zip_code becomes optional and eligibility (no longer asked) is dropped.
 * - public_field gains zip_code, since the form lets zip code be shown publicly.
 * - The three referral yes/no questions become yes_no_maybe, since the form offers Maybe.
 * - recommend_minor_concerns is renamed to the form's value, recommend_with_concerns.
 * - tag_group gains language, dietary_restriction and allergy. The type is recreated rather than altered with
 *   ADD VALUE, so the next migration can insert tags in those groups inside the same transaction.
 */
export class AlignResourcesWithForm1794300000000 implements MigrationInterface {
  name = 'AlignResourcesWithForm1794300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "resources" ALTER COLUMN "zip_code" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "resources" DROP COLUMN "eligibility"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."public_field" ADD VALUE IF NOT EXISTS 'zip_code'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."recommendation" RENAME VALUE 'recommend_minor_concerns' TO 'recommend_with_concerns'`,
    );

    for (const column of REFERRAL_COLUMNS) {
      await queryRunner.query(
        `ALTER TABLE "resources" ALTER COLUMN "${column}" TYPE "public"."yes_no_maybe" USING (CASE WHEN "${column}" THEN 'yes' ELSE 'no' END)::"public"."yes_no_maybe"`,
      );
    }

    await this.replaceTagGroupType(queryRunner, NEW_TAG_GROUPS);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Tags in the new groups are removed by the next migration's down.
    await this.replaceTagGroupType(queryRunner, OLD_TAG_GROUPS);

    for (const column of REFERRAL_COLUMNS) {
      // Maybe has no boolean equivalent and becomes false.
      await queryRunner.query(
        `ALTER TABLE "resources" ALTER COLUMN "${column}" TYPE boolean USING ("${column}" = 'yes')`,
      );
    }

    await queryRunner.query(
      `ALTER TYPE "public"."recommendation" RENAME VALUE 'recommend_with_concerns' TO 'recommend_minor_concerns'`,
    );

    // Postgres can't drop an enum value, so public_field is recreated without zip_code.
    await queryRunner.query(
      `UPDATE "resources" SET "public_fields" = array_remove("public_fields", 'zip_code')`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."public_field" RENAME TO "public_field_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."public_field" AS ENUM('website', 'phone', 'email', 'address')`,
    );
    await queryRunner.query(
      `ALTER TABLE "resources" ALTER COLUMN "public_fields" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "resources" ALTER COLUMN "public_fields" TYPE "public"."public_field" array USING "public_fields"::text[]::"public"."public_field"[]`,
    );
    await queryRunner.query(
      `ALTER TABLE "resources" ALTER COLUMN "public_fields" SET DEFAULT '{}'`,
    );
    await queryRunner.query(`DROP TYPE "public"."public_field_old"`);

    await queryRunner.query(`ALTER TABLE "resources" ADD "eligibility" text`);
    // Fails if any resource was saved without a zip code since this migration ran.
    await queryRunner.query(
      `ALTER TABLE "resources" ALTER COLUMN "zip_code" SET NOT NULL`,
    );
  }

  /** Replaces the tag_group enum with one holding the given values, converting tags.group to it. */
  private async replaceTagGroupType(
    queryRunner: QueryRunner,
    values: string[],
  ): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."tag_group" RENAME TO "tag_group_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."tag_group" AS ENUM(${enumValues(values)})`,
    );
    await queryRunner.query(
      `ALTER TABLE "tags" ALTER COLUMN "group" TYPE "public"."tag_group" USING "group"::text::"public"."tag_group"`,
    );
    await queryRunner.query(`DROP TYPE "public"."tag_group_old"`);
  }
}
