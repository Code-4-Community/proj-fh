import { Category, Tag, TagCategory, TagGroup } from '../../types';
import { OTHER_SUFFIX, OTHER_VALUE, sectionsFor } from './formSections';
import {
  GRID_FIELDS,
  TAG_FIELDS,
  UNSENT_FIELDS,
  UnmappedAnswerError,
  toCreateResourceDto,
  toSlug,
} from './toCreateResourceDto';
import { FieldDefinition, FormValues, YesNoUnsureAnswer } from './types';
// The backend's seeded tags, so this test fails when the form and the tags drift apart.
// Importing across apps is deliberate here: the whole point of the test is to compare the two sides.
// eslint-disable-next-line @nx/enforce-module-boundaries
import { tags as seededTags } from '../../../../backend/src/migrations/1793700000000-SeedResourceTags';
// eslint-disable-next-line @nx/enforce-module-boundaries
import {
  NEW_TAGS,
  SLUG_CHANGES,
} from '../../../../backend/src/migrations/1794300000001-AlignTagsWithForm';

type FormCategory = Category.FOOD_ACCESS | Category.HOUSING;

/** The seeded tags as they are after every migration has run, with made-up IDs. */
const ALL_TAGS: Tag[] = [...seededTags, ...NEW_TAGS].map(
  ([category, group, label, slug, allowsFreeText], index) => {
    const renamed = SLUG_CHANGES.find(
      ([changeGroup, oldSlug]) => changeGroup === group && oldSlug === slug,
    );
    return {
      tag_id: index + 1,
      category: category as TagCategory,
      group: group as TagGroup,
      label,
      slug: renamed ? renamed[2] : slug,
      allows_free_text: allowsFreeText ?? false,
      is_custom: false,
    };
  },
);

/** The tags a resource of the given category may have, as the submit page fetches them. */
const tagsFor = (category: FormCategory): Tag[] =>
  ALL_TAGS.filter(
    (tag) =>
      tag.category === TagCategory.COMMON ||
      (tag.category as string) === category,
  );

const fieldsOf = (category: FormCategory): FieldDefinition[] =>
  sectionsFor(category).flatMap((section) => section.rows.flat());

const tagId = (category: FormCategory, group: TagGroup, slug: string) =>
  tagsFor(category).find((tag) => tag.group === group && tag.slug === slug)
    ?.tag_id;

const DEFAULT_GRID_ANSWERS: YesNoUnsureAnswer[] = ['yes', 'no', 'unsure'];

