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
  vi.spyOn(duckApi, 'create').mockResolvedValue(ducks[0]!);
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
  await screen.findByText('Yellow');
  await waitFor(() => expect(client.getQueryData(['session'])).toBeDefined());
  return userEvent.setup();
}

it('lists ducks in the order the API returns them', async () => {
  await renderPage();
  const rows = screen.getAllByRole('row').map((row) => row.textContent);
  expect(rows.at(-2)).toContain('6YellowXLarge$25.005,000');
  expect(rows.at(-1)).toContain('1RedLarge$20.001,800');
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

it('edits only price and quantity, and sends only what changed', async () => {
  const user = await renderPage();
  await user.click(screen.getByRole('button', { name: 'Edit duck 1' }));

  expect(screen.getByLabelText('Color')).toHaveAttribute('readonly');
  expect(screen.getByLabelText('Size')).toHaveAttribute('readonly');
  await user.clear(screen.getByLabelText('Price (USD)'));
  await user.type(screen.getByLabelText('Price (USD)'), '21');
  await user.click(screen.getByRole('button', { name: 'Save Changes' }));

  await waitFor(() => expect(duckApi.update).toHaveBeenCalledWith(1, { price: 21 }));
});

it('keeps the form open and shows the error when saving fails', async () => {
  vi.mocked(duckApi.update).mockRejectedValue(new Error('Another duck already has this price'));
  const user = await renderPage();
  await user.click(screen.getByRole('button', { name: 'Edit duck 1' }));
  await user.type(screen.getByLabelText('Quantity'), '0');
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
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add Duck' }));
  expect(await screen.findByText('Select a color', { selector: '.ant-form-item-explain-error' })).toBeInTheDocument();
  expect(await audit()).toEqual([]);
});
