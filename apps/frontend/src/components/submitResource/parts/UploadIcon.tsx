import { Icon } from '@chakra-ui/react';

/**
 * Left arrow shown before "Back" in the submission form's back link.
 * Inline SVG because the project has no icon library yet. Decorative, so hidden from screen readers.
 *
 * @returns The icon element.
 */
const UploadIcon = () => (
  <Icon asChild className="submit-resource-upload-icon" aria-hidden="true">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" x2="12" y1="3" y2="15" />
    </svg>
  </Icon>
);

export default UploadIcon;
