/**
 * Frontend copies of the backend entity types.
 *
 * These mirror the TypeORM entities in apps/backend without the decorators,
 * describing the JSON the API returns. Keep them in sync when the backend
 * entities change.
 */

/**
 * Represents the broad classification(s) a Resource can belong to.
 * A Resource can belong to more than one Category (e.g. an organization that offers both food and housing assistance).
 */
export enum Category {
  FOOD_ACCESS = 'food_access',
  HOUSING = 'housing',
  OTHER = 'other',
}

/** Display labels for each Category, used wherever a category is shown to users. */
export const CATEGORY_LABELS: Record<Category, string> = {
  [Category.FOOD_ACCESS]: 'Food',
  [Category.HOUSING]: 'Housing',
  [Category.OTHER]: 'Other',
}
/**
 * Where a Resource is in the review process.
 * Values are the exact text shown in the UI.
 */
export enum ResourceStatus {
  PENDING_REVIEW = 'Pending Review',
  APPROVED_PUBLISHED = 'Approved/Published',
  NEEDS_CHANGES = 'Needs Changes',
  REJECTED = 'Rejected',
  ARCHIVED = 'Archived',
}

/**
 * Represents a user's role in the system.
 */
export enum Status {
  ADMIN = 'ADMIN',
  COMMUNITY_STAFF = 'COMMUNITY_STAFF',
  PATIENT = 'PATIENT',
  STANDARD = 'STANDARD',
  ANONYMOUS = 'ANONYMOUS',
}

/**
 * Represents a user entity returned by the API.
 */
export class User {
  id!: number;
  status!: Status;
  firstName!: string;
  lastName!: string;
  email!: string;
}

/**
 * What the frontend sends the backend to start a patient sign up.
 * There is deliberately no password (it only ever goes to Cognito) and no role (the backend only creates patients).
 */
export interface PatientSignUpDetails {
  firstName: string;
  lastName: string;
  email: string;
}

/** The contact fields whose visibility on the public website can be chosen (backend PublicField). */
export enum PublicField {
  WEBSITE = 'website',
  PHONE = 'phone',
  EMAIL = 'email',
  ADDRESS = 'address',
  ZIP_CODE = 'zip_code',
}

/** How quickly the organization responded to outreach (backend ResponseTime). */
export enum ResponseTime {
  SAME_DAY = 'same_day',
  ONE_TO_THREE_DAYS = '1_3_days',
  ONE_WEEK_PLUS = '1_week_plus',
  NO_RESPONSE = 'no_response',
}

/** A yes / no / maybe answer (backend YesNoMaybe). */
export enum YesNoMaybe {
  YES = 'yes',
  NO = 'no',
  MAYBE = 'maybe',
}

/** The answer to "Would you feel comfortable referring Fenway Health patients here?" (backend Recommendation). */
export enum Recommendation {
  STRONGLY_RECOMMEND = 'strongly_recommend',
  RECOMMEND_WITH_CONCERNS = 'recommend_with_concerns',
  RECOMMEND_WITH_CAUTION = 'recommend_with_caution',
  NOT_RECOMMENDED = 'not_recommended',
  NEEDS_REVIEW = 'needs_review',
}

/** Which resources a Tag applies to: one Category, or COMMON for every resource (backend TagCategory). */
export enum TagCategory {
  FOOD_ACCESS = 'food_access',
  HOUSING = 'housing',
  OTHER = 'other',
  COMMON = 'common',
}

