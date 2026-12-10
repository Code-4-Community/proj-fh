import { Input } from '@chakra-ui/react';
import { FieldComponentProps } from '../types';
import FieldWrapper from './FieldWrapper';

/**
 * Date picker, e.g. for "Date of Outreach".
 * Uses the browser's native date input, so the value is always a YYYY-MM-DD string (or empty).
 *
 * @param props - The field to render, its date and error, and the change handler.
 * @returns The rendered date field.
 */
const DateField = ({
  field,
  value,
  error,
  onChange,
}: FieldComponentProps<string>) => (
  <FieldWrapper field={field} error={error}>
    <Input
      type="date"
      id={field.key}
      name={field.key}
      className="submit-resource-input"
      value={value}
      aria-invalid={Boolean(error)}
      onChange={(event) => onChange(field.key, event.target.value)}
    />
  </FieldWrapper>
);

export default DateField;
