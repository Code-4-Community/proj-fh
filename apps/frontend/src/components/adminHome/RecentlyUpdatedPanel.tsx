import { Flex, Heading } from '@chakra-ui/react';
import RecentlyUpdatedItem from './parts/RecentlyUpdatedItem';
import { RecentlyUpdatedPanelProps } from './types';

/**
 * The Recently updated panel: a title above a list of recently updated
 * resources, in the order given.
 *
 * @param props - The resources to render, in order.
 * @returns The Recently updated panel.
 */
const RecentlyUpdatedPanel = ({ resources }: RecentlyUpdatedPanelProps) => (
  <Flex direction="column" className="admin-home-panel">
    <Heading as="h2" className="admin-home-panel-title">
      Recently updated
    </Heading>
    <Flex direction="column" className="admin-home-recent-list">
      {resources.map((resource) => (
        <RecentlyUpdatedItem key={resource.resourceId} resource={resource} />
      ))}
    </Flex>
  </Flex>
);

export default RecentlyUpdatedPanel;
