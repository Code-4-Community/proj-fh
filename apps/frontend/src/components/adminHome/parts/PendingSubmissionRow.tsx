import { Badge, Table } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { formatDate } from '../../../utils/formatDate';
import { CATEGORY_LABEL } from '../../reviewQueue/types';
import ResourceStatusBadge from '../../statusBadge/ResourceStatusBadge';
import { CATEGORY_CHIP_TONE, PendingSubmissionRowProps } from '../types';

/**
 * One row of the Pending submissions table: name, category, submission date,
 * and status. The whole row is clickable (and opens with Enter) and leads to the
 * resource's edit page, the same target the Review Queue rows use.
 *
 * @param props - The submission to display.
 * @returns The table row.
 */
const PendingSubmissionRow = ({ submission }: PendingSubmissionRowProps) => {
  const { resourceId, name, category, dateSubmitted, status } = submission;
  const navigate = useNavigate();

  const openResource = () => navigate(`/resources/${resourceId}/edit`);

  return (
    <Table.Row
      className="admin-home-table-row"
      tabIndex={0}
      onClick={openResource}
      onKeyDown={(event) => {
        if (event.key === 'Enter') openResource();
      }}
    >
      <Table.Cell className="admin-home-table-cell">{name}</Table.Cell>
      <Table.Cell className="admin-home-table-cell">
        <Badge
          unstyled
          className={`admin-home-category admin-home-category-${CATEGORY_CHIP_TONE[category]}`}
        >
          {CATEGORY_LABEL[category]}
        </Badge>
      </Table.Cell>
      <Table.Cell className="admin-home-table-cell">
        {formatDate(dateSubmitted)}
      </Table.Cell>
      <Table.Cell className="admin-home-table-cell">
        <ResourceStatusBadge status={status} />
      </Table.Cell>
    </Table.Row>
  );
};

export default PendingSubmissionRow;
