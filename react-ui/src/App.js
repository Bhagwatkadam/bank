import { useEffect, useState } from 'react';
import './App.css';
import { apiRequest } from './api';
import { formatCurrency } from './formatters';
import AccountDetailsPage from './components/AccountDetailsPage';
import Brand from './components/Brand';
import LoadingCard from './components/LoadingCard';
import LoginPage from './components/LoginPage';
import PaymentHistoryPage from './components/PaymentHistoryPage';
import UsersPage from './components/UsersPage';

function AccountCard({ account, onDetails, onHistory }) {
  const lastFour = account.accountNumber
    ? account.accountNumber.slice(-4)
    : '----';
  const owner =
    account.ownerId && typeof account.ownerId === 'object'
      ? account.ownerId.name
      : null;

  return (
    <article className="account-card">
      <div className="account-card-top">
        <div className="account-symbol" aria-hidden="true">
          {account.type === 'savings' ? 'S' : account.type === 'business' ? 'B' : 'C'}
        </div>
        <span className={`status-pill status-${account.status}`}>{account.status}</span>
      </div>
      <p className="account-type">{account.type} account</p>
      <h3 className="account-balance">
        {formatCurrency(account.balanceMinor, account.currency)}
      </h3>
      <p className="account-number">•••• {lastFour}</p>
      {owner && <p className="account-owner">Owner: {owner}</p>}
      <div className="account-actions">
        <button className="button button-secondary" onClick={() => onDetails(account)}>
          Show account details
        </button>
        <button className="button button-link" onClick={() => onHistory(account)}>
          Show history <span aria-hidden="true">→</span>
        </button>
      </div>
    </article>
  );
}

