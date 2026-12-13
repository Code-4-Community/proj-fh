import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Aligns the seeded tags with the options in apps/frontend/src/components/submitResource/formSections.ts,
 * which is the source of truth. The form derives each option's value from its label (e.g. 'LGBTQ+ individuals'
 * -> 'lgbtq_plus_individuals'), and a tag's slug is that value with underscores turned into dashes. That is how
 * the form finds the tag ID for each answer.
 */

type NewTag = [
  category: string,
  group: string,
  label: string,
  slug: string,
  allowsFreeText?: boolean,
];

/** Options the form asks that had no tag. */
export const NEW_TAGS: NewTag[] = [
  ['common', 'language', 'English', 'english'],
  ['common', 'language', 'Spanish', 'spanish'],
  ['common', 'language', 'Portuguese', 'portuguese'],
  ['common', 'language', 'Haitian Creole', 'haitian-creole'],
  ['common', 'language', 'Cape Verdean Creole', 'cape-verdean-creole'],
  ['common', 'language', 'Chinese (Mandarin)', 'chinese-mandarin'],
  ['common', 'language', 'Chinese (Cantonese)', 'chinese-cantonese'],
  ['common', 'language', 'Vietnamese', 'vietnamese'],
  ['common', 'language', 'Arabic', 'arabic'],
  ['common', 'language', 'Russian', 'russian'],
  ['common', 'language', 'French', 'french'],
  [
    'common',
    'language',
    'American Sign Language (ASL)',
    'american-sign-language-asl',
  ],
  ['common', 'language', 'Other', 'other', true],
  ['food_access', 'dietary_restriction', 'Vegetarian', 'vegetarian'],
  ['food_access', 'dietary_restriction', 'Vegan', 'vegan'],
  ['food_access', 'dietary_restriction', 'Halal', 'halal'],
  ['food_access', 'dietary_restriction', 'Kosher', 'kosher'],
  ['food_access', 'dietary_restriction', 'Diabetes', 'diabetes'],
  ['food_access', 'dietary_restriction', 'Low-Sodium', 'low-sodium'],
  ['food_access', 'dietary_restriction', 'Renal', 'renal'],
  ['food_access', 'dietary_restriction', 'Low-Cholesterol', 'low-cholesterol'],
  ['food_access', 'allergy', 'Peanuts', 'peanuts'],
  ['food_access', 'allergy', 'Tree nuts', 'tree-nuts'],
  ['food_access', 'allergy', 'Lactose (Milk)', 'lactose-milk'],
  ['food_access', 'allergy', 'Gluten (Wheat)', 'gluten-wheat'],
  ['food_access', 'allergy', 'Soy', 'soy'],
  ['food_access', 'allergy', 'Shellfish', 'shellfish'],
  ['food_access', 'allergy', 'Fish', 'fish'],
  ['food_access', 'allergy', 'Sesame', 'sesame'],
  ['food_access', 'allergy', 'Eggs', 'eggs'],
  ['food_access', 'population', 'Women', 'women'],
  ['food_access', 'population', 'Men', 'men'],
  [
    'food_access',
    'population',
    'Gender non-conforming',
    'gender-non-conforming',
  ],
];

/** Groups added by AlignResourcesWithForm1794300000000; all of their tags are new. */
const NEW_GROUPS = ['language', 'dietary_restriction', 'allergy'];

type SlugChange = [group: string, oldSlug: string, newSlug: string];

/** Seeded slugs that didn't match the value the form derives from the option's label. */
export const SLUG_CHANGES: SlugChange[] = [
  ['population', 'lgbtq-individuals', 'lgbtq-plus-individuals'],
  [
    'housing_service_type',
    'lgbtq-affirming-housing',
    'lgbtq-plus-affirming-housing',
  ],
  [
    'cultural_competency',
    'lgbtq-affirming-environment',
    'lgbtq-plus-affirming-environment',
  ],
  [
    'cultural_competency',
    'lgbtq-affirming-environment-unsure',
    'lgbtq-plus-affirming-environment-unsure',
  ],
  [
    'cultural_competency',
    'lgbtq-affirming-environment-inapplicable',
    'lgbtq-plus-affirming-environment-inapplicable',
  ],
  ['food_type', 'prepared-meal', 'prepared-meals'],
];

type LabelChange = [
  group: string,
  slug: string,
  oldLabel: string,
  newLabel: string,
];

