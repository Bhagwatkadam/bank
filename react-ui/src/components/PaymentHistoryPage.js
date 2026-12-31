import { formatCurrency, formatDate } from '../formatters';
import LoadingCard from './LoadingCard';

function PaymentHistoryPage({ account, payments, busy, onBack }) {
  return (
    <section className="content-section">
      <button className="back-button" onClick={onBack}>
        <span aria-hidden="true">←</span> Back to accounts
      </button>
      <div className="section-heading">
        <div>
          <p className="eyebrow">ACCOUNT ACTIVITY</p>
          <h2>Account activity</h2>
          <p className="muted">
            {account?.type} · ending in {account?.accountNumber?.slice(-4) || '----'}
          </p>
        </div>
      </div>
      {busy ? (
        <LoadingCard label="Loading payment history…" />
      ) : payments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">↗</div>
          <h3>No account activity yet</h3>
          <p>Transfers and balance adjustments for this account will appear here.</p>
        </div>
      ) : (
        <div className="history-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Payment</th>
                <th scope="col">Reference</th>
                <th scope="col">Date</th>
                <th scope="col">Status</th>
                <th scope="col" className="align-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => {
                const isAdjustment = payment.activityType === 'adjustment';
                const outgoing = isAdjustment
                  ? payment.direction === 'debit'
                  : payment.fromAccountId?._id === account?._id;
                const title = isAdjustment
                  ? `Admin ${payment.direction}`
                  : outgoing
                    ? 'Transfer sent'
                    : 'Transfer received';
                return (
                  <tr key={payment._id}>
                    <td>
                      <div className="payment-name">
                        <span className={`payment-direction ${outgoing ? 'outgoing' : 'incoming'}`}>
                          {outgoing ? '↑' : '↓'}
                        </span>
                        <span>
                          <strong>{title}</strong>
                          <small>
                            {payment.description || payment.type}
                            {isAdjustment && payment.initiatedBy?.name
                              ? ` · by ${payment.initiatedBy.name}`
                              : ''}
                            {isAdjustment
                              ? ` · ${formatCurrency(payment.balanceBeforeMinor, payment.currency)} → ${formatCurrency(payment.balanceAfterMinor, payment.currency)}`
                              : ''}
                          </small>
                        </span>
                      </div>
                    </td>
                    <td className="reference-cell">{payment.reference}</td>
                    <td>{formatDate(payment.createdAt)}</td>
                    <td>
                      <span className={`status-pill status-${payment.status || 'completed'}`}>
                        {payment.status || 'completed'}
                      </span>
                    </td>
                    <td className={`align-right amount-cell ${outgoing ? 'amount-out' : 'amount-in'}`}>
                      {outgoing ? '−' : '+'}{formatCurrency(payment.amountMinor, payment.currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default PaymentHistoryPage;
