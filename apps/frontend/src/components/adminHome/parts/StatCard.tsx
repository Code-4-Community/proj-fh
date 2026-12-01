import { Button, Flex, Link, Text } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';
import { StatCardProps } from '../types';

/**
 * One stat card: a label, a count, and an action. The zero state comes from
 * the count: at 0 the card turns gray and shows "Nothing yet" in place of the
 * action. An action with an existing route is a link; one without a route yet
 * is a button that calls its handler. `unstyled` leaves styling to adminHome.css.
 *
 * @param props - The card to render.
 * @returns The stat card.
 */
const StatCard = ({ card }: StatCardProps) => {
  const { label, count, tone, actionLabel, actionTarget } = card;
  const isZero = count === 0;

  let action;
  if (isZero) {
    action = <Text className="admin-home-stat-empty">Nothing yet</Text>;
  } else if (actionTarget.kind === 'route') {
    action = (
      <Link asChild unstyled className="admin-home-stat-action">
        <RouterLink to={actionTarget.path}>{actionLabel}</RouterLink>
      </Link>
    );
  } else {
    action = (
      <Button
        unstyled
        className="admin-home-stat-action"
        onClick={actionTarget.onClick}
      >
        {actionLabel}
      </Button>
    );
  }

  return (
    <Flex
      direction="column"
      className={
        isZero
          ? 'admin-home-stat-card admin-home-stat-card-zero'
          : `admin-home-stat-card admin-home-stat-card-${tone}`
      }
    >
      <Text className="admin-home-stat-label">{label}</Text>
      <Text className="admin-home-stat-count">{count}</Text>
      {action}
    </Flex>
  );
};

export default StatCard;
