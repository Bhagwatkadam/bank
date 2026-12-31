import { render, screen } from '@testing-library/react';
import { formatCurrency } from '../formatters';
import UsersPage from './UsersPage';

const account = {
  _id: 'account-1',
  accountNumber: '700000000001',
  balanceMinor: 12500,
  currency: 'USD',
  ownerId: { name: 'Sample Customer', email: 'customer@example.test' },
  status: 'active',
  type: 'checking',
};

test('super admins can view every account and its balance controls', () => {
  render(
    <UsersPage
      users={[]}
      accounts={[account]}
      busy={false}
      isSuperAdmin
      onAdjustBalance={jest.fn()}
    />,
  );

  expect(screen.getByRole('heading', { name: /all user accounts/i })).toBeInTheDocument();
  expect(screen.getByText('Sample Customer')).toBeInTheDocument();
  expect(
    screen.getByText(formatCurrency(account.balanceMinor, account.currency)),
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /apply adjustment/i })).toBeInTheDocument();
});

test('non-super-admin staff do not see balance controls', () => {
  render(
    <UsersPage
      users={[]}
      accounts={[account]}
      busy={false}
      isSuperAdmin={false}
      onAdjustBalance={jest.fn()}
    />,
  );

  expect(screen.queryByRole('heading', { name: /all user accounts/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /apply adjustment/i })).not.toBeInTheDocument();
});

test('super admins can deactivate other users but not themselves', () => {
  const users = [
    { id: 'user-1', name: 'Customer One', email: 'one@example.test', role: 'user', status: 'active' },
    { id: 'admin-1', name: 'Current Admin', email: 'admin@example.test', role: 'superAdmin', status: 'active' },
  ];

  render(
    <UsersPage
      users={users}
      accounts={[]}
      busy={false}
      currentUserId="admin-1"
      isSuperAdmin
      onAdjustBalance={jest.fn()}
      onDeactivateUser={jest.fn()}
    />,
  );

  expect(screen.getByRole('columnheader', { name: /action/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /deactivate/i })).toBeInTheDocument();
  expect(screen.getByText('Current user')).toBeInTheDocument();
});
