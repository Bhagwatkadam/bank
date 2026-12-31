import { useRef, useState } from 'react';
import { formatCurrency, formatDate } from '../formatters';
import LoadingCard from './LoadingCard';

function BalanceAdjustmentForm({ account, onAdjustBalance }) {
  const idempotencyKey = useRef(null);
  const [direction, setDirection] = useState('credit');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');

    const formattedAmount = formatCurrency(
      Math.round(Number(amount) * 100),
      account.currency,
    );
    const action = direction === 'credit' ? 'Add' : 'Debit';
    if (
      !window.confirm(
        `${action} ${formattedAmount} ${direction === 'credit' ? 'to' : 'from'} account ending in ${account.accountNumber.slice(-4)}?`,
      )
    ) {
      return;
    }

    setBusy(true);
    try {
      if (!idempotencyKey.current) {
        idempotencyKey.current = `balance-${window.crypto.randomUUID()}`;
      }
      await onAdjustBalance(
        account,
        direction,
        Number(amount),
        description,
        idempotencyKey.current,
      );
      idempotencyKey.current = null;
      setAmount('');
      setDescription('');
      setMessage(`Balance ${direction === 'credit' ? 'credited' : 'debited'} successfully.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="balance-adjustment-form" onSubmit={handleSubmit}>
      <label className="field">
        <span>Action</span>
        <select
          value={direction}
          disabled={busy}
          onChange={(event) => {
            idempotencyKey.current = null;
            setDirection(event.target.value);
          }}
        >
          <option value="credit">Add funds</option>
          <option value="debit">Debit funds</option>
        </select>
      </label>
      <label className="field">
        <span>Amount ({account.currency})</span>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          disabled={busy}
          onChange={(event) => {
            idempotencyKey.current = null;
            setAmount(event.target.value);
          }}
          required
        />
      </label>
      <label className="field">
        <span>Reason (required)</span>
        <input
          type="text"
          maxLength="500"
          value={description}
          disabled={busy}
          onChange={(event) => {
            idempotencyKey.current = null;
            setDescription(event.target.value);
          }}
          placeholder="Describe this adjustment"
          required
        />
      </label>
      <button className="button button-primary" type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Apply adjustment'}
      </button>
      {message && <p className="adjustment-success" role="status">{message}</p>}
      {error && <p className="adjustment-error" role="alert">{error}</p>}
    </form>
  );
}

function UserAction({ user, isCurrentUser, onDeactivateUser }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function deactivate() {
    if (
      !window.confirm(
        `Deactivate ${user.name}? They will lose sign-in access, their accounts will be closed, and all history will be preserved.`,
      )
    ) {
      return;
    }

    setBusy(true);
    setError('');
    try {
      await onDeactivateUser(user.id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  if (isCurrentUser) {
    return <span className="muted">Current user</span>;
  }
  if (user.status !== 'active') {
    return <span className="muted">Inactive</span>;
  }

  return (
    <div className="user-action">
      <button
        className="button button-danger"
        type="button"
        onClick={deactivate}
        disabled={busy}
      >
        {busy ? 'Deactivating…' : 'Deactivate'}
      </button>
      {error && <small className="adjustment-error" role="alert">{error}</small>}
    </div>
  );
}

function UsersPage({
  users,
  accounts,
  busy,
  currentUserId,
  isSuperAdmin,
  onAdjustBalance,
  onDeactivateUser,
}) {
  return (
    <>
      <section className="content-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">BANK DIRECTORY</p>
            <h2>Users</h2>
            <p className="muted">Customer and staff accounts</p>
          </div>
        </div>
        {busy ? (
          <LoadingCard label="Loading users…" />
        ) : users.length === 0 ? (
          <div className="empty-state">
            <h3>No users found</h3>
            <p>Users will appear here when they register.</p>
          </div>
        ) : (
          <div className="history-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Joined</th>
                  {isSuperAdmin && <th scope="col">Action</th>}
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td><strong>{user.name}</strong></td>
                    <td>{user.email}</td>
                    <td><span className="role-pill">{user.role}</span></td>
                    <td><span className={`status-pill status-${user.status}`}>{user.status}</span></td>
                    <td>{formatDate(user.createdAt)}</td>
                    {isSuperAdmin && (
                      <td>
                        <UserAction
                          user={user}
                          isCurrentUser={user.id === currentUserId}
                          onDeactivateUser={onDeactivateUser}
                        />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isSuperAdmin && (
        <section className="content-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">ACCOUNT OVERSIGHT</p>
              <h2>All user accounts</h2>
              <p className="muted">Review accounts and record audited balance adjustments.</p>
            </div>
          </div>
          {busy ? (
            <LoadingCard label="Loading accounts…" />
          ) : accounts.length === 0 ? (
            <div className="empty-state">
              <h3>No accounts found</h3>
              <p>Customer accounts will appear here when they are opened.</p>
            </div>
          ) : (
            <div className="history-table-wrap">
              <table className="data-table account-management-table">
                <thead>
                  <tr>
                    <th scope="col">Owner</th>
                    <th scope="col">Account</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="align-right">Balance</th>
                    <th scope="col">Balance adjustment</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account) => {
                    const owner =
                      account.ownerId && typeof account.ownerId === 'object'
                        ? account.ownerId
                        : null;
                    return (
                      <tr key={account._id}>
                        <td>
                          <strong>{owner?.name || 'Unknown owner'}</strong>
                          <small className="table-subtext">{owner?.email || '—'}</small>
                        </td>
                        <td>
                          <strong>{account.type} ···· {account.accountNumber.slice(-4)}</strong>
                          <small className="table-subtext">{account.currency}</small>
                        </td>
                        <td>
                          <span className={`status-pill status-${account.status}`}>
                            {account.status}
                          </span>
                        </td>
                        <td className="align-right">
                          <strong>{formatCurrency(account.balanceMinor, account.currency)}</strong>
                        </td>
                        <td>
                          {account.status === 'active' ? (
                            <BalanceAdjustmentForm
                              account={account}
                              onAdjustBalance={onAdjustBalance}
                            />
                          ) : (
                            <span className="muted">Only active accounts can be adjusted.</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  );
}

export default UsersPage;