/** The form question a Tag answers (backend TagGroup). */
export enum TagGroup {
  POPULATION = 'population',
  INTAKE_PROCESS = 'intake_process',
  REQUIRED_DOCUMENTATION = 'required_documentation',
  CONTACT_METHOD = 'contact_method',
  RED_FLAG = 'red_flag',
  FOOD_ASSISTANCE_TYPE = 'food_assistance_type',
  FOOD_TYPE = 'food_type',
  PRICING = 'pricing',
  FREQUENCY = 'frequency',
  ESTIMATED_WAIT_TIME = 'estimated_wait_time',
  HOUSING_SERVICE_TYPE = 'housing_service_type',
  ACCESSIBILITY = 'accessibility',
  CULTURAL_COMPETENCY = 'cultural_competency',
  PROGRAM_OBSERVATION = 'program_observation',
  LANGUAGE = 'language',
  DIETARY_RESTRICTION = 'dietary_restriction',
  ALLERGY = 'allergy',
}

/**
 * Represents a Resource entity.
 *
 * This entity is used to store data sources like food pantries or housing programs.
 */
export class Resource {
  resource_id!: number;
  score_id!: number;
  organization_name!: string;
  program_name!: string;
  category!: Category;
  address?: string;
  zip_code?: string;
  phone?: string;
  email?: string;
  website?: string;
  public_fields!: PublicField[];
  review_status!: string;
  /** ISO date, e.g. '2026-01-15'. */
  last_verified_date!: string;
  completed_by!: string;
  completed_by_user_id?: number | null;
  /** ISO date, e.g. '2026-01-10'. */
  outreach_date!: string;
  staff_contact_name!: string;
  staff_contact_role!: string;
  responsiveness!: number;
  response_time!: ResponseTime;
  interaction_notes!: string;
  accessibility_notes!: string;
  program_notes?: string;
  red_flag_concerns!: string;
  can_refer_directly!: YesNoMaybe;
  has_referral_contact!: YesNoMaybe;
  referral_contact?: string;
  provides_followup!: YesNoMaybe;
  referral_realistic!: YesNoMaybe;
  referral_notes!: string;
  recommendation!: Recommendation;
  strengths!: string;
  followup_needed!: string;
  needs_changes_notes?: string;
  submission_rejection_notes?: string;
  tags!: number[];
  created_at!: string;
  updated_at!: string;
}

/** A custom "Other" answer; the backend turns it into a custom Tag in the given group. */
export interface CustomTagDto {
  group: TagGroup;
  other_text: string;
}

/**
 * The body of POST /api/resources (backend CreateResourceDto).
 * Built from the submission form's values by toCreateResourceDto.
 */
export interface CreateResourceDto {
  organization_name: string;
  program_name: string;
  category: Category;
  address?: string;
  zip_code?: string;
  phone: string;
  email: string;
  website: string;
  public_fields?: PublicField[];
  /** ISO date, e.g. '2026-10-05'. */
  last_verified_date: string;
  /** ISO date, e.g. '2026-10-05'. */
  outreach_date: string;
  staff_contact_name: string;
  staff_contact_role: string;
  /** 1 to 5. */
  responsiveness: number;
  response_time: ResponseTime;
  interaction_notes: string;
  accessibility_notes: string;
  program_notes?: string;
  red_flag_concerns: string;
  can_refer_directly: YesNoMaybe;
  has_referral_contact: YesNoMaybe;
  referral_contact?: string;
  provides_followup: YesNoMaybe;
  referral_realistic: YesNoMaybe;
  referral_notes: string;
  recommendation: Recommendation;
  strengths: string;
  followup_needed: string;
  /** 1 to 5. Stored on the resource's Score. */
  overall_rating: number;
  tags: number[];
  custom_tags?: CustomTagDto[];
}

/**
 * Represents a Score entity in the system.
 * This entity is used to store and manage information about scores associated with various resources.
 */
export class Score {
  score_id!: number;
}

/**
 * Represents a Tag entity in the system.
 * This entity is used to store and manage information about tags that can be associated with various resources.
 */
export class Tag {
  tag_id!: number;
  category!: TagCategory;
  group!: TagGroup;
  label!: string;
  slug!: string;
  /** True on a group's seeded "Other" tag, whose text is sent as a custom tag. */
  allows_free_text!: boolean;
  is_custom!: boolean;
  other_text?: string | null;
}
