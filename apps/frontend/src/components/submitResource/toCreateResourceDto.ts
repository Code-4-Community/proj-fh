import {
  Category,
  CreateResourceDto,
  CustomTagDto,
  PublicField,
  Recommendation,
  ResponseTime,
  Tag,
  TagGroup,
  YesNoMaybe,
} from '../../types';
import { OTHER_SUFFIX, OTHER_VALUE } from './formSections';
import { FormValue, FormValues, YesNoUnsureAnswer } from './types';

/*
 * Turns the submission form's values (keyed by the field keys in formSections.ts) into the body of
 * POST /api/resources. The form is the source of truth; this file is the one place that knows how
 * its keys and answers map onto the backend's columns and tags.
 */

/** Multiple select and dropdown questions whose answers are stored as tags, and the tag group of each. */
export const TAG_FIELDS: Readonly<Record<string, TagGroup>> = {
  languages: TagGroup.LANGUAGE,
  food_assistance_types: TagGroup.FOOD_ASSISTANCE_TYPE,
  food_types: TagGroup.FOOD_TYPE,
  pricing: TagGroup.PRICING,
  dietary_restrictions: TagGroup.DIETARY_RESTRICTION,
  allergies: TagGroup.ALLERGY,
  populations_served: TagGroup.POPULATION,
  frequency_of_services: TagGroup.FREQUENCY,
  housing_services: TagGroup.HOUSING_SERVICE_TYPE,
  interaction_methods: TagGroup.CONTACT_METHOD,
  intake_process: TagGroup.INTAKE_PROCESS,
  required_documentation: TagGroup.REQUIRED_DOCUMENTATION,
  estimated_wait_time: TagGroup.ESTIMATED_WAIT_TIME,
  red_flags: TagGroup.RED_FLAG,
};

/** Yes / No / Unsure grids, stored as one tag per answered row, and the tag group of each. */
export const GRID_FIELDS: Readonly<Record<string, TagGroup>> = {
  food_observation: TagGroup.PROGRAM_OBSERVATION,
  accessibility: TagGroup.ACCESSIBILITY,
  inclusivity_observation: TagGroup.CULTURAL_COMPETENCY,
};

/** Form fields that are not sent yet. The photo upload has no backend storage (separate ticket). */
export const UNSENT_FIELDS: readonly string[] = ['photo'];

/** "Which of the above can we display on the website?" options, and the PublicField each one is. */
const PUBLIC_FIELDS: Readonly<Record<string, PublicField>> = {
  website: PublicField.WEBSITE,
  phone_number: PublicField.PHONE,
  email_address: PublicField.EMAIL,
  address: PublicField.ADDRESS,
  zip_code: PublicField.ZIP_CODE,
};

/** The slug suffix of each grid answer's tag. No is stored as no tag. */
const GRID_ANSWER_SUFFIXES: Record<YesNoUnsureAnswer, string | null> = {
  yes: '',
  unsure: '-unsure',
  inapplicable: '-inapplicable',
  no: null,
};

/**
 * The tag slug of a form option value or grid row key: underscores become dashes.
 * E.g. 'lgbtq_plus_individuals' -> 'lgbtq-plus-individuals'
 */
export const toSlug = (value: string): string => value.replace(/_/g, '-');

/** Thrown when an answer has no matching tag, which means the form and the seeded tags have drifted apart. */
export class UnmappedAnswerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnmappedAnswerError';
  }
}

/** Whether a value is a YesNoUnsure grid's answers. */
const isGridAnswers = (
  value: FormValue | undefined,
): value is Partial<Record<string, YesNoUnsureAnswer>> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  !(value instanceof File);

/**
 * Builds the create-resource request body from the form's values.
 * Expects values that already passed SubmitResource's validation.
 *
 * @param values - The form's values, keyed by field key.
 * @param category - The form's category, Food or Housing.
 * @param tags - The seeded tags that apply to the category (its own and the common ones).
 * @returns The request body for POST /api/resources.
 * @throws UnmappedAnswerError if an answer has no matching tag or display option, or Other was picked without text.
 */
