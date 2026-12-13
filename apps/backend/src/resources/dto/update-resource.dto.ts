import { CreateResourceDto } from './create-resource.dto';

/** Fields that are server-managed on creation and can be changed afterwards through an update, e.g. by a reviewer. */
interface UpdateOnlyFields {
  /** E.g. 'Please confirm the intake hours.' */
  needs_changes_notes?: string;
  /** E.g. 'Organization is no longer operating.' */
  submission_rejection_notes?: string;
}

type UpdatableFields = CreateResourceDto & UpdateOnlyFields;

/**
 * The request body for updating an existing Resource.
 *
 * Every field is optional: only the fields that are sent are validated and changed,
 * and any field that isn't sent keeps its stored value. Fields may be sent as null; nullable fields
 * (address, zip_code, program_notes, referral_contact, needs_changes_notes, submission_rejection_notes)
 * are cleared by null, while the rest (including website, phone and email, which the form requires) reject it in ResourcesService.
 * Besides the fields from CreateResourceDto, this includes review_status and the review notes.
 * overall_rating updates the Resource's Score row.
 * resource_id, score_id, completed_by and review_status can't be changed. review_status changes go through
 * ResourcesService.transitionStatus, so the review workflow's rules are always applied.
 */
export type UpdateResourceDto = {
  [K in keyof UpdatableFields]?: UpdatableFields[K] | null;
};
