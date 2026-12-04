import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Trophy } from "lucide-react";
export function SportsTiles({
  sports,
}: {
  sports: { id: string; name: string; slug: string; image: string | null }[];
}) {
  return (
    <div className="sport-grid">
      {sports.map((s) => (
        <Link className="sport-tile" key={s.id} href={"/sports/" + s.slug}>
          {s.image ? (
            <Image
              src={s.image}
              fill
              alt=""
              sizes="(max-width: 650px) 45vw, 20vw"
              unoptimized={!s.image.startsWith("/")}
            />
          ) : (
            <Trophy className="sport-fallback" />
          )}
          <span className="sport-caption">
            {s.name}
            <ChevronRight size={16} />
          </span>
        </Link>
      ))}
    </div>
  );
}
