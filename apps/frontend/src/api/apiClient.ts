import axios, { type AxiosInstance } from 'axios';
import { getIdToken } from '../auth/cognito';

import { defaultBaseUrl } from './apiBaseUrl';
import {
  CreateResourceDto,
  PatientSignUpDetails,
  Resource,
  Score,
  Tag,
  TagCategory,
  User,
} from '../types';
import { mapReviewStatus } from '../utils/mapReviewStatus';
import {
  REVIEW_QUEUE_HIDDEN_STATUSES,
  type ReviewQueueResource,
  type ReviewQueueResourceResponse,
} from '../components/reviewQueue/types';

import {
  type InviteStaffUserRequest,
  type InviteStaffUserResponse,
  type RemoveStaffUserResponse,
  type StaffMemberResponse,
  type StaffUser,
} from '../components/manageStaff/types';
import { mapOnboardingStage } from '../components/manageStaff/mapOnboardingStage';

/**
 * Turns a resource from the API into the shape the review queue tables display.
 * Shared by the Review Queue and My Resources, so both show resources the same way.
 */
const toReviewQueueResource = (
  resource: ReviewQueueResourceResponse,
): ReviewQueueResource => ({
  resourceId: resource.resource_id,
  name: `${resource.organization_name} — ${resource.program_name}`,
  category: resource.category,
  status: mapReviewStatus(resource.review_status),
  submittedBy: resource.completed_by,
  // created_at arrives as an ISO string; formatDate needs a Date
  dateSubmitted: new Date(resource.created_at),
});

export class ApiClient {
  private axiosInstance: AxiosInstance;

  constructor() {
    this.axiosInstance = axios.create({ baseURL: defaultBaseUrl });
    this.axiosInstance.interceptors.request.use(async (config) => {
      const idToken = await getIdToken();
      if (idToken) {
        config.headers.Authorization = `Bearer ${idToken}`;
      }
      return config;
    });
  }

  public async getHello(): Promise<string> {
    return this.get('/api') as Promise<string>;
  }

  /**
   * Retrieves the authenticated user's database record.
   *
   * @returns The user record of the current user.
   */
  public async getCurrentIdentity(): Promise<User> {
    return this.get('/api/auth/me') as Promise<User>;
  }

  /**
   * Starts a patient sign up (POST /api/sign-up/patient). Public: no token is needed.
   *
   * Only the name and email are sent. The patient's password is never part of this request; it goes
   * straight from the browser to Cognito (see auth/patientSignUp.ts).
   *
   * @param details The patient's first name, last name and email.
   * @returns The backend's generic message. It is the same whether or not the email already had an
   * account, so it cannot be used to discover accounts.
   */
  public async signUpPatient(
    details: PatientSignUpDetails,
  ): Promise<{ message: string }> {
    return this.post('/api/sign-up/patient', {
      firstName: details.firstName,
      lastName: details.lastName,
      email: details.email,
    }) as Promise<{ message: string }>;
  }

  /**
   * Given a resource ID, extract one resource from Resource list and calls Score controller's FindById
   * and Tag controller's findByIds methods to return a single merged object containing the resource, its score, and its tags.
   *
   * @param resourceId the given ID used to extract a resource
   * @returns a single merged object containing the resource, its score, and its tags
   */
  public async getAllResourceInfo(resource_id: number): Promise<unknown> {
    const resources = (await this.post('/api/resources/findByIds', [
      resource_id,
    ])) as Resource[];
    const resource = resources?.[0];
    if (!resource)
      throw new Error(`Resource ${resource_id} could not be found`);

    const [scoreResult, tagResult] = await Promise.allSettled([
      this.get(`/api/score/findOneById/${resource.score_id}`) as Promise<Score>,
      resource.tags?.length
        ? (this.post('/api/tags/findByIds', resource.tags) as Promise<Tag[]>)
        : Promise.resolve([]),
    ]);

    const failed: Array<'score' | 'tags'> = [];
    const score =
      scoreResult.status === 'fulfilled'
        ? scoreResult.value
        : (failed.push('score'), null);
    const tags =
      tagResult.status === 'fulfilled'
        ? tagResult.value
        : (failed.push('tags'), []);

    return {
      resource,
      score,
      tags,
      partial: failed.length > 0,
      failed,
    };
  }

