function SkeletonBlocks() {
  return (
    <div className="ops-desk" aria-busy="true" aria-live="polite">
      <div className="ops-head">
        <div>
          <div className="ops-skeleton ops-skeleton-title" />
          <div className="ops-skeleton ops-skeleton-sub" />
        </div>
      </div>
      <div className="ops-grid">
        {[0, 1, 2, 3].map((i) => (
          <div className="ops-stat" key={i}>
            <div className="ops-skeleton ops-skeleton-line" />
            <div className="ops-skeleton ops-skeleton-value" />
            <div className="ops-skeleton ops-skeleton-line ops-skeleton-short" />
          </div>
        ))}
      </div>
      <div className="ops-card mt-3">
        <div className="ops-skeleton ops-skeleton-line ops-skeleton-short" />
        <div className="ops-skeleton ops-skeleton-block" />
        <div className="ops-skeleton ops-skeleton-block" />
        <div className="ops-skeleton ops-skeleton-block" />
      </div>
    </div>
  );
}

/** Page-level loading UI rendered inside the mounted OpsShell. */
export function OpsPageSkeleton() {
  return <SkeletonBlocks />;
}

/** Initial auth/layout loading UI before the shell is available. */
export function OpsFullSkeleton() {
  return (
    <div className="ops-shell">
      <div className="ops-main">
        <SkeletonBlocks />
      </div>
    </div>
  );
}

export default OpsPageSkeleton;
