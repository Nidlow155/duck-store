import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { authApi } from './api/auth';
import { App } from './App';

const renderApp = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/store']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(authApi, 'session').mockResolvedValue(null);
});

it('starts light, switches to dark mode and remembers the choice', async () => {
  renderApp();
  await userEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));
  expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
  expect(document.documentElement.dataset.theme).toBe('dark');

  cleanup();
  renderApp();
  expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
});