  /**
   * Retrieves the seeded tags (the form's answer options) of one tag category.
   * Custom tags typed by users are left out.
   *
   * @param category The tag category, e.g. TagCategory.COMMON or TagCategory.FOOD_ACCESS
   * @returns The category's seeded tags
   */
  public async getTagsByCategory(category: TagCategory): Promise<Tag[]> {
    return this.get(
      `/api/tags/category/${category}?is_custom=false`,
    ) as Promise<Tag[]>;
  }

  /**
   * Submits a new resource (POST /api/resources). The backend sets the submitter and the
   * pending review status itself.
   *
   * @param resource The resource's fields, built from the submission form by toCreateResourceDto
   * @returns The created resource, including its generated resource_id
   */
  public async createResource(resource: CreateResourceDto): Promise<Resource> {
    return this.post('/api/resources', resource) as Promise<Resource>;
  }

  /**
   * Retrieves the resources shown in the review queue: every resource except Rejected and Archived ones,
   * in the queue's display shape and sorted by ID.
   *
   * @returns the queue's resources, or an empty array if there are none
   */
  public async getReviewQueueResources(): Promise<ReviewQueueResource[]> {
    let resources: ReviewQueueResourceResponse[];
    try {
      // An empty query matches every resource.
      resources = (await this.post(
        '/api/resources/find',
        {},
      )) as ReviewQueueResourceResponse[];
    } catch (error) {
      // find returns 404 when no resources match; that's an empty queue, not a failure.
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return [];
      }
      throw error;
    }

    return resources
      .map(toReviewQueueResource)
      .filter(
        ({ status }) =>
          status === null || !REVIEW_QUEUE_HIDDEN_STATUSES.includes(status),
      )
      .sort((a, b) => a.resourceId - b.resourceId);
  }

  /**
   * Retrieves every admin and community staff user in the Staff Management
   * table's display shape. The backend already sorts them by id, oldest first.
   *
   * @returns the staff users
   */
  public async getStaffUsers(): Promise<StaffUser[]> {
    const members = (await this.get('/api/users')) as StaffMemberResponse[];
    return members.map((member) => ({
      id: member.id,
      firstName: member.firstName,
      lastName: member.lastName,
      email: member.email,
      role: member.role,
      // createdAt arrives as an ISO string; formatDate needs a Date
      dateAdded: new Date(member.createdAt),
      status: mapOnboardingStage(member.onboardingStage),
    }));
  }

  /**
   * Retrieves the resources the signed-in user has submitted, newest first, in the
   * review queue's display shape.
   *
   * @param includeRejectedAndArchived whether to include rejected and archived resources,
   * which the backend leaves out by default
   * @returns the user's resources, or an empty array if they haven't submitted any
   */
  public async getMyResources(
    includeRejectedAndArchived = false,
  ): Promise<ReviewQueueResource[]> {
    const query = includeRejectedAndArchived
      ? '?include_rejected_and_archived=true'
      : '';
    const resources = (await this.get(
      `/api/resources/mine${query}`,
    )) as ReviewQueueResourceResponse[];

    return resources.map(toReviewQueueResource);
  }

  /*
   * Invites a staff or admin user by email. The backend creates them in Cognito,
   * which emails a temporary password, then saves them to the database.
   *
   * @param user the new user's email, first name, last name, and role
   * @returns the created user, including their database ID
   */
  public async inviteStaffUser(
    user: InviteStaffUserRequest,
  ): Promise<InviteStaffUserResponse> {
    return this.post('/api/users', user) as Promise<InviteStaffUserResponse>;
  }

  /**
   * Removes a community staff user from Cognito and the database. The backend
   * rejects admins with a 403, so callers should check the role first.
   *
   * @param userId the database ID of the user to remove
   * @returns the removed user's status, name, and email
   */
  public async removeStaffUser(
    userId: number,
  ): Promise<RemoveStaffUserResponse> {
    return this.delete(
      `/api/users/${userId}`,
    ) as Promise<RemoveStaffUserResponse>;
  }

  private async get(path: string): Promise<unknown> {
    return this.axiosInstance.get(path).then((response) => response.data);
  }

  private async post(path: string, body: unknown): Promise<unknown> {
    return this.axiosInstance
      .post(path, body)
      .then((response) => response.data);
  }

  private async patch(path: string, body: unknown): Promise<unknown> {
    return this.axiosInstance
      .patch(path, body)
      .then((response) => response.data);
  }

  private async delete(path: string): Promise<unknown> {
    return this.axiosInstance.delete(path).then((response) => response.data);
  }
}

export default new ApiClient();
