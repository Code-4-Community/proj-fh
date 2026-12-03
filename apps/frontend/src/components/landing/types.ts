import { ReactNode } from 'react';
import { Category } from '../../types';

/**
 * The two looks a hero button can have. We name them by how they look
 * rather than what they're for, so a new category can just reuse one.
 * - filled-primary: the blue button with white text
 * - filled-light: the white button with dark text
 */
export type HeroButtonVariant = 'filled-primary' | 'filled-light';

/**
 * Everything the hero needs to draw one of its buttons.
 * Want a new category on the landing page? Add another one of these to the list.
 */
export interface HeroButtonItem {
  /** What the button says, like "Food Resources". */
  label: string;
  /** The little icon before the label. It's just decoration. */
  icon: ReactNode;
  /** Which look the button uses. */
  variant: HeroButtonVariant;
  /** The kind of resources this button is for. */
  category: Category;
  /** Runs when someone clicks the button, and gets told which category it was. */
  onClick: (category: Category) => void;
}