/** Seeded labels whose wording differs from the form. Slugs are the post-rename ones. */
const LABEL_CHANGES: LabelChange[] = [
  [
    'food_assistance_type',
    'cultural-religious-dietary-options',
    'Cultural/Religious Dietary Options',
    'Cultural/Religious dietary options',
  ],
  [
    'food_assistance_type',
    'food-assistance',
    'Food Assistance',
    'Food assistance',
  ],
  ['food_assistance_type', 'farm-training', 'Farm Training', 'Farm training'],
  [
    'food_assistance_type',
    'farmers-market',
    'Farmers Market',
    "Farmers' market",
  ],
  [
    'food_assistance_type',
    'discounted-food',
    'Discounted Food',
    'Discounted food',
  ],
  [
    'food_assistance_type',
    'child-nutrition-programs',
    'Child Nutrition Programs',
    'Child nutrition programs',
  ],
  ['food_type', 'packaged-food', 'Packaged Food', 'Packaged food'],
  ['food_type', 'prepared-meals', 'Prepared meal', 'Prepared meals'],
  ['housing_service_type', 'basic-needs', 'Basic Needs', 'Basic needs'],
  ['population', 'women-only', 'Women Only', 'Women only'],
  [
    'population',
    'women-and-children-only',
    'Women and Children Only',
    'Women and children only',
  ],
  [
    'population',
    'unaccompanied-youth',
    'Unaccompanied Youth',
    'Unaccompanied youth',
  ],
  [
    'population',
    'survivors-of-domestic-violence',
    'Survivors of Domestic Violence',
    'Survivors of domestic violence',
  ],
  ['contact_method', 'in-person-visit', 'In person visit', 'In-person visit'],
  [
    'required_documentation',
    'social-security-number',
    'Social security number',
    'Social Security number',
  ],
];

export class AlignTagsWithForm1794300000001 implements MigrationInterface {
  name = 'AlignTagsWithForm1794300000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const values = NEW_TAGS.flatMap(
      ([category, group, label, slug, allowsFreeText]) => [
        category,
        group,
        label,
        slug,
        allowsFreeText ?? false,
      ],
    );
    const placeholders = NEW_TAGS.map((_, index) => {
      const offset = index * 5;
      return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5})`;
    }).join(', ');
    await queryRunner.query(
      `INSERT INTO "tags" ("category", "group", "label", "slug", "allows_free_text") VALUES ${placeholders}`,
      values,
    );

    for (const [group, oldSlug, newSlug] of SLUG_CHANGES) {
      await queryRunner.query(
        `UPDATE "tags" SET "slug" = $1 WHERE "group" = $2 AND "slug" = $3 AND "is_custom" = false`,
        [newSlug, group, oldSlug],
      );
    }
    for (const [group, slug, , newLabel] of LABEL_CHANGES) {
      await queryRunner.query(
        `UPDATE "tags" SET "label" = $1 WHERE "group" = $2 AND "slug" = $3 AND "is_custom" = false`,
        [newLabel, group, slug],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const [group, slug, oldLabel] of LABEL_CHANGES) {
      await queryRunner.query(
        `UPDATE "tags" SET "label" = $1 WHERE "group" = $2 AND "slug" = $3 AND "is_custom" = false`,
        [oldLabel, group, slug],
      );
    }
    for (const [group, oldSlug, newSlug] of SLUG_CHANGES) {
      await queryRunner.query(
        `UPDATE "tags" SET "slug" = $1 WHERE "group" = $2 AND "slug" = $3 AND "is_custom" = false`,
        [oldSlug, group, newSlug],
      );
    }

    // Remove every tag in the new groups (custom ones included) and the new population options,
    // and take their IDs off any resource that has them.
    const removed = `SELECT "tag_id" FROM "tags" WHERE "group"::text = ANY($1) OR ("group" = 'population' AND "slug" = ANY($2) AND "is_custom" = false)`;
    const populationSlugs = NEW_TAGS.filter(
      ([, group]) => group === 'population',
    ).map(([, , , slug]) => slug);
    await queryRunner.query(
      `UPDATE "resources" SET "tags" = ARRAY(SELECT unnest("tags") EXCEPT ${removed})`,
      [NEW_GROUPS, populationSlugs],
    );
    await queryRunner.query(
      `DELETE FROM "tags" WHERE "tag_id" IN (${removed})`,
      [NEW_GROUPS, populationSlugs],
    );
  }
}
