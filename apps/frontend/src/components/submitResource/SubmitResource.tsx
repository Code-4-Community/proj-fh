import { useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Category, TagCategory } from '../../types';
import { type FormEvent, useMemo, useState } from 'react';
import apiClient from '../../api/apiClient';
import { toCreateResourceDto } from './toCreateResourceDto';
import {
  FieldChangeHandler,
  FieldDefinition,
  FormErrors,
  FormSection,
  FormValue,
  FormValues,
  TextFormat,
  YesNoUnsureAnswer,
} from './types';
import { Button, Flex, Heading, Text } from '@chakra-ui/react';
import BackButton from './parts/BackButton';
import TableOfContents from './parts/TableOfContents';
import SubmitResourceForm from './SubmitResourceForm';
import { OTHER_VALUE, sectionsFor } from './formSections';
import './submitResource.css';

// TODO: Replace with variable in the future
const MY_RESOURCES_PATH = '/my-resources';

/** Pattern and error message for each TextFormat. Zip code format matches backend rule. */
const TEXT_FORMATS: Record<TextFormat, { pattern: RegExp; message: string }> = {
  zipCode: {
    pattern: /^\d{5}(-\d{4})?$/,
    message: 'Must be a 5-digit or ZIP+4 code.',
  },
};

/** The starting value for each kind of field:
 *  empty text, no choices, no file, no grid answers. */
const emptyValueFor = (field: FieldDefinition): FormValue => {
  switch (field.inputType) {
    case 'multipleSelect':
      return [];
    case 'imageUpload':
      return null;
    case 'yesNoUnsure':
      return {};
    default:
      return '';
  }
};

/** Every field on the page, in order. */
const allFields = (sections: FormSection[]): FieldDefinition[] =>
  sections.flatMap((section) => section.rows.flat());

/** Whether a field has no answer yet. Whitespace-only text counts as empty. */
const isEmpty = (field: FieldDefinition, value: FormValue): boolean => {
  switch (field.inputType) {
    case 'multipleSelect':
      return !Array.isArray(value) || value.length === 0;
    case 'imageUpload':
      return value === null;
    case 'yesNoUnsure': {
      // Check each row has an answer.
      const answers = (value ?? {}) as Partial<
        Record<string, YesNoUnsureAnswer>
      >;
      return (field.rows ?? []).some((row) => !answers[row.key]);
    }
    default:
      return typeof value !== 'string' || value.trim() === '';
  }
};

/** Whether a field's answer is, or includes, the "Other" option. */
const picksOther = (value: FormValue): boolean =>
  Array.isArray(value) ? value.includes(OTHER_VALUE) : value === OTHER_VALUE;

/**
 * Checks every field and returns an error for each that fails:
 * required fields must be filled in (an "Other" text field is required when its question's answer is Other),
 * and text must match any indicated format.
 */
const validate = (sections: FormSection[], values: FormValues): FormErrors => {
  const errors: FormErrors = {};
  for (const field of allFields(sections)) {
    const value = values[field.key];
    const required =
      field.required ||
      (field.otherFor !== undefined && picksOther(values[field.otherFor]));

    if (required && isEmpty(field, value)) {
      errors[field.key] = 'This field is required';
      continue;
    }

    if (field.format && typeof value === 'string' && value.trim() !== '') {
      const { pattern, message } = TEXT_FORMATS[field.format];
      if (!pattern.test(value.trim())) {
        errors[field.key] = message;
      }
    }
  }

  return errors;
};

/** The tag category holding each form's own answer options (the rest are TagCategory.COMMON). */
const TAG_CATEGORIES: Record<SubmitResourceProps['category'], TagCategory> = {
  [Category.FOOD_ACCESS]: TagCategory.FOOD_ACCESS,
  [Category.HOUSING]: TagCategory.HOUSING,
};

/** The message shown when submitting fails: the backend's 400 message if it sent one, else a generic one. */
const submitErrorMessage = (error: unknown): string => {
  const message = isAxiosError(error)
    ? error.response?.data?.message
    : undefined;
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) return message.join(' ');
  return 'The resource could not be submitted. Please try again.';
};

interface SubmitResourceProps {
  /** The kind of resource being submitted.
   * Decides the page title and which Program Information section is shown. */
  category: Category.FOOD_ACCESS | Category.HOUSING;
}

/**
 * Resource submission page: back button, title, table of contents and the form.
 * Holds the form's values and errors, validates on submit and passes everything else down as props.
 * The sections come from the hardcoded vetting-form definitions in formSections.ts for now.
 *
 * @param props - The category of resource being submitted.
 * @returns The rendered submission page.
 */
const SubmitResource = ({ category }: SubmitResourceProps) => {
  const navigate = useNavigate();
  // TODO: Replace with variable in the future
  const sections = useMemo(() => sectionsFor(category), [category]);
  const [values, setValues] = useState<FormValues>(() =>
    Object.fromEntries(
      allFields(sections).map((field) => [field.key, emptyValueFor(field)]),
    ),
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const title = `${category === Category.FOOD_ACCESS ? 'Food' : 'Housing'} Resource Submission Form`;

  // Updates one field's value and clears error so it disappears as soon as user fixes it.
  const handleChange: FieldChangeHandler = (key, value) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  // Validates, then sends the submission to the backend and returns to My Resources.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const newErrors = validate(sections, values);
    setErrors(newErrors);
    setSubmitError(null);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);
    try {
      const tagLists = await Promise.all([
        apiClient.getTagsByCategory(TagCategory.COMMON),
        apiClient.getTagsByCategory(TAG_CATEGORIES[category]),
      ]);
      await apiClient.createResource(
        toCreateResourceDto(values, category, tagLists.flat()),
      );
      navigate(MY_RESOURCES_PATH);
    } catch (error) {
      setSubmitError(submitErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex className="submit-resource">
      <Flex direction="column" className="submit-resource-sidebar">
        <BackButton label="Back" to={MY_RESOURCES_PATH} />
        <TableOfContents sections={sections} />
      </Flex>

      <Flex direction="column" className="submit-resource-main">
        <Heading as="h1" className="submit-resource-title">
          {title}
        </Heading>

        <Flex asChild direction="column" className="submit-resource-form">
          <form onSubmit={handleSubmit} noValidate>
            <SubmitResourceForm
              sections={sections}
              values={values}
              errors={errors}
              onChange={handleChange}
            />

            {submitError && (
              <Text role="alert" className="submit-resource-error">
                {submitError}
              </Text>
            )}

            <Flex justify="flex-end" className="submit-resource-actions">
              <Button
                type="button"
                variant="outline"
                className="submit-resource-cancel"
                onClick={() => navigate(MY_RESOURCES_PATH)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="submit-resource-submit"
                loading={submitting}
              >
                Submit
              </Button>
            </Flex>
          </form>
        </Flex>
      </Flex>
    </Flex>
  );
};

export default SubmitResource;
