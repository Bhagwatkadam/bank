import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the bank sign-in page', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /sign in to your account/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
});
