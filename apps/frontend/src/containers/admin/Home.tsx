import { useState } from 'react';
import { Flex } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import Modal from '@components/modal/Modal';
import AdminHomeEmptyState from '../../components/adminHome/AdminHomeEmptyState';
import PendingSubmissionsTable from '../../components/adminHome/PendingSubmissionsTable';
import QuickActionsPanel from '../../components/adminHome/QuickActionsPanel';
import RecentlyUpdatedPanel from '../../components/adminHome/RecentlyUpdatedPanel';
import StatCardRow from '../../components/adminHome/StatCardRow';
import AdminHomeHeader from '../../components/adminHome/parts/AdminHomeHeader';
import {
  QuickAction,
  RecentlyUpdatedResource,
  StatCardDefinition,
} from '../../components/adminHome/types';
import { ReviewQueueResource } from '../../components/reviewQueue/types';
import { Category, ResourceStatus } from '../../types';
import '../../components/adminHome/adminHome.css';
import '../../components/statusBadge/statusBadge.css';

/**
 * Switches the hardcoded data between the two designs. Set to true to see the
 * empty layout (all counts 0, no submissions), false for the filled layout.
 */
const SHOW_EMPTY_DATA = false;

// TODO: Replace with variable in the future
const ADMIN_NAME = 'Admin Name';

// TODO: Replace with variable in the future
const FILLED_SUBTITLE = "Here's what needs your attention.";

// TODO: Replace with variable in the future
const EMPTY_SUBTITLE = "Here's an overview of your resource database.";

const handleViewSubmissions = () => {
  // TODO: implement in the future
};

const handleViewArchived = () => {
  // TODO: implement in the future
};

const handleAddResources = () => {
  // TODO: implement in the future
};

const handleGoToStaffDatabase = () => {
  // TODO: implement in the future
};

/**
 * Hardcoded stat cards that make the page match the filled design for now.
 */
const FILLED_STAT_CARDS: StatCardDefinition[] = [
  // TODO: Replace with variable in the future
  {
    label: 'Pending review',
    count: 12,
    tone: 'orange',
    actionLabel: 'Review now',
    actionTarget: { kind: 'route', path: '/review-queue' },
  },
  // TODO: Replace with variable in the future
  {
    label: 'Needs changes',
    count: 3,
    tone: 'red',
    actionLabel: 'View submissions',
    actionTarget: { kind: 'handler', onClick: handleViewSubmissions },
  },
  // TODO: Replace with variable in the future
  {
    label: 'Published resources',
    count: 248,
    tone: 'green',
    actionLabel: 'Manage resources',
    actionTarget: { kind: 'route', path: '/resources' },
  },
  // TODO: Replace with variable in the future
  {
    label: 'Archived resources',
    count: 17,
    tone: 'neutral',
    actionLabel: 'View archived',
    actionTarget: { kind: 'handler', onClick: handleViewArchived },
  },
];

/**
 * The same cards with every count at 0, for the empty design.
 */
const EMPTY_STAT_CARDS: StatCardDefinition[] = FILLED_STAT_CARDS.map(
  (card) => ({ ...card, count: 0 }),
);

/**
 * Hardcoded pending submissions that make the page match the filled design for now.
 */
const FILLED_PENDING_SUBMISSIONS: ReviewQueueResource[] = [
  // TODO: Replace with variable in the future
  {
    resourceId: 1,
    name: 'Greater Boston Community Food Bank: Emergency Pantry and Hot Meals Program',
    category: Category.FOOD_ACCESS,
    status: ResourceStatus.NEEDS_CHANGES,
    dateSubmitted: new Date(2026, 10, 5),
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 2,
    name: 'St. Francis House Transitional Housing',
    category: Category.HOUSING,
    status: ResourceStatus.PENDING_REVIEW,
    dateSubmitted: new Date(2026, 10, 4),
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 3,
    name: 'St. Francis House Transitional Housing',
    category: Category.FOOD_ACCESS,
    status: ResourceStatus.NEEDS_CHANGES,
    dateSubmitted: new Date(2026, 10, 3),
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 4,
    name: 'Fenway Community Fridge',
    category: Category.FOOD_ACCESS,
    status: ResourceStatus.PENDING_REVIEW,
    dateSubmitted: new Date(2026, 10, 3),
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 5,
    name: 'Casa Esperanza Family food',
    category: Category.FOOD_ACCESS,
    status: ResourceStatus.NEEDS_CHANGES,
    dateSubmitted: new Date(2026, 10, 2),
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 6,
    name: 'Casa Esperanza Family Shelter',
    category: Category.HOUSING,
    status: ResourceStatus.PENDING_REVIEW,
    dateSubmitted: new Date(2026, 10, 4),
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 7,
    name: 'Fenway Community house',
    category: Category.HOUSING,
    status: ResourceStatus.PENDING_REVIEW,
    dateSubmitted: new Date(2026, 10, 4),
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 8,
    name: 'Fenway Community Fridge',
    category: Category.FOOD_ACCESS,
    status: ResourceStatus.PENDING_REVIEW,
    dateSubmitted: new Date(2026, 10, 4),
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 9,
    name: 'St. Francis House Transitional Housing',
    category: Category.HOUSING,
    status: ResourceStatus.PENDING_REVIEW,
    dateSubmitted: new Date(2026, 10, 4),
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 10,
    name: 'Fenway Community Fridge',
    category: Category.FOOD_ACCESS,
    status: ResourceStatus.NEEDS_CHANGES,
    dateSubmitted: new Date(2026, 10, 4),
  },
];

