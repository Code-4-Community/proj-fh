import { Category } from '../../types';
import { FieldDefinition, FieldOption, FieldRow, FormSection } from './types';

/*
 * Hardcoded questions of the Food and Housing vetting forms.
 * Source of truth: sam-references/Form (common sections, plus one Section 2 per category).
 * Only SubmitResource (the outermost container) imports these; it passes them down as props.
 */

/** Helper text shown under every multiple select field. */
const SELECT_ALL = 'Select all that apply.';

/** Placeholder for every dropdown. */
const SELECT_ANSWER = 'Select an answer';

/** Turns an option label into a stable value, e.g. 'SNAP/WIC enrollment assistance' -> 'snap_wic_enrollment_assistance'. */
const toValue = (label: string): string =>
  label
    .toLowerCase()
    .replace(/\+/g, ' plus')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

/** Builds options from their labels, deriving each value from its label. */
const options = (labels: string[]): FieldOption[] =>
  labels.map((label) => ({ label, value: toValue(label) }));

/** Builds yesNoUnsure rows from their labels, deriving each key from its label. */
const gridRows = (labels: string[]) =>
  labels.map((label) => ({ key: toValue(label), label }));

/** Wraps each field in its own full-width row. */
const single = (...fields: FieldDefinition[]): FieldRow[] =>
  fields.map((field): FieldRow => [field]);

/** Value of the "Other" option in every question that has one. */
export const OTHER_VALUE = 'other';

/** Suffix of the key of the text field that describes a question's "Other" answer, e.g. 'languages_other'. */
export const OTHER_SUFFIX = '_other';

/**
 * Text field for describing the "Other" answer of the given question.
 * It is required when "Other" is picked (see SubmitResource's validate).
 */
const otherText = (
  forKey: string,
  label = 'If you selected Other, please specify',
): FieldDefinition => ({
  key: `${forKey}${OTHER_SUFFIX}`,
  label,
  inputType: 'shortText',
  otherFor: forKey,
});

/** Yes / No / Maybe options used across the Referral Process section. */
const YES_NO_MAYBE = options(['Yes', 'No', 'Maybe']);

/** Section 1, shared by Food and Housing. */
// TODO: Replace with variable in the future
const BASIC_INFORMATION: FormSection = {
  id: 'basic-information',
  title: 'Basic Information',
  rows: [
    [
      {
        key: 'date_of_outreach',
        label: 'Date of Outreach',
        inputType: 'date',
        required: true,
      },
      {
        key: 'date_information_verified',
        label: 'Date Information Verified',
        inputType: 'date',
        required: true,
      },
    ],
    [
      {
        key: 'organization_name',
        label: 'Organization Name',
        inputType: 'shortText',
        required: true,
      },
      {
        key: 'program_name',
        label: 'Program Name',
        inputType: 'shortText',
        required: true,
      },
    ],
    ...single({
      key: 'website',
      label: 'Website',
      inputType: 'shortText',
      placeholder: 'https://example.org',
      required: true,
    }),
    [
      {
        key: 'phone_number',
        label: 'Phone Number',
        inputType: 'shortText',
        required: true,
      },
      {
        key: 'email_address',
        label: 'Email Address',
        inputType: 'shortText',
        required: true,
      },
    ],
    [
      {
        key: 'address',
        label: 'Address',
        inputType: 'shortText',
      },
      {
        key: 'zip_code',
        label: 'Zip Code',
        inputType: 'shortText',
        format: 'zipCode',
      },
    ],
    ...single({
      key: 'display_on_website',
      label: 'Which of the above can we display on the website?',
      inputType: 'multipleSelect',
      helperText: SELECT_ALL,
      options: options([
        'Website',
        'Phone number',
        'Email address',
        'Address',
        'Zip code',
      ]),
      required: true,
    }),
    [
      {
        key: 'staff_contact_name',
        label: 'Staff Contact Name',
        inputType: 'shortText',
        required: true,
      },
      {
        key: 'staff_contact_role',
        label: 'Staff Contact Role',
        inputType: 'shortText',
        required: true,
      },
    ],
    ...single(
      {
        key: 'photo',
        label: 'Upload a Picture',
        helperText: '3/4ths aspect ratio preferred.',
        inputType: 'imageUpload',
        acceptedTypes: ['image/png', 'image/jpeg'],
        maxSizeBytes: 5 * 1024 * 1024,
      },
      {
        key: 'languages',
        label: 'What languages does the organization support?',
        inputType: 'multipleSelect',
        helperText: SELECT_ALL,
        options: options([
          'English',
          'Spanish',
          'Portuguese',
          'Haitian Creole',
          'Cape Verdean Creole',
          'Chinese (Mandarin)',
          'Chinese (Cantonese)',
          'Vietnamese',
          'Arabic',
          'Russian',
          'French',
          'American Sign Language (ASL)',
          'Other',
        ]),
      },
      {
        key: 'languages_other',
        label: 'Other Languages Supported',
        helperText: 'If you selected Other, list the languages here.',
        inputType: 'shortText',
        otherFor: 'languages',
      },
    ),
  ],
};

