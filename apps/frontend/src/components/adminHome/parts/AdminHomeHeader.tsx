import { Flex, Heading, Text } from '@chakra-ui/react';
import { AdminHomeHeaderProps } from '../types';

/**
 * Page header: "Welcome back," with the admin's name, and the subtitle beneath it.
 * The subtitle is a prop because the filled and empty layouts use different text.
 *
 * @param props - The admin's name and the subtitle text.
 * @returns The page header.
 */
const AdminHomeHeader = ({ adminName, subtitle }: AdminHomeHeaderProps) => (
  <Flex direction="column" className="admin-home-heading">
    <Heading as="h1" className="admin-home-title">
      Welcome back, {adminName}
    </Heading>
    <Text className="admin-home-subtitle">{subtitle}</Text>
  </Flex>
);

export default AdminHomeHeader;