/**
 * Hardcoded recently updated resources that make the page match the filled design for now.
 */
const FILLED_RECENTLY_UPDATED: RecentlyUpdatedResource[] = [
  // TODO: Replace with variable in the future
  {
    resourceId: 11,
    name: 'Mattapan Neighborhood Health Center Community Pantry',
    updatedAt: new Date(2026, 10, 4),
    status: ResourceStatus.APPROVED_PUBLISHED,
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 12,
    name: 'Jamaica Plain Community Meals',
    updatedAt: new Date(2026, 10, 3),
    status: ResourceStatus.APPROVED_PUBLISHED,
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 13,
    name: 'Back Bay Emergency Shelter Intake Line',
    updatedAt: new Date(2026, 10, 1),
    status: ResourceStatus.ARCHIVED,
  },
  // TODO: Replace with variable in the future
  {
    resourceId: 14,
    name: 'Roxbury Family Resource Center and Housing Assistance',
    updatedAt: new Date(2026, 9, 30),
    status: ResourceStatus.APPROVED_PUBLISHED,
  },
];

/**
 * Admin Home page: a welcome header, the stat card row, and either the three
 * lower panels (pending submissions, quick actions, recently updated) or, when
 * there are no resources and no pending submissions, the empty-state card.
 * Owns all the data and decides which layout to render; every component below
 * it only renders what it's given.
 *
 * @returns The Admin Home page.
 */
const Home = () => {
  const navigate = useNavigate();
  // TODO REMOVE
  const [isBulkImportNoticeOpen, setIsBulkImportNoticeOpen] = useState(false);

  const statCards = SHOW_EMPTY_DATA ? EMPTY_STAT_CARDS : FILLED_STAT_CARDS;
  const pendingSubmissions = SHOW_EMPTY_DATA ? [] : FILLED_PENDING_SUBMISSIONS;
  const recentlyUpdated = SHOW_EMPTY_DATA ? [] : FILLED_RECENTLY_UPDATED;

  const handleBulkImport = () => {
  // TODO: implement in the future
    setIsBulkImportNoticeOpen(true) // TODO: Remove
  };

  const isEmpty =
    statCards.every(({ count }) => count === 0) &&
    pendingSubmissions.length === 0;

  const quickActions: QuickAction[] = [
    // TODO: Replace with variable in the future
    {
      label: 'Review submissions',
      variant: 'filled',
      onClick: () => navigate('/review-queue'),
    },
    // TODO: Replace with variable in the future
    {
      label: 'Manage resource database',
      variant: 'outlined',
      onClick: () => navigate('/resources'),
    },
    // TODO: Replace with variable in the future
    {
      label: 'Bulk import resources',
      variant: 'outlined',
      onClick: handleBulkImport
    },
  ];

  const emptyStateActions: QuickAction[] = [
    // TODO: Replace with variable in the future
    { label: 'Add Resources', variant: 'filled', onClick: handleAddResources },
    // TODO: Replace with variable in the future
    {
      label: 'Go to Staff Database',
      variant: 'outlined',
      onClick: handleGoToStaffDatabase,
    },
  ];

  return (
    <Flex direction="column" className="admin-home">
      <AdminHomeHeader
        adminName={ADMIN_NAME}
        subtitle={isEmpty ? EMPTY_SUBTITLE : FILLED_SUBTITLE}
      />
      <StatCardRow cards={statCards} />
      {isEmpty ? (
        <AdminHomeEmptyState actions={emptyStateActions} />
      ) : (
        <Flex align="flex-start" className="admin-home-lower">
          <Flex direction="column" className="admin-home-main-column">
            <PendingSubmissionsTable submissions={pendingSubmissions} />
          </Flex>
          <Flex direction="column" className="admin-home-side-column">
            <QuickActionsPanel actions={quickActions} />
            <RecentlyUpdatedPanel resources={recentlyUpdated} />
          </Flex>
        </Flex>
      )}
      {/* TODO REMOVE */}
      <Modal
        isOpen={isBulkImportNoticeOpen}
        title="Not implemented yet"
        description="Bulk import resources isn't available yet."
        cancelLabel="Close"
        onCancel={() => setIsBulkImportNoticeOpen(false)}
      />
    </Flex>
  );
};

export default Home;