function Dashboard({ token, onLogout }) {
  const [user, setUser] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState('accounts');
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [payments, setPayments] = useState([]);
  const [booting, setBooting] = useState(true);
  const [viewBusy, setViewBusy] = useState(false);
  const [usersBusy, setUsersBusy] = useState(false);
  const [pageError, setPageError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setBooting(true);
      setPageError('');
      try {
        const [profile, accountResult] = await Promise.all([
          apiRequest('/users/me', { token }),
          apiRequest('/accounts', { token }),
        ]);
        if (!active) return;
        setUser(profile.user);
        setAccounts(accountResult.accounts);
      } catch (error) {
        if (!active) return;
        if (error.status === 401) {
          onLogout('Your session expired or is no longer valid. Please sign in again.');
        } else {
          setPageError(error.message);
        }
      } finally {
        if (active) setBooting(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [token, retry, onLogout]);

  function handleUnauthorized(error) {
    if (error.status !== 401) {
      return false;
    }
    onLogout('Your session expired or is no longer valid. Please sign in again.');
    return true;
  }

  async function openAccountDetails(account) {
    setSelectedAccount(account);
    setPage('details');
    setPageError('');
    setViewBusy(true);
    try {
      const result = await apiRequest(`/accounts/${account._id}`, { token });
      setSelectedAccount(result.account);
    } catch (error) {
      if (!handleUnauthorized(error)) {
        setPageError(error.message);
      }
    } finally {
      setViewBusy(false);
    }
  }

  async function openHistory(account) {
    setSelectedAccount(account);
    setPayments([]);
    setPage('history');
    setPageError('');
    setViewBusy(true);
    try {
      const result = await apiRequest(`/accounts/${account._id}/payments?limit=50`, {
        token,
      });
      setPayments([
        ...result.payments.map((payment) => ({ ...payment, activityType: 'transfer' })),
        ...result.adjustments.map((adjustment) => ({
          ...adjustment,
          activityType: 'adjustment',
        })),
      ].sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt)));
    } catch (error) {
      if (!handleUnauthorized(error)) {
        setPageError(error.message);
      }
    } finally {
      setViewBusy(false);
    }
  }

  async function openUsers() {
    setPage('users');
    setPageError('');
    setUsersBusy(true);
    try {
      const [userResult, accountResult] = await Promise.all([
        apiRequest('/users', { token }),
        apiRequest('/accounts', { token }),
      ]);
      setUsers(userResult.users);
      setAccounts(accountResult.accounts);
    } catch (error) {
      if (!handleUnauthorized(error)) {
        setPageError(error.message);
      }
    } finally {
      setUsersBusy(false);
    }
  }

  async function adjustBalance(account, direction, amount, description, idempotencyKey) {
    let result;
    try {
      result = await apiRequest(`/accounts/${account._id}/balance`, {
        method: 'PATCH',
        token,
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ direction, amount, description }),
      });
    } catch (error) {
      handleUnauthorized(error);
      throw error;
    }
    setAccounts((current) =>
      current.map((item) => (item._id === result.account._id ? result.account : item)),
    );
    return result;
  }

  async function deactivateUser(userId) {
    let result;
    try {
      result = await apiRequest(`/users/${userId}`, {
        method: 'DELETE',
        token,
      });
    } catch (error) {
      handleUnauthorized(error);
      throw error;
    }
    setUsers((current) =>
      current.map((item) => (item.id === result.user.id ? result.user : item)),
    );
    const closedIds = new Set(result.closedAccountIds);
    setAccounts((current) =>
      current.map((account) =>
        closedIds.has(account._id) ? { ...account, status: 'closed' } : account,
      ),
    );
    return result;
  }

  if (booting) {
    return (
      <main className="loading-screen">
        <LoadingCard label="Loading your banking dashboard…" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="loading-screen">
        <div className="loading-error">
          <Brand compact />
          <h2>We couldn’t load your account</h2>
          <p>{pageError || 'Please try again.'}</p>
          <button
            className="button button-primary"
            onClick={() => setRetry((value) => value + 1)}
          >
            Try again
          </button>
          <button className="button button-link" onClick={onLogout}>Sign out</button>
        </div>
      </main>
    );
  }

  const isStaff = ['admin', 'superAdmin'].includes(user.role);
  const activeAccounts = accounts.filter((account) => account.status === 'active').length;
  const greetingName = user.name?.split(' ')[0] || 'there';

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <Brand />
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <button
            className={`nav-item${page !== 'users' ? ' nav-item-active' : ''}`}
            onClick={() => {
              setPage('accounts');
              setPageError('');
            }}
          >
            <span className="nav-icon" aria-hidden="true">▦</span>
            Accounts
          </button>
          {isStaff && (
            <button
              className={`nav-item${page === 'users' ? ' nav-item-active' : ''}`}
              onClick={openUsers}
            >
              <span className="nav-icon" aria-hidden="true">♙</span>
              Users
            </button>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <span className="help-dot" />
            <div>
              <strong>Need assistance?</strong>
              <small>Contact your bank team</small>
            </div>
          </div>
          <div className="sidebar-profile">
            <div className="avatar">{user.name?.charAt(0)?.toUpperCase() || 'U'}</div>
            <div className="profile-copy">
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>
            <button
              className="icon-button"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              ↗
            </button>
          </div>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>
              {page === 'users'
                ? 'Users'
                : page === 'details'
                  ? 'Account details'
                  : page === 'history'
                    ? 'Payment history'
                    : 'Accounts'}
            </strong>
          </div>
          <div className="topbar-user">
            <span className="online-indicator" />
            <span>{user.name}</span>
          </div>
        </header>

        <main className="dashboard-content">
          {pageError && (
            <div className="alert alert-error page-alert" role="alert">
              <span>{pageError}</span>
              <button onClick={() => setPageError('')} aria-label="Dismiss error">×</button>
            </div>
          )}

          {page === 'accounts' && (
            <>
              <section className="welcome-row">
                <div>
                  <p className="eyebrow">YOUR FINANCIAL OVERVIEW</p>
                  <h1>Good day, {greetingName}</h1>
                  <p className="muted">Here’s what’s happening with your accounts.</p>
                </div>
                <div className="date-chip">
                  <span aria-hidden="true">◷</span>
                  {new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(new Date())}
                </div>
              </section>

              <section className="summary-grid" aria-label="Account summary">
                <article className="summary-card">
                  <div className="summary-icon summary-icon-blue" aria-hidden="true">▦</div>
                  <div>
                    <span>Total accounts</span>
                    <strong>{accounts.length}</strong>
                  </div>
                  <small>Your linked accounts</small>
                </article>
                <article className="summary-card">
                  <div className="summary-icon summary-icon-green" aria-hidden="true">✓</div>
                  <div>
                    <span>Active accounts</span>
                    <strong>{activeAccounts}</strong>
                  </div>
                  <small>Ready for everyday banking</small>
                </article>
                <article className="summary-card summary-card-member">
                  <div className="summary-icon summary-icon-violet" aria-hidden="true">✦</div>
                  <div>
                    <span>Account access</span>
                    <strong className="role-value">{user.role}</strong>
                  </div>
                  <small>Securely signed in</small>
                </article>
              </section>

              <section className="content-section account-section">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">YOUR MONEY</p>
                    <h2>My accounts</h2>
                  </div>
                  <span className="section-count">{accounts.length} accounts</span>
                </div>
                {accounts.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon" aria-hidden="true">▦</div>
                    <h3>No accounts yet</h3>
                    <p>Your accounts will appear here once they have been opened.</p>
                  </div>
                ) : (
                  <div className="account-grid">
                    {accounts.map((account) => (
                      <AccountCard
                        key={account._id}
                        account={account}
                        onDetails={openAccountDetails}
                        onHistory={openHistory}
                      />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {page === 'details' && (
            <AccountDetailsPage
              account={selectedAccount}
              busy={viewBusy}
              onBack={() => setPage('accounts')}
              onHistory={openHistory}
            />
          )}

          {page === 'history' && (
            <PaymentHistoryPage
              account={selectedAccount}
              payments={payments}
              busy={viewBusy}
              onBack={() => setPage('accounts')}
            />
          )}

          {page === 'users' && isStaff && (
            <UsersPage
              users={users}
              accounts={accounts}
              busy={usersBusy}
              currentUserId={user.id}
              isSuperAdmin={user.role === 'superAdmin'}
              onAdjustBalance={adjustBalance}
              onDeactivateUser={deactivateUser}
            />
          )}

          <footer className="page-footer">
            <span>Northstar Bank</span>
            <span>Secure banking dashboard</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

function App() {
  const [token, setToken] = useState(() => window.sessionStorage.getItem('bankToken'));
  const [authNotice, setAuthNotice] = useState('');

  function logout(notice = '') {
    window.sessionStorage.removeItem('bankToken');
    setAuthNotice(notice);
    setToken(null);
  }

  if (!token) {
    return (
      <LoginPage
        notice={authNotice}
        onAuthenticated={(newToken) => {
          setAuthNotice('');
          setToken(newToken);
        }}
      />
    );
  }

  return <Dashboard key={token} token={token} onLogout={logout} />;
}

export default App;
