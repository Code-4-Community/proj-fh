import { describe, expect, it } from '@jest/globals';
import {
  mapOnboardingStage,
  ONBOARDING_STAGE_STATUS,
} from './mapOnboardingStage';
import { StaffStatus } from './types';

describe('mapOnboardingStage', () => {
  it.each([
    ['invited', StaffStatus.INVITED],
    ['active', StaffStatus.ACTIVE],
  ])('maps %s to %s', (onboardingStage, expected) => {
    expect(mapOnboardingStage(onboardingStage)).toBe(expected);
  });

  it('maps to every badge status exactly once', () => {
    expect(Object.values(ONBOARDING_STAGE_STATUS).sort()).toEqual(
      Object.values(StaffStatus).sort(),
    );
  });

  it('returns null when the backend could not determine a stage', () => {
    expect(mapOnboardingStage(null)).toBeNull();
  });

  it.each([
    ['a stage the frontend does not know', 'unknown'],
    ['an empty string', ''],
    ['a display label instead of the backend value', 'Invited'],
    ['an enum key name instead of its value', 'INVITED'],
  ])('returns null for %s', (_description, onboardingStage) => {
    expect(mapOnboardingStage(onboardingStage)).toBeNull();
  });

  it.each(['toString', 'constructor', 'hasOwnProperty'])(
    'returns null for the built-in object property %s',
    (onboardingStage) => {
      expect(mapOnboardingStage(onboardingStage)).toBeNull();
    },
  );
});