/** Section 2 for Food resources. */
// TODO: Replace with variable in the future
const FOOD_PROGRAM_INFORMATION: FormSection = {
  id: 'program-information',
  title: 'Food Program Information',
  rows: single(
    {
      key: 'food_assistance_types',
      label: 'Type of Food Assistance',
      inputType: 'multipleSelect',
      helperText: SELECT_ALL,
      options: options([
        'Food pantry',
        'Community meals',
        'Grocery vouchers',
        'SNAP/WIC enrollment assistance',
        'Emergency food assistance',
        'Mobile food distribution',
        'Medically tailored meals',
        'Cultural/Religious dietary options',
        'Accepts EBT',
        'Food assistance',
        'Farm training',
        "Farmers' market",
        'Discounted food',
        'Child nutrition programs',
      ]),
      required: true,
    },
    {
      key: 'food_types',
      label: 'Food Types',
      inputType: 'multipleSelect',
      helperText: SELECT_ALL,
      options: options([
        'Produce',
        'Packaged food',
        'Bread',
        'Prepared meals',
        'Household supplies',
        'Frozen food',
        'Meat',
        'Milk',
        'Eggs',
      ]),
    },
    {
      key: 'pricing',
      label: 'Pricing',
      inputType: 'multipleSelect',
      helperText: SELECT_ALL,
      options: options(['Free', 'Reduced']),
    },
    {
      key: 'dietary_restrictions',
      label: 'What dietary restrictions does the program support?',
      inputType: 'multipleSelect',
      helperText: SELECT_ALL,
      options: options([
        'Vegetarian',
        'Vegan',
        'Halal',
        'Kosher',
        'Diabetes',
        'Low-Sodium',
        'Renal',
        'Low-Cholesterol',
      ]),
    },
    {
      key: 'allergies',
      label: 'What allergies or intolerances does the program accommodate for?',
      inputType: 'multipleSelect',
      helperText: SELECT_ALL,
      options: options([
        'Peanuts',
        'Tree nuts',
        'Lactose (Milk)',
        'Gluten (Wheat)',
        'Soy',
        'Shellfish',
        'Fish',
        'Sesame',
        'Eggs',
      ]),
    },
    {
      key: 'populations_served',
      label: 'Population(s) Served',
      inputType: 'multipleSelect',
      helperText: SELECT_ALL,
      options: options([
        'General population',
        'Women',
        'Men',
        'Gender non-conforming',
        'Families',
        'Youth',
        'Older adults',
        'LGBTQ+ individuals',
        'Immigrants/refugees',
        'People with disabilities',
        'Unhoused individuals',
        'Individuals with chronic illness',
      ]).concat({ label: 'Other (please specify)', value: OTHER_VALUE }),
      required: true,
    },
    otherText('populations_served'),
    {
      key: 'frequency_of_services',
      label: 'Frequency of Services',
      inputType: 'dropDownSelect',
      placeholder: 'Choose how often',
      options: options([
        'Daily',
        'Weekly',
        'Biweekly',
        'Monthly',
        'Emergency only',
        'Other',
      ]),
      required: true,
    },
    otherText('frequency_of_services'),
    {
      key: 'food_observation',
      label: 'Observations From Visit',
      inputType: 'yesNoUnsure',
      rows: gridRows([
        'Food appeared organized',
        'Nutritional options available',
        'Cultural food options available',
        'Staff appeared respectful',
        'Environment felt welcoming',
      ]),
      required: true,
    },
    {
      key: 'program_notes',
      label:
        'Notes (If anything is unsure, or any additional information is missing, please elaborate)',
      inputType: 'longText',
      placeholder: 'Input Notes here...',
    },
  ),
};

