import { formatCurrency, formatDate } from '../formatters';
import LoadingCard from './LoadingCard';

function DetailItem({ label, value }) {
  return (
    <div className="detail-item">
      <span>{label}</span>
      <strong>{value || '—'}</strong>
    </div>
  );
}

function AccountDetailsPage({ account, busy, onBack, onHistory }) {
  if (busy) {
    return <LoadingCard label="Loading account details…" />;
  }
  if (!account) return null;

  const owner =
    account.ownerId && typeof account.ownerId === 'object'
      ? account.ownerId
      : null;

  return (
    <section className="content-section">
      <button className="back-button" onClick={onBack}>
        <span aria-hidden="true">←</span> Back to accounts
      </button>
      <div className="section-heading">
        <div>
          <p className="eyebrow">ACCOUNT DETAILS</p>
          <h2>{account.type} account</h2>
        </div>
        <button className="button button-primary" onClick={() => onHistory(account)}>
          View account activity
        </button>
      </div>
      <div className="detail-balance-card">
        <span>Available balance</span>
        <strong>{formatCurrency(account.balanceMinor, account.currency)}</strong>
        <small>Account ending in {account.accountNumber?.slice(-4) || '----'}</small>
      </div>
      <div className="detail-grid">
        <DetailItem label="Account number" value={account.accountNumber} />
        <DetailItem label="Account type" value={account.type} />
        <DetailItem label="Currency" value={account.currency} />
        <DetailItem label="Status" value={account.status} />
        <DetailItem label="Opened" value={formatDate(account.createdAt)} />
        <DetailItem label="Account ID" value={account._id} />
        <DetailItem label="Account holder" value={owner?.name || 'You'} />
        <DetailItem label="Email" value={owner?.email || '—'} />
      </div>
    </section>
  );
}

export default AccountDetailsPage;
