import { Field, Input } from '@chakra-ui/react';

interface AuthFieldProps {
  /** Text shown above the input. */
  label: string;
  /** Current value. The view owns it. */
  value: string;
  /** Called with the new value whenever the user types. */
  onChange: (value: string) => void;
  /** Input type. Defaults to `text`. */
  type?: 'text' | 'email' | 'password';
  /** Hint shown while the input is empty. */
  placeholder?: string;
  /** Browser autofill hint, e.g. `current-password` or `new-password`. */
  autoComplete?: string;
  /** Mobile keyboard hint, e.g. `numeric` for the verification code. */
  inputMode?: 'numeric' | 'email' | 'text';
  /** Adds an asterisk to the label and marks the input required for assistive tech. */
  required?: boolean;
  /** Small helper text under the input, e.g. the password rules. Hidden while an error is showing. */
  hint?: string;
  /** Validation message. When set the input is marked invalid and the message replaces the hint. */
  error?: string;
}

/**
 * A labeled input for the authentication views: label (with asterisk when required), the input,
 * and either a hint or an error underneath. Presentational only: the view owns the value and the validation.
 * The label, hint and error are linked to the input for screen readers by Chakra's Field.
 *
 * @param props - Label, value, change handler and the optional input, hint and error settings.
 * @returns The labeled input.
 */
const AuthField = ({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  autoComplete,
  inputMode,
  required = false,
  hint,
  error,
}: AuthFieldProps) => (
  <Field.Root
    required={required}
    invalid={Boolean(error)}
    className="auth-field"
  >
    <Field.Label className="auth-label">
      {label}
      <Field.RequiredIndicator className="auth-required">
        *
      </Field.RequiredIndicator>
    </Field.Label>
    <Input
      unstyled
      className="auth-input"
      type={type}
      value={value}
      placeholder={placeholder}
      autoComplete={autoComplete}
      inputMode={inputMode}
      onChange={(event) => onChange(event.target.value)}
    />
    {error ? (
      <Field.ErrorText className="auth-error-text">{error}</Field.ErrorText>
    ) : (
      hint && <Field.HelperText className="auth-hint">{hint}</Field.HelperText>
    )}
  </Field.Root>
);

export default AuthField;
