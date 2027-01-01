import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App, ConfigProvider } from 'antd';
import axe from 'axe-core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { authApi, type User } from '../api/auth';
import { duckApi, type Duck } from '../api/ducks';
import { WarehousePage } from './WarehousePage';

const ducks: Duck[] = [
  { id: 6, color: 'Yellow', size: 'XLarge', price: 25, quantity: 5000 },
  { id: 1, color: 'Red', size: 'Large', price: 20, quantity: 1800 },
];

const admin: User = { id: 1, username: 'admin', role: 'admin' };
const staff: User = { id: 2, username: 'staff', role: 'staff' };

beforeEach(() => {
  vi.spyOn(authApi, 'session').mockResolvedValue(admin);
  vi.spyOn(duckApi, 'list').mockResolvedValue(ducks);
  vi.spyOn(duckApi, 'create').mockResolvedValue({ result: ducks[0]!, created: true });
  vi.spyOn(duckApi, 'update').mockResolvedValue(ducks[1]!);
  vi.spyOn(duckApi, 'remove').mockResolvedValue();
});
afterEach(() => vi.restoreAllMocks());

async function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      {/* jsdom never finishes animations, which would leave closed dialogs in the page. */}
      <ConfigProvider theme={{ token: { motion: false } }}>
        <App>
          <WarehousePage />
        </App>
      </ConfigProvider>
    </QueryClientProvider>,
  );
  await screen.findAllByText('Yellow');
  await waitFor(() => expect(client.getQueryData(['session'])).toBeDefined());
  return userEvent.setup();
}

/** Finds a form field. The table's sortable headings have the same names. */
const field = (label: string) => within(screen.getByRole('dialog')).getByLabelText(label);

it('lists ducks by quantity, highest first', async () => {
  await renderPage();
  const rows = screen.getAllByRole('row').map((row) => row.textContent);
  expect(rows.at(-2)).toContain('6YellowXLarge$25.005,000');
  expect(rows.at(-1)).toContain('1RedLarge$20.001,800');
});

it('sorts by the column that is clicked, with sizes in order of size', async () => {
  const sizes = ['Medium', 'XSmall', 'XLarge', 'Small', 'Large'] as const;
  vi.mocked(duckApi.list).mockResolvedValue(
    sizes.map((size, i) => ({ id: i + 1, color: 'Yellow', size, price: 10, quantity: 10 - i })),
  );
  const user = await renderPage();
  const shownSizes = () =>
    screen.getAllByText(/^(XLarge|Large|Medium|Small|XSmall)$/).map((cell) => cell.textContent);

  await user.click(screen.getByRole('columnheader', { name: 'Size' }));
  expect(shownSizes()).toEqual(['XSmall', 'Small', 'Medium', 'Large', 'XLarge']);
  await user.click(screen.getByRole('columnheader', { name: 'Size' }));
  expect(shownSizes()).toEqual(['XLarge', 'Large', 'Medium', 'Small', 'XSmall']);
});

it('adds a duck', async () => {
  const user = await renderPage();
  await user.click(screen.getByRole('button', { name: 'Add Duck' }));

  const form = within(screen.getByRole('dialog', { name: 'Add Duck' }));
  await user.click(form.getByLabelText('Color'));
  await user.click(await screen.findByTitle('Green'));
  await user.click(form.getByLabelText('Size'));
  await user.click(await screen.findByTitle('Small'));
  await user.type(form.getByLabelText('Price (USD)'), '9.5');
  await user.type(form.getByLabelText('Quantity'), '30');
  await user.click(form.getByRole('button', { name: 'Add Duck' }));

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(vi.mocked(duckApi.create).mock.calls[0]![0]).toEqual({
    color: 'Green',
    size: 'Small',
    price: 9.5,
    quantity: 30,
  });
});

it('says when adding increased the quantity of an existing duck', async () => {
  vi.mocked(duckApi.create).mockResolvedValue({ result: ducks[1]!, created: false });
  const user = await renderPage();
  await user.click(screen.getByRole('button', { name: 'Add Duck' }));

  const form = within(screen.getByRole('dialog', { name: 'Add Duck' }));
  await user.click(form.getByLabelText('Color'));
  await user.click(await screen.findByTitle('Red'));
  await user.click(form.getByLabelText('Size'));
  await user.click(await screen.findByTitle('Large'));
  await user.type(form.getByLabelText('Price (USD)'), '20');
  await user.type(form.getByLabelText('Quantity'), '50');
  await user.click(form.getByRole('button', { name: 'Add Duck' }));

  expect(
    await screen.findByText('Added 50 to existing duck 1. Its quantity is now 1,800'),
  ).toBeInTheDocument();
});

it.each([
  ['Price (USD)', '-5', 'Enter a price from 0.01 to 99,999.99'],
  ['Price (USD)', '0', 'Enter a price from 0.01 to 99,999.99'],
  ['Price (USD)', '100000', 'Enter a price from 0.01 to 99,999.99'],
  ['Price (USD)', '1.999', 'Use at most 2 decimal places'],
  ['Quantity', '-5', 'Enter a whole number from 0 to 1,000,000'],
  ['Quantity', '1.5', 'Enter a whole number from 0 to 1,000,000'],
  ['Quantity', '1000001', 'Enter a whole number from 0 to 1,000,000'],
])('rejects a %s of %s without changing it', async (label, value, message) => {
  const user = await renderPage();
  await user.click(screen.getByRole('button', { name: 'Edit duck 1' }));
  const input = field(label);
  await user.clear(input);
  await user.type(input, value);
  await user.click(screen.getByRole('button', { name: 'Save Changes' }));

  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(input).toHaveValue(value);
  expect(duckApi.update).not.toHaveBeenCalled();
});

