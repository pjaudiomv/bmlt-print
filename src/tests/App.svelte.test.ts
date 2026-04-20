import { describe, test, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/svelte';

import App from '@/App.svelte';

describe('BMLT Print App', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve([])
        } as Response)
      )
    );
  });

  test('renders the app heading and first-step server selector', () => {
    render(App);
    expect(screen.getByRole('heading', { level: 1, name: 'BMLT Print' })).toBeInTheDocument();
    expect(screen.getByLabelText('Root Server')).toBeInTheDocument();
  });
});
