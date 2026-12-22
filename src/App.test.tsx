import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';

// The PDF library needs browser APIs that the test environment does not have.
jest.mock('react-pdftotext', () => jest.fn());
// The chart library needs ResizeObserver, which the test environment does not have.
jest.mock('recharts', () => ({}));

beforeEach(() => localStorage.clear());

test('loads the sample dataset once, even if clicked twice', () => {
  render(<App />);
  const button = screen.getByRole('button', { name: /try sample dataset/i });

  fireEvent.click(button);
  fireEvent.click(button);

  expect(screen.getByText('1 loaded')).toBeInTheDocument();
  expect(screen.getByText('Showing 25 of 62 rows')).toBeInTheDocument();

  // The summary appears straight away from calculated facts, even with no AI service available.
  expect(screen.getByLabelText('Auto summary')).toHaveTextContent('The data has 62 rows and 7 columns');

  // The column profile ignores blank cells instead of treating them as zero.
  const rating = within(screen.getByLabelText('Column profile')).getByRole('row', { name: /^rating/ });
  expect(rating).toHaveTextContent('number');
  expect(rating).toHaveTextContent('3 (4.84%)');
  expect(within(rating).getAllByRole('cell')[4]).toHaveTextContent('3');
});
