import { Flex, Heading } from '@chakra-ui/react';
import QuickActionButton from './parts/QuickActionButton';
import { QuickActionsPanelProps } from './types';

/**
 * The Quick actions panel: a title above a stack of buttons. Rendered from a
 * list of actions, so adding or removing one doesn't change this component.
 *
 * @param props - The actions to render, in order.
 * @returns The Quick actions panel.
 */
const QuickActionsPanel = ({ actions }: QuickActionsPanelProps) => (
  <Flex direction="column" className="admin-home-panel">
    <Heading as="h2" className="admin-home-panel-title">
      Quick actions
    </Heading>
    <Flex direction="column" className="admin-home-button-list">
      {actions.map((action) => (
        <QuickActionButton key={action.label} action={action} />
      ))}
    </Flex>
  </Flex>
);

export default QuickActionsPanel;
