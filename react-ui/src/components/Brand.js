function Brand({ compact = false }) {
  return (
    <div className={`brand${compact ? ' brand-compact' : ''}`}>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none">
          <path d="M5 15.5 20 7l15 8.5v2H5v-2Z" />
          <path d="M8 19v11m8-11v11m8-11v11m8-11v11M5 33h30" />
        </svg>
      </span>
      <span>Northstar <strong>Bank</strong></span>
    </div>
  );
}

export default Brand;
