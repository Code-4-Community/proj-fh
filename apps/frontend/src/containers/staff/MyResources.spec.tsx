import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import MyResources from './MyResources';
import apiClient from '../../api/apiClient';
import { Category, ResourceStatus } from '../../types';
import { ReviewQueueResource } from '../../components/reviewQueue/types';

/** Tests for the My Resources page, with apiClient mocked so there is no dependency on the backend. */

jest.mock('../../api/apiClient', () => ({
  __esModule: true,
  default: { getMyResources: jest.fn() },
}));

const getMyResources = jest.mocked(apiClient.getMyResources);

const HOUSING = 'Community Servings — Overnight Stay';
const FOOD_NEEDS_CHANGES = 'Fresh Start Food Network — Food Forest';
const FOOD_PENDING = 'Greater Boston Food Bank — Community Food Pantry';

/** One Housing and two Food resources, one of which needs changes. */
const ROWS: ReviewQueueResource[] = [
  { resourceId: 8, name: HOUSING, category: Category.HOUSING, status: ResourceStatus.PENDING_REVIEW, dateSubmitted: new Date() },
  { resourceId: 7, name: FOOD_NEEDS_CHANGES, category: Category.FOOD_ACCESS, status: ResourceStatus.NEEDS_CHANGES, dateSubmitted: new Date() },
  { resourceId: 6, name: FOOD_PENDING, category: Category.FOOD_ACCESS, status: ResourceStatus.PENDING_REVIEW, dateSubmitted: new Date() },
];

/** Stand-in for the staff edit page, showing which resource it was opened for. */
const EditPageStub = () => <p>Editing resource {useParams().resourceId}</p>;

/** Renders My Resources inside Chakra and a router, with the stand-in edit page. */
const renderPage = () =>
  render(
    <ChakraProvider value={defaultSystem}>
      <MemoryRouter initialEntries={['/my-resources']}>
        <Routes>
          <Route path="/my-resources" element={<MyResources />} />
          <Route path="/my-resources/:resourceId/edit" element={<EditPageStub />} />
        </Routes>
      </MemoryRouter>
    </ChakraProvider>,
  );

/** Changes a labeled filter (Category, Status or Search) the way a user would. */
const setFilter = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('MyResources', () => {
  beforeEach(() => {
    getMyResources.mockReset();
    getMyResources.mockResolvedValue(ROWS);
  });

  it('applies Category and Status together, and clearing a filter shows rows again', async () => {
    renderPage();
    await screen.findByText(FOOD_NEEDS_CHANGES);

    setFilter('Category', Category.FOOD_ACCESS);
    setFilter('Status', ResourceStatus.NEEDS_CHANGES);
    expect(screen.queryByText(FOOD_NEEDS_CHANGES)).not.toBeNull();
    expect(screen.queryByText(FOOD_PENDING)).toBeNull();
    expect(screen.queryByText(HOUSING)).toBeNull();

    setFilter('Status', '');
    expect(screen.queryByText(FOOD_PENDING)).not.toBeNull();
  });

  it('searches resource names without matching case', async () => {
    renderPage();
    await screen.findByText(FOOD_PENDING);

    setFilter('Search', 'greater BOSTON');

    expect(screen.queryByText(FOOD_PENDING)).not.toBeNull();
    expect(screen.queryByText(FOOD_NEEDS_CHANGES)).toBeNull();
  });

  it('shows the edit icon only on Needs Changes rows, linking to that resource', async () => {
    renderPage();
    await screen.findByText(FOOD_NEEDS_CHANGES);

    const editLinks = screen.getAllByRole('link', { name: /^Edit / });
    expect(editLinks).toHaveLength(1);

    fireEvent.click(editLinks[0]);
    expect(await screen.findByText('Editing resource 7')).not.toBeNull();
  });

  it("shows the empty message when the user hasn't submitted anything", async () => {
    getMyResources.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText("You haven't submitted any resources.")).not.toBeNull();
  });

  it('shows the no-matches message when the filters match nothing', async () => {
    renderPage();
    await screen.findByText(HOUSING);

    setFilter('Category', Category.HOUSING);
    setFilter('Status', ResourceStatus.NEEDS_CHANGES);

    expect(screen.queryByText('No resources match these filters.')).not.toBeNull();
  });

  it('shows an error, not an empty result, when the request fails', async () => {
    getMyResources.mockRejectedValue(new Error('Network error'));
    renderPage();

    expect((await screen.findByRole('alert')).textContent).toBe(
      "Your resources couldn't be loaded. Please try again later.",
    );
    expect(screen.queryByText("You haven't submitted any resources.")).toBeNull();
  });
});