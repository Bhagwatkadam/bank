function LoadingCard({ label }) {
  return (
    <div className="loading-card" role="status">
      <span className="spinner" />
      {label}
    </div>
  );
}

export default LoadingCard;
