/** Shown the instant a link is tapped, while the page's figures are on their way. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="motion-safe:animate-pulse">
      <div className="bg-secondary h-10 w-44 rounded-md" />
      <div className="bg-secondary mt-3 h-5 w-64 max-w-full rounded-md" />
      <div className="panel mt-8 h-24" />
      <div className="panel mt-6 h-96" />
    </div>
  );
}
