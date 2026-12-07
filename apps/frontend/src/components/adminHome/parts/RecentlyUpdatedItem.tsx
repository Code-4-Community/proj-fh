import { Flex, Text } from '@chakra-ui/react';
import { formatShortDate } from '../../../utils/formatDate';
import ResourceStatusBadge from '../../statusBadge/ResourceStatusBadge';
import { RecentlyUpdatedItemProps } from '../types';

/**
 * One Recently updated item: the resource's name and last-updated date on the
 * left, its status badge on the right. Long names end in "…". Display only.
 *
 * @param props - The resource to display.
 * @returns The item element.
 */
const RecentlyUpdatedItem = ({ resource }: RecentlyUpdatedItemProps) => {
  const { name, updatedAt, status } = resource;

  return (
    <Flex
      align="center"
      justify="space-between"
      className="admin-home-recent-item"
    >
      <Flex direction="column" className="admin-home-recent-text">
        <Text className="admin-home-recent-name">{name}</Text>
        <Text className="admin-home-recent-date">
          Updated {formatShortDate(updatedAt)}
        </Text>
      </Flex>
      <ResourceStatusBadge status={status} />
    </Flex>
  );
};

export default RecentlyUpdatedItem;
