import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';

// The PDF library needs browser APIs that the test environment does not have.
jest.mock('react-pdftotext', () => jest.fn());
// The chart library needs ResizeObserver, which the test environment does not have.
jest.mock('recharts', () => ({}));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  // The test environment has no server for /api/summary and no crypto.randomUUID (browsers do).
  global.fetch = jest.fn().mockRejectedValue(new Error('no network in tests'));
  let n = 0;
  Object.defineProperty(global, 'crypto', { value: { randomUUID: () => `test-id-${n++}` }, configurable: true });
});

test('loads the sample dataset once, even if clicked twice', async () => {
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
  await screen.findByText(/AI wording is not available/i); // let the summary request settle
  expect(rating).toHaveTextContent('3 (4.84%)');
  expect(within(rating).getAllByRole('cell')[4]).toHaveTextContent('3');
});

test('shows a welcome state until a dataset is loaded', async () => {
  render(<App />);
  expect(screen.getByText('Welcome to DataVista')).toBeInTheDocument();
  expect(screen.queryByLabelText('Column profile')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /explore with sample data/i }));

  expect(screen.queryByText('Welcome to DataVista')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Column profile')).toBeInTheDocument();
  await screen.findByText(/AI wording is not available/i);
});

test('shows a clear error for an unsupported upload and keeps working', async () => {
  const { container } = render(<App />);
  const input = container.querySelector('input[accept=".csv,.xlsx,.xls"]') as HTMLInputElement;

  fireEvent.change(input, { target: { files: [new File(['hi'], 'notes.txt')] } });

  expect(await screen.findByRole('alert')).toHaveTextContent('"notes.txt" is not supported');

  fireEvent.change(input, { target: { files: [new File(['region,units\nNorth,5\n'], 'ok.csv')] } });
  await waitFor(() => expect(screen.getByText('1 loaded')).toBeInTheDocument());
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