describe.each<[string, FormCategory]>([
  ['Food', Category.FOOD_ACCESS],
  ['Housing', Category.HOUSING],
])('toCreateResourceDto on the %s form', (_, category) => {
  const fields = fieldsOf(category);
  const tags = tagsFor(category);

  const tagFields = fields.filter((field) => field.key in TAG_FIELDS);
  const gridFields = fields.filter((field) => field.key in GRID_FIELDS);

  it.each(
    tagFields.flatMap((field) =>
      (field.options ?? [])
        .filter((option) => option.value !== OTHER_VALUE)
        .map((option) => [field.key, option.value, field] as const),
    ),
  )('maps %s option %s to its tag', (key, value, field) => {
    const answer = field.inputType === 'multipleSelect' ? [value] : value;
    const dto = toCreateResourceDto({ [key]: answer }, category, tags);

    const id = tagId(category, TAG_FIELDS[key], toSlug(value));
    expect(id).toBeDefined();
    expect(dto.tags).toEqual([id]);
  });

  it.each(
    tagFields
      .filter((field) =>
        (field.options ?? []).some((option) => option.value === OTHER_VALUE),
      )
      .map((field) => [field.key, field] as const),
  )('sends Other on %s as a custom tag with its text', (key, field) => {
    const textKey = `${key}${OTHER_SUFFIX}`;
    expect(fields.some((other) => other.key === textKey)).toBe(true);

    // The backend only accepts custom text in a group that has a seeded Other tag for this category.
    expect(
      tags.some((tag) => tag.group === TAG_FIELDS[key] && tag.allows_free_text),
    ).toBe(true);

    const answer =
      field.inputType === 'multipleSelect' ? [OTHER_VALUE] : OTHER_VALUE;
    const dto = toCreateResourceDto(
      { [key]: answer, [textKey]: '  Something else  ' },
      category,
      tags,
    );

    expect(dto.tags).toEqual([]);
    expect(dto.custom_tags).toEqual([
      { group: TAG_FIELDS[key], other_text: 'Something else' },
    ]);
  });

  it.each(
    gridFields.flatMap((field) =>
      (field.rows ?? []).flatMap((row) =>
        (field.answers?.map((column) => column.value) ?? DEFAULT_GRID_ANSWERS)
          .filter((answer) => answer !== 'no')
          .map((answer) => [field.key, row.key, answer] as const),
      ),
    ),
  )('maps %s row %s answered %s to its tag', (key, row, answer) => {
    const dto = toCreateResourceDto(
      { [key]: { [row]: answer } },
      category,
      tags,
    );

    const suffix = answer === 'yes' ? '' : `-${answer}`;
    const id = tagId(category, GRID_FIELDS[key], `${toSlug(row)}${suffix}`);
    expect(id).toBeDefined();
    expect(dto.tags).toEqual([id]);
  });

  it('stores No in a grid as no tag', () => {
    const [field] = gridFields;
    const row = field.rows?.[0].key ?? '';

    expect(
      toCreateResourceDto({ [field.key]: { [row]: 'no' } }, category, tags)
        .tags,
    ).toEqual([]);
  });

  it('sends every other field of the form', () => {
    let rating = 1;
    const values: FormValues = {};
    for (const field of fields) {
      if (field.inputType === 'ratingScale') {
        rating += 1;
        values[field.key] = String(rating);
      } else if (field.inputType === 'multipleSelect') {
        values[field.key] = (field.options ?? []).map((option) => option.value);
      } else if (field.inputType !== 'yesNoUnsure') {
        values[field.key] = `value of ${field.key}`;
      }
    }
    // Answer Other everywhere it's offered, so every Other text field is sent.
    for (const field of tagFields) {
      if (field.inputType === 'dropDownSelect') {
        values[field.key] = OTHER_VALUE;
      }
    }

    const dto = toCreateResourceDto(values, category, tags);
    const sent = Object.values(dto);

    const unsent = fields.filter((field) => {
      if (
        field.key in TAG_FIELDS ||
        field.key in GRID_FIELDS ||
        UNSENT_FIELDS.includes(field.key)
      ) {
        return false;
      }
      if (field.otherFor) {
        return !dto.custom_tags?.some(
          (custom) => custom.other_text === values[field.key],
        );
      }
      if (field.key === 'display_on_website') {
        return dto.public_fields?.length !== field.options?.length;
      }
      const value = values[field.key];
      return !sent.includes(
        field.inputType === 'ratingScale' ? Number(value) : value,
      );
    });

    expect(unsent.map((field) => field.key)).toEqual([]);
  });
});