it('enables Add Duck only once every required field is filled in', async () => {
  const user = await renderPage();
  await user.click(screen.getByRole('button', { name: 'Add Duck' }));
  const form = within(screen.getByRole('dialog', { name: 'Add Duck' }));
  const submit = form.getByRole('button', { name: 'Add Duck' });

  expect(submit).toBeDisabled();
  await user.click(form.getByLabelText('Color'));
  await user.click(await screen.findByTitle('Green'));
  await user.click(form.getByLabelText('Size'));
  await user.click(await screen.findByTitle('Small'));
  await user.type(form.getByLabelText('Price (USD)'), '9.5');
  expect(submit).toBeDisabled();
  await user.type(form.getByLabelText('Quantity'), '30');
  expect(submit).toBeEnabled();
});

it('disables Save Changes while a field is empty, but accepts a quantity of 0', async () => {
  const user = await renderPage();
  await user.click(screen.getByRole('button', { name: 'Edit duck 1' }));
  const submit = screen.getByRole('button', { name: 'Save Changes' });

  expect(submit).toBeEnabled();
  await user.clear(field('Quantity'));
  expect(submit).toBeDisabled();
  await user.type(field('Quantity'), '0');
  expect(submit).toBeEnabled();
});

it('limits how much can be typed', async () => {
  const user = await renderPage();
  await user.click(screen.getByRole('button', { name: 'Add Duck' }));
  for (const label of ['Price (USD)', 'Quantity']) {
    await user.type(field(label), '9'.repeat(40));
    expect(field(label)).toHaveValue('9'.repeat(12));
  }
});

it('edits only price and quantity, and sends only what changed', async () => {
  const user = await renderPage();
  await user.click(screen.getByRole('button', { name: 'Edit duck 1' }));

  expect(field('Color')).toHaveAttribute('readonly');
  expect(field('Size')).toHaveAttribute('readonly');
  await user.clear(field('Price (USD)'));
  await user.type(field('Price (USD)'), '21');
  await user.click(screen.getByRole('button', { name: 'Save Changes' }));

  await waitFor(() => expect(duckApi.update).toHaveBeenCalledWith(1, { price: 21 }));
});

it('keeps the form open and shows the error when saving fails', async () => {
  vi.mocked(duckApi.update).mockRejectedValue(new Error('Another duck already has this price'));
  const user = await renderPage();
  await user.click(screen.getByRole('button', { name: 'Edit duck 1' }));
  await user.type(field('Quantity'), '0');
  await user.click(screen.getByRole('button', { name: 'Save Changes' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Another duck already has this price');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

it('deletes a duck only after confirmation', async () => {
  const user = await renderPage();

  await user.click(screen.getByRole('button', { name: 'Delete duck 1' }));
  await user.click(await screen.findByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(duckApi.remove).not.toHaveBeenCalled();

  await user.click(screen.getByRole('button', { name: 'Delete duck 1' }));
  await user.click(await screen.findByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(vi.mocked(duckApi.remove).mock.calls[0]![0]).toBe(1));
});

it('asks a logged-out user to log in, then continues', async () => {
  vi.mocked(authApi.session).mockResolvedValue(null);
  vi.spyOn(authApi, 'logIn').mockResolvedValue(staff);
  const user = await renderPage();

  await user.click(screen.getByRole('button', { name: 'Edit duck 1' }));
  const login = within(screen.getByRole('dialog', { name: 'Log In' }));
  await user.type(login.getByLabelText('Username'), 'staff');
  await user.type(login.getByLabelText('Password'), 'secret');
  await user.click(login.getByRole('button', { name: 'Log In' }));

  expect(await screen.findByRole('dialog', { name: 'Edit Duck' })).toBeInTheDocument();
});

it('does not offer Delete to staff', async () => {
  vi.mocked(authApi.session).mockResolvedValue(staff);
  await renderPage();
  expect(screen.getByRole('button', { name: 'Edit duck 1' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Delete/ })).not.toBeInTheDocument();
});

it('returns focus to the button that opened the form', async () => {
  const user = await renderPage();
  const edit = screen.getByRole('button', { name: 'Edit duck 1' });
  await user.click(edit);
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(edit).toHaveFocus());
});

it('has no accessibility violations that axe can detect', async () => {
  // jsdom does not lay out the page, so it cannot measure color contrast.
  const audit = async () =>
    (await axe.run(document.body, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } }))
      .violations;
  const user = await renderPage();
  expect(await audit()).toEqual([]);

  await user.click(screen.getByRole('button', { name: 'Add Duck' }));
  await user.type(field('Price (USD)'), '-5');
  await user.tab();
  expect(await screen.findByText(/^Enter a price from/)).toBeInTheDocument();
  expect(await audit()).toEqual([]);
});
