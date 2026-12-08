export default function Loading() {
  return (
    <div className="wrap page" aria-live="polite" aria-busy="true">
      <div className="kito-inline-loader">
        <img src="/brand/kito.webp" alt="" width={44} height={44} />
        <p>Preparando peças…</p>
      </div>
      <div className="loading-grid">
        {[1, 2, 3, 4].map((n) => (
          <i key={n} />
        ))}
      </div>
    </div>
  );
}