describe('toCreateResourceDto', () => {
  const tags = tagsFor(Category.FOOD_ACCESS);
  const id = (group: TagGroup, slug: string) =>
    tagId(Category.FOOD_ACCESS, group, slug);

  const values: FormValues = {
    date_of_outreach: '2026-10-01',
    date_information_verified: '2026-10-05',
    organization_name: ' Greater Boston Food Bank ',
    program_name: 'Community Food Pantry',
    website: 'https://www.gbfb.org',
    phone_number: '(617) 427-5200',
    email_address: 'info@gbfb.org',
    address: '',
    zip_code: '',
    display_on_website: ['website', 'phone_number', 'zip_code'],
    staff_contact_name: 'Sam Lee',
    staff_contact_role: 'Program Manager',
    photo: null,
    languages: ['english', OTHER_VALUE],
    languages_other: 'Somali',
    food_assistance_types: ['food_pantry'],
    food_types: [],
    pricing: ['free'],
    dietary_restrictions: ['halal'],
    allergies: ['peanuts'],
    populations_served: ['lgbtq_plus_individuals'],
    frequency_of_services: 'weekly',
    food_observation: {
      food_appeared_organized: 'yes',
      nutritional_options_available: 'unsure',
      cultural_food_options_available: 'no',
    },
    program_notes: '',
    interaction_methods: ['phone_call'],
    responsiveness_rating: '4',
    response_time: '1_3_days',
    interaction_notes: 'Prompt response.',
    intake_process: ['walk_ins_accepted'],
    required_documentation: ['no_documentation_required'],
    accessibility: { ada_accessible: 'yes' },
    estimated_wait_time: 'same_day',
    accessibility_notes: 'Ramp at the side entrance.',
    inclusivity_observation: {
      lgbtq_plus_affirming_environment: 'inapplicable',
    },
    red_flags: ['long_waitlist'],
    concerns: 'Long lines on Saturdays.',
    can_refer_directly: 'maybe',
    has_direct_referral_contact: 'yes',
    direct_referral_contact: 'Sam Lee',
    provides_follow_up: 'no',
    referral_manageable: 'yes',
    referral_notes: 'Email works best.',
    referral_comfort: 'recommend_with_concerns',
    main_strengths: 'Fresh produce.',
    additional_follow_up: 'Confirm holiday hours.',
    overall_rating: '5',
  };

  it('maps a filled-in form to the create-resource body', () => {
    expect(toCreateResourceDto(values, Category.FOOD_ACCESS, tags)).toEqual({
      organization_name: 'Greater Boston Food Bank',
      program_name: 'Community Food Pantry',
      category: Category.FOOD_ACCESS,
      address: undefined,
      zip_code: undefined,
      phone: '(617) 427-5200',
      email: 'info@gbfb.org',
      website: 'https://www.gbfb.org',
      public_fields: ['website', 'phone', 'zip_code'],
      outreach_date: '2026-10-01',
      last_verified_date: '2026-10-05',
      staff_contact_name: 'Sam Lee',
      staff_contact_role: 'Program Manager',
      responsiveness: 4,
      response_time: '1_3_days',
      interaction_notes: 'Prompt response.',
      accessibility_notes: 'Ramp at the side entrance.',
      program_notes: undefined,
      red_flag_concerns: 'Long lines on Saturdays.',
      can_refer_directly: 'maybe',
      has_referral_contact: 'yes',
      referral_contact: 'Sam Lee',
      provides_followup: 'no',
      referral_realistic: 'yes',
      referral_notes: 'Email works best.',
      recommendation: 'recommend_with_concerns',
      strengths: 'Fresh produce.',
      followup_needed: 'Confirm holiday hours.',
      overall_rating: 5,
      tags: [
        id(TagGroup.LANGUAGE, 'english'),
        id(TagGroup.FOOD_ASSISTANCE_TYPE, 'food-pantry'),
        id(TagGroup.PRICING, 'free'),
        id(TagGroup.DIETARY_RESTRICTION, 'halal'),
        id(TagGroup.ALLERGY, 'peanuts'),
        id(TagGroup.POPULATION, 'lgbtq-plus-individuals'),
        id(TagGroup.FREQUENCY, 'weekly'),
        id(TagGroup.CONTACT_METHOD, 'phone-call'),
        id(TagGroup.INTAKE_PROCESS, 'walk-ins-accepted'),
        id(TagGroup.REQUIRED_DOCUMENTATION, 'no-documentation-required'),
        id(TagGroup.ESTIMATED_WAIT_TIME, 'same-day'),
        id(TagGroup.RED_FLAG, 'long-waitlist'),
        id(TagGroup.PROGRAM_OBSERVATION, 'food-appeared-organized'),
        id(
          TagGroup.PROGRAM_OBSERVATION,
          'nutritional-options-available-unsure',
        ),
        id(TagGroup.ACCESSIBILITY, 'ada-accessible'),
        id(
          TagGroup.CULTURAL_COMPETENCY,
          'lgbtq-plus-affirming-environment-inapplicable',
        ),
      ],
      custom_tags: [{ group: TagGroup.LANGUAGE, other_text: 'Somali' }],
    });
  });

  it('leaves custom_tags out when no Other was picked', () => {
    const dto = toCreateResourceDto(
      { ...values, languages: ['english'] },
      Category.FOOD_ACCESS,
      tags,
    );

    expect(dto).not.toHaveProperty('custom_tags');
  });

  it('throws when an answer has no tag', () => {
    expect(() =>
      toCreateResourceDto(
        { ...values, pricing: ['very_cheap'] },
        Category.FOOD_ACCESS,
        tags,
      ),
    ).toThrow(UnmappedAnswerError);
  });

  it('throws when Other is picked without its text', () => {
    expect(() =>
      toCreateResourceDto(
        { ...values, languages_other: '   ' },
        Category.FOOD_ACCESS,
        tags,
      ),
    ).toThrow(
      new UnmappedAnswerError(
        'Other was picked for languages but languages_other is empty.',
      ),
    );
  });
});
