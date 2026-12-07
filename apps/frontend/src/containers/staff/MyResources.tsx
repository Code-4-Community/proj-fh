import { useEffect, useState } from 'react';
import { Flex, Text } from '@chakra-ui/react';
import ReviewQueueFilterBar from '../../components/reviewQueue/ReviewQueueFilterBar';
import ReviewQueueTable from '../../components/reviewQueue/ReviewQueueTable';
import ReviewQueueHeader from '../../components/reviewQueue/parts/ReviewQueueHeader';
import ReviewQueueAddMenu from '../../components/reviewQueue/parts/ReviewQueueAddMenu';
import ReviewQueueEditLink from '../../components/reviewQueue/parts/ReviewQueueEditLink';
import {
  ReviewQueueAddMenuItem,
  ReviewQueueFilters,
  ReviewQueueLoadState,
  ReviewQueueResource,
} from '../../components/reviewQueue/types';
import { filterReviewQueueResources } from '../../components/reviewQueue/filterReviewQueueResources';
import { ResourceStatus } from '../../types';
import '../../components/reviewQueue/reviewQueue.css';
import '../../components/statusBadge/statusBadge.css';
import apiClient from '../../api/apiClient';

// TODO: Replace with variable in the future
const TITLE = 'My Resources';

// TODO: Replace with variable in the future
const ADD_BUTTON_LABEL = '+ Add Resources';

// TODO: Replace with variable in the future
const EMPTY_MESSAGE = "You haven't submitted any resources.";

// TODO: Replace with variable in the future
const NO_MATCHES_MESSAGE = 'No resources match these filters.';

// TODO: Replace with variable in the future
const ERROR_MESSAGE =
  "Your resources couldn't be loaded. Please try again later.";

// TODO: Replace with variable in the future
const LOADING_MESSAGE = 'Loading your resources…';

/** Where each Add Resources menu item leads. Each path must match a route defined in app.tsx. */
const ADD_MENU_ITEMS: ReviewQueueAddMenuItem[] = [
  { label: 'Housing', path: '/submit-resource/housing' },
  { label: 'Food', path: '/submit-resource/food' },
];

const NO_FILTERS: ReviewQueueFilters = { category: '', status: '', search: '' };

/**
 * Staff My Resources page: lists the staff member's submitted resources and lets
 * them filter by category, status, and name, add a resource, and open the edit
 * page for ones that need changes. Reuses the Review Queue's pieces, minus the
 * Submitted By column and with an Action column. Loads its data from GET /api/resources/mine,
 * showing a loading message while it waits and an error message if the request fails.
 * Owns the filter state and passes each component only the data it renders.
 *
 * @returns The My Resources page.
 */
const MyResources = () => {
  const [resources, setResources] = useState<ReviewQueueResource[]>([]);
  const [loadState, setLoadState] = useState<ReviewQueueLoadState>('loading');
  const [filters, setFilters] = useState<ReviewQueueFilters>(NO_FILTERS);

  useEffect(() => {
    // Stops a response that arrives after the page unmounts from updating state.
    let ignore = false;

    apiClient
      .getMyResources()
      .then((rows) => {
        if (ignore) return;
        setResources(rows);
        setLoadState('success');
      })
      .catch(() => {
        if (!ignore) setLoadState('error');
      });

    return () => {
      ignore = true;
    };
  }, []);

  const visibleResources = filterReviewQueueResources(resources, filters);
  const emptyMessage =
    resources.length === 0 ? EMPTY_MESSAGE : NO_MATCHES_MESSAGE;

  return (
    <Flex direction="column" className="review-queue">
      <ReviewQueueHeader title={TITLE} />
      <Flex direction="column" className="review-queue-content">
        <Flex justify="space-between" align="flex-end">
          <ReviewQueueFilterBar
            filters={filters}
            onFiltersChange={setFilters}
          />
          <ReviewQueueAddMenu label={ADD_BUTTON_LABEL} items={ADD_MENU_ITEMS} />
        </Flex>
        {loadState === 'loading' && (
          <Text role="status" className="review-queue-message">
            {LOADING_MESSAGE}
          </Text>
        )}
        {loadState === 'error' && (
          <Text
            role="alert"
            className="review-queue-message review-queue-message-error"
          >
            {ERROR_MESSAGE}
          </Text>
        )}
        {loadState === 'success' && (
          <ReviewQueueTable
            resources={visibleResources}
            emptyMessage={emptyMessage}
            showSubmittedBy={false}
            rowsClickable={false}
            renderAction={({ resourceId, name, status }) =>
              status === ResourceStatus.NEEDS_CHANGES ? (
                <ReviewQueueEditLink
                  to={`/my-resources/${resourceId}/edit`}
                  resourceName={name}
                />
              ) : null
            }
          />
        )}
      </Flex>
    </Flex>
  );
};

export default MyResources;
