import { apiRequest } from './api';

const originalFetch = global.fetch;

afterEach(() => {
  if (originalFetch) {
    global.fetch = originalFetch;
  } else {
    delete global.fetch;
  }
});

test('public login requests never send an authorization token', async () => {
  const fetchMock = jest.fn().mockResolvedValue({
    ok: true,
    text: async () => JSON.stringify({ token: 'new-token' }),
  });
  global.fetch = fetchMock;

  await apiRequest('/auth/login', {
    method: 'POST',
    token: 'stale-token',
    body: JSON.stringify({ email: 'alex@example.com', password: 'long-password' }),
  });

  expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
});
