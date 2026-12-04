import Link from "next/link";
export default function Missing() {
  return (
    <main className="container page">
      <h1>Page not found</h1>
      <p>This page or listing is unavailable.</p>
      <Link className="button primary" href="/">
        Back to the arena
      </Link>
    </main>
  );
}
