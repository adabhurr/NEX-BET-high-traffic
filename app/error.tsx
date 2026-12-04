"use client";
export default function ErrorView({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="container page">
      <h1>Unable to load this page</h1>
      <p>Please try again in a moment.</p>
      <button className="button secondary" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
