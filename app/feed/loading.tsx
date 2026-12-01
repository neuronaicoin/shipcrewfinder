export default function Loading() {
  return (
    <div className="x-load" aria-busy="true" aria-label="Loading">
      {Array.from({ length: 9 }).map((_, i) => (
        <i key={i} />
      ))}
    </div>
  );
}
