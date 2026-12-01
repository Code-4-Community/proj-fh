import { Flex, Heading, Text } from '@chakra-ui/react';
import AdminHomeEmptyIcon from './parts/AdminHomeEmptyIcon';
import QuickActionButton from './parts/QuickActionButton';
import { AdminHomeEmptyStateProps } from './types';

/**
 * The card shown in place of the three lower panels when there are no
 * resources and no pending submissions: an icon, a message, a row of buttons,
 * and a note about where staff submissions will appear. The buttons come in as
 * a list, the same way Quick actions does.
 *
 * @param props - The buttons to render under the message, in order.
 * @returns The empty-state card.
 */
const AdminHomeEmptyState = ({ actions }: AdminHomeEmptyStateProps) => (
  <Flex direction="column" align="center" className="admin-home-empty">
    <AdminHomeEmptyIcon />
    <Heading as="h2" className="admin-home-empty-title">
      Your resource database is empty
    </Heading>
    <Text className="admin-home-empty-body">
      No resources have been added yet, and no submissions are waiting for
      review. Import your existing resources in bulk, or add them one at a time
      in the resource database.
    </Text>
    <Flex justify="center" className="admin-home-button-list">
      {actions.map((action) => (
        <QuickActionButton key={action.label} action={action} />
      ))}
    </Flex>
    <Text className="admin-home-empty-note">
      Staff submissions will show up in the Review Queue once they are sent.
    </Text>
  </Flex>
);

export default AdminHomeEmptyState;