export const toCreateResourceDto = (
  values: FormValues,
  category: Category,
  tags: Tag[],
): CreateResourceDto => {
  const text = (key: string): string => {
    const value = values[key];
    return typeof value === 'string' ? value.trim() : '';
  };
  const optionalText = (key: string): string | undefined =>
    text(key) || undefined;
  // A dropdown holds one value and a multiple select a list; both are read as a list.
  const answers = (key: string): string[] => {
    const value = values[key];
    if (Array.isArray(value)) return value;
    return typeof value === 'string' && value !== '' ? [value] : [];
  };

  const tagIds = new Map(
    tags.map((tag) => [`${tag.group}:${tag.slug}`, tag.tag_id]),
  );
  const tagIdFor = (group: TagGroup, slug: string, key: string): number => {
    const id = tagIds.get(`${group}:${slug}`);
    if (id === undefined) {
      throw new UnmappedAnswerError(
        `No ${group} tag matches the answer "${slug}" to ${key}.`,
      );
    }
    return id;
  };

  const ids: number[] = [];
  const customTags: CustomTagDto[] = [];

  for (const [key, group] of Object.entries(TAG_FIELDS)) {
    for (const answer of answers(key)) {
      if (answer !== OTHER_VALUE) {
        ids.push(tagIdFor(group, toSlug(answer), key));
        continue;
      }
      const otherText = text(`${key}${OTHER_SUFFIX}`);
      if (!otherText) {
        throw new UnmappedAnswerError(
          `Other was picked for ${key} but ${key}${OTHER_SUFFIX} is empty.`,
        );
      }
      customTags.push({ group, other_text: otherText });
    }
  }

  for (const [key, group] of Object.entries(GRID_FIELDS)) {
    const grid = values[key];
    if (!isGridAnswers(grid)) continue;
    for (const [row, answer] of Object.entries(grid)) {
      const suffix = answer ? GRID_ANSWER_SUFFIXES[answer] : null;
      if (suffix === null) continue;
      ids.push(tagIdFor(group, `${toSlug(row)}${suffix}`, key));
    }
  }

  const publicFields = answers('display_on_website').map((answer) => {
    const field = PUBLIC_FIELDS[answer];
    if (!field) {
      throw new UnmappedAnswerError(
        `No public field matches the display option "${answer}".`,
      );
    }
    return field;
  });

  return {
    organization_name: text('organization_name'),
    program_name: text('program_name'),
    category,
    address: optionalText('address'),
    zip_code: optionalText('zip_code'),
    phone: text('phone_number'),
    email: text('email_address'),
    website: text('website'),
    public_fields: publicFields,
    outreach_date: text('date_of_outreach'),
    last_verified_date: text('date_information_verified'),
    staff_contact_name: text('staff_contact_name'),
    staff_contact_role: text('staff_contact_role'),
    responsiveness: Number(text('responsiveness_rating')),
    response_time: text('response_time') as ResponseTime,
    interaction_notes: text('interaction_notes'),
    accessibility_notes: text('accessibility_notes'),
    program_notes: optionalText('program_notes'),
    red_flag_concerns: text('concerns'),
    can_refer_directly: text('can_refer_directly') as YesNoMaybe,
    has_referral_contact: text('has_direct_referral_contact') as YesNoMaybe,
    referral_contact: optionalText('direct_referral_contact'),
    provides_followup: text('provides_follow_up') as YesNoMaybe,
    referral_realistic: text('referral_manageable') as YesNoMaybe,
    referral_notes: text('referral_notes'),
    recommendation: text('referral_comfort') as Recommendation,
    strengths: text('main_strengths'),
    followup_needed: text('additional_follow_up'),
    overall_rating: Number(text('overall_rating')),
    tags: [...new Set(ids)],
    ...(customTags.length > 0 && { custom_tags: customTags }),
  };
};