/** Section 2 for Housing resources. */
// TODO: Replace with variable in the future
const HOUSING_PROGRAM_INFORMATION: FormSection = {
  id: 'program-information',
  title: 'Housing Program Information',
  rows: single(
    {
      key: 'housing_services',
      label: 'What services does the organization provide?',
      inputType: 'multipleSelect',
      helperText: SELECT_ALL,
      options: options([
        'Emergency shelter',
        'Transitional housing',
        'Permanent housing',
        'Rental assistance',
        'Housing navigation/case management',
        'Rapid rehousing',
        'Domestic violence shelter',
        'Youth housing',
        'Recovery housing',
        'LGBTQ+ affirming housing',
        'Section 8',
        'Basic needs',
        'Other',
      ]),
      required: true,
    },
    otherText('housing_services'),
    {
      key: 'populations_served',
      label: 'Population(s) Served',
      inputType: 'multipleSelect',
      helperText: SELECT_ALL,
      options: options([
        'General population',
        'Families',
        'Youth',
        'Older adults',
        'LGBTQ+ individuals',
        'Immigrants/refugees',
        'People with disabilities',
        'Unhoused individuals',
        'Individuals with HIV/AIDS',
        'Other',
        'Women only',
        'Women and children only',
        'Unaccompanied youth',
        'Survivors of domestic violence',
        'Veterans',
      ]),
      required: true,
    },
    otherText('populations_served'),
    {
      key: 'program_notes',
      label: 'Notes (If anything is unsure, please elaborate)',
      inputType: 'longText',
      placeholder: 'Input Notes here...',
    },
  ),
};

