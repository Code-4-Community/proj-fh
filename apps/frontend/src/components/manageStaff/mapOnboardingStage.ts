import { StaffStatus } from './types';

/**
 * The onboardingStage values GET /api/users sends. Mirrors the OnboardingStage
 * enum in apps/backend, so update both together if the backend's stages change.
 */
type BackendOnboardingStage = 'invited' | 'active';

/**
 * The badge status for each backend onboardingStage value.
 */
export const ONBOARDING_STAGE_STATUS: Record<
  BackendOnboardingStage,
  StaffStatus
> = {
  invited: StaffStatus.INVITED,
  active: StaffStatus.ACTIVE,
};

/**
 * Maps a backend onboardingStage value to the status badge shown in the table.
 *
 * @param onboardingStage the onboardingStage value from the API, e.g. 'invited'
 * @returns the matching StaffStatus, or null (no badge) for null or any value the frontend doesn't know
 */
export const mapOnboardingStage = (
  onboardingStage: string | null,
): StaffStatus | null =>
  onboardingStage !== null &&
  Object.prototype.hasOwnProperty.call(ONBOARDING_STAGE_STATUS, onboardingStage)
    ? ONBOARDING_STAGE_STATUS[onboardingStage as BackendOnboardingStage]
    : null;
