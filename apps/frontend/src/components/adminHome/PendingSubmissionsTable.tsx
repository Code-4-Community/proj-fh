import { Flex, Heading, Table } from '@chakra-ui/react';
import PendingSubmissionRow from './parts/PendingSubmissionRow';
import { PendingSubmissionsTableProps } from './types';

/**
 * The table's fixed columns, in display order: each header label and the
 * class that sets its width.
 */
const COLUMNS = [
  { label: 'Resource Name', className: 'admin-home-col-name' },
  { label: 'Category', className: 'admin-home-col-category' },
  { label: 'Date Submitted', className: 'admin-home-col-date' },
  { label: 'Status', className: 'admin-home-col-status' },
];

/**
 * The Pending submissions panel: a title above a table with one row per
 * submission, or a message when nothing is pending. The columns are fixed, so
 * the headers are defined here; the rows come in as props. `unstyled` leaves
 * styling to adminHome.css.
 *
 * @param props - The submissions to render, in order.
 * @returns The Pending submissions panel.
 */
const PendingSubmissionsTable = ({
  submissions,
}: PendingSubmissionsTableProps) => (
  <Flex direction="column" className="admin-home-panel admin-home-table-panel">
    <Heading
      as="h2"
      className="admin-home-panel-title admin-home-table-panel-title"
    >
      Pending submissions
    </Heading>
    <Table.Root unstyled className="admin-home-table">
      <Table.ColumnGroup>
        {COLUMNS.map(({ label, className }) => (
          <Table.Column key={label} className={className} />
        ))}
      </Table.ColumnGroup>
      <Table.Header>
        <Table.Row>
          {COLUMNS.map(({ label }) => (
            <Table.ColumnHeader
              key={label}
              className="admin-home-table-column-header"
            >
              {label}
            </Table.ColumnHeader>
          ))}
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {submissions.length > 0 ? (
          submissions.map((submission) => (
            <PendingSubmissionRow
              key={submission.resourceId}
              submission={submission}
            />
          ))
        ) : (
          <Table.Row>
            <Table.Cell
              colSpan={COLUMNS.length}
              className="admin-home-table-empty"
            >
              No submissions are waiting for review.
            </Table.Cell>
          </Table.Row>
        )}
      </Table.Body>
    </Table.Root>
  </Flex>
);

export default PendingSubmissionsTable;
