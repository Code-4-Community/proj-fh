import { Icon } from '@chakra-ui/react';

/**
 * Check-circle icon shown at the top of the empty-state card.
 * Inline SVG because the project has no icon library yet. Decorative, so
 * hidden from screen readers.
 *
 * @returns The icon element.
 */
const AdminHomeEmptyIcon = () => (
  <Icon asChild className="admin-home-empty-icon" aria-hidden="true">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  </Icon>
);

export default AdminHomeEmptyIcon;