/** Sections 3 to 7, shared by Food and Housing. */
// TODO: Replace with variable in the future
const SHARED_ASSESSMENT_SECTIONS: FormSection[] = [
  {
    id: 'responsiveness',
    title: 'Initial Contact & Responsiveness',
    rows: single(
      {
        key: 'interaction_methods',
        label: 'How did you interact with the organization?',
        inputType: 'multipleSelect',
        helperText: SELECT_ALL,
        options: options([
          'Phone call',
          'Email',
          'In-person visit',
          'Website review',
          'Virtual meeting',
          'Other',
        ]),
        required: true,
      },
      otherText('interaction_methods'),
      {
        key: 'responsiveness_rating',
        label: 'Was the organization responsive?',
        inputType: 'ratingScale',
        scale: {
          min: 1,
          max: 5,
          minLabel: 'Unable to contact',
          maxLabel: 'Very responsive',
        },
        required: true,
      },
      {
        key: 'response_time',
        label: 'Approximate Response Time',
        inputType: 'dropDownSelect',
        placeholder: SELECT_ANSWER,
        options: options(['Same day', '1-3 days', '1 week+', 'No response']),
        required: true,
      },
      {
        key: 'interaction_notes',
        label: 'Notes on Interaction With Staff',
        inputType: 'longText',
        required: true,
        placeholder: 'Input Notes here...',
      },
    ),
  },
  {
    id: 'intake',
    title: 'Accessibility & Intake',
    rows: single(
      {
        key: 'intake_process',
        label: 'Intake Process',
        inputType: 'multipleSelect',
        helperText: SELECT_ALL,
        options: options([
          'Walk-ins accepted',
          'Appointment required',
          'Referral required',
          'Online application available',
          'Phone intake available',
          'In-person intake only',
          'Other',
        ]),
        required: true,
      },
      otherText('intake_process'),
      {
        key: 'required_documentation',
        label: 'Required Documentation',
        inputType: 'multipleSelect',
        helperText: SELECT_ALL,
        options: options([
          'Government-issued ID',
          'Proof of address',
          'Proof of income',
          'Insurance information',
          'Social Security number',
          'Referral form',
          'Immigration documentation',
          'No documentation required',
          'Other',
        ]),
        required: true,
      },
      otherText('required_documentation'),
      {
        key: 'accessibility',
        label: 'Accessibility Questions',
        inputType: 'yesNoUnsure',
        rows: gridRows([
          'Near public transportation',
          'ADA accessible',
          'Multilingual services available',
          'Website easy to navigate',
          'Hours clearly listed',
          'Intake process clearly explained',
        ]),
        required: true,
      },
      {
        key: 'estimated_wait_time',
        label: 'Estimated Wait Time',
        inputType: 'dropDownSelect',
        placeholder: SELECT_ANSWER,
        options: options([
          'Same day',
          '1-7 days',
          '1-4 weeks',
          '1-3 months',
          'More than 3 months',
          'Unknown',
          'Other',
        ]),
        required: true,
      },
      otherText('estimated_wait_time'),
      {
        key: 'accessibility_notes',
        label:
          'Accessibility Notes (If unsure for any of the above, please explain why)',
        inputType: 'longText',
        required: true,
        placeholder: 'Input Notes here...',
      },
    ),
  },
  {
    id: 'inclusivity',
    title: 'Cultural Humility & Inclusivity',
    rows: single(
      {
        key: 'inclusivity_observation',
        label: 'Do the following apply?',
        inputType: 'yesNoUnsure',
        answers: [
          { value: 'yes', label: 'Yes' },
          { value: 'no', label: 'No' },
          { value: 'unsure', label: 'Unsure' },
          { value: 'inapplicable', label: 'Inapplicable' },
        ],
        rows: gridRows([
          'LGBTQ+ affirming environment',
          'Trauma-informed practices evident',
          'Staff culturally responsive',
          'Multilingual materials available',
          'Inclusive/nonjudgmental environments',
          'Gender-inclusive forms/policies',
        ]),
        required: true,
      },
      {
        key: 'red_flags',
        label: 'What are red flags of this organization?',
        inputType: 'multipleSelect',
        helperText: SELECT_ALL,
        // "Difficult intake process" is listed twice in the source; shown once here.
        options: options([
          'Long waitlist',
          'Difficult intake process',
          'Limited resources',
          'Inconsistent hours',
          'Poor communication',
          'Restrictive eligibility requirements',
          'Unsafe or unclean environment',
          'Lack of language access',
          'Outdated information online',
          'Transportation barriers',
          'Staff appeared dismissive/unhelpful',
          'Other',
        ]),
        required: true,
      },
      otherText('red_flags'),
      {
        key: 'concerns',
        label: 'Describe Concerns',
        inputType: 'longText',
        required: true,
      },
    ),
  },
  {
    id: 'referrals',
    title: 'Referral Process',
    rows: [
      [
        {
          key: 'can_refer_directly',
          label: 'Can Fenway Health refer directly to this organization?',
          inputType: 'dropDownSelect',
          placeholder: SELECT_ANSWER,
          options: YES_NO_MAYBE,
          required: true,
        },
        {
          key: 'has_direct_referral_contact',
          label: 'Is there a direct referral contact?',
          inputType: 'dropDownSelect',
          placeholder: SELECT_ANSWER,
          options: YES_NO_MAYBE,
          required: true,
        },
      ],
      ...single({
        key: 'direct_referral_contact',
        label: 'Who is the direct referral contact?',
        inputType: 'shortText',
      }),
      [
        {
          key: 'provides_follow_up',
          label: 'Does the organization provide follow-up or referral updates?',
          inputType: 'dropDownSelect',
          placeholder: SELECT_ANSWER,
          options: YES_NO_MAYBE,
          required: true,
        },
        {
          key: 'referral_manageable',
          label:
            'Did the referral process seem realistic and manageable for patients?',
          inputType: 'dropDownSelect',
          placeholder: SELECT_ANSWER,
          options: YES_NO_MAYBE,
          required: true,
        },
      ],
      ...single({
        key: 'referral_notes',
        label:
          'Referral Process Notes (If maybe for any of the above, please explain why)',
        inputType: 'longText',
        required: true,
        placeholder: 'Input Notes here...',
      }),
    ],
  },
  {
    id: 'assessment',
    title: 'Final Assessment',
    rows: single(
      {
        key: 'referral_comfort',
        label:
          'Would you feel comfortable referring Fenway Health patients here?',
        inputType: 'singleSelect',
        options: [
          { label: 'Yes – strongly recommend', value: 'strongly_recommend' },
          {
            label: 'Yes – recommend with minor concerns',
            value: 'recommend_with_concerns',
          },
          {
            label: 'Yes – recommend with caution',
            value: 'recommend_with_caution',
          },
          { label: 'No – not recommended currently', value: 'not_recommended' },
          { label: 'Needs additional review', value: 'needs_review' },
        ],
        required: true,
      },
      {
        key: 'main_strengths',
        label: 'Main Strengths of the Organization',
        inputType: 'longText',
        required: true,
      },
      {
        key: 'additional_follow_up',
        label: 'Additional Follow-Up Needed',
        inputType: 'longText',
        required: true,
      },
      {
        key: 'overall_rating',
        label:
          'Based on your responses to this assessment, what is your overall rating of the organization?',
        inputType: 'ratingScale',
        scale: { min: 1, max: 5, minLabel: 'Very poor', maxLabel: 'Excellent' },
        required: true,
      },
    ),
  },
];

/**
 * The full list of sections for a category's submission form:
 * Basic Information, that category's Program Information, then the shared assessment sections.
 *
 * @param category - Food or Housing.
 * @returns The sections to render, in page order.
 */
export const sectionsFor = (
  category: Category.FOOD_ACCESS | Category.HOUSING,
): FormSection[] => [
  BASIC_INFORMATION,
  category === Category.FOOD_ACCESS
    ? FOOD_PROGRAM_INFORMATION
    : HOUSING_PROGRAM_INFORMATION,
  ...SHARED_ASSESSMENT_SECTIONS,
];
