import Link from "next/link";
export function Brand({ logo }: { logo?: string | null }) {
  return (
    <Link href="/" className="brand" aria-label="NEX BET home">
      {logo ? (
        <img alt="" src={logo} />
      ) : (
        <svg viewBox="0 0 42 40" aria-hidden="true">
          <path
            fill="var(--cyan)"
            d="M3 30 12 7h8l8 17 7-17h7L30 36h-7l-8-17-6 15H1z"
          />
          <path fill="#b9fff4" d="m4 24 7-18h9l-2 4h-5L7 26z" />
        </svg>
      )}
      <span>
        NEX<span className="brand-bet">BET</span>
      </span>
    </Link>
  );
}
