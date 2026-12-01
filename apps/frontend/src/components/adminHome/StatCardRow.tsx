import { Flex } from '@chakra-ui/react';
import StatCard from './parts/StatCard';
import { StatCardRowProps } from './types';

/**
 * The row of stat cards under the heading. Rendered from a list of card
 * definitions, so cards can be added or removed without changing this component.
 *
 * @param props - The cards to render, in order.
 * @returns The row of stat cards.
 */
const StatCardRow = ({ cards }: StatCardRowProps) => (
  <Flex className="admin-home-stat-row">
    {cards.map((card) => (
      <StatCard key={card.label} card={card} />
    ))}
  </Flex>
);

export default StatCardRow;
