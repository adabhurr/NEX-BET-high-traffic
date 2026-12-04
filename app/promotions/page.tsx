import { Gift } from "lucide-react";

import { getLobby } from "@/services/lobby";
import { Title, Empty } from "@/components/ui/common";
export default async function Promotions() {
  const rows = (await getLobby()).promotions;
  return (
    <main className="container page">
      <Title
        title="Promotions"
        description="Virtual-credit offers available in the arena."
      />
      <div className="feature-grid">
        {rows.map((p) => (
          <article className="panel glass" key={p.id}>
            {p.image ? (
              <img className="content-image" alt="" src={p.image} />
            ) : (
              <Gift className="gold" />
            )}
            <h2>{p.title}</h2>
            <p>{p.description}</p>
          </article>
        ))}
      </div>
      {!rows.length && <Empty>No active promotions.</Empty>}
    </main>
  );
}
