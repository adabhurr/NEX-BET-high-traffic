import { db } from "@/lib/prisma";
import { pageNumber } from "@/lib/domain.mjs";
import { Pages, Empty, Badge } from "@/components/ui/common";
type Filters = {
  q?: string;
  direction?: string;
  page?: string;
  userId?: string;
};
export async function Ledger({
  userId,
  filters,
  base,
}: {
  userId?: string;
  filters: Filters;
  base: string;
}) {
  const term = filters.q?.trim().slice(0, 120);

  const where = {
    ...(userId ? { wallet: { userId } } : {}),
    ...(filters.direction === "credit"
      ? { amount: { gt: 0 } }
      : filters.direction === "debit"
        ? { amount: { lt: 0 } }
        : {}),
    ...(term
      ? {
          OR: [
            { reference: { contains: term, mode: "insensitive" as const } },
            { reason: { contains: term, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const total = await db.walletTransaction.count({ where }),
    take = 20,
    page = Math.min(
      pageNumber(filters.page),
      Math.max(1, Math.ceil(total / take)),
    );

  const rows = await db.walletTransaction.findMany({
    where,
    take,
    skip: (page - 1) * take,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  return (
    <>
      <form className="toolbar" action={base}>
        <input
          name="q"
          defaultValue={term}
          placeholder="Search reason or reference"
          aria-label="Search ledger"
        />
        <select
          name="direction"
          aria-label="Transaction direction"
          defaultValue={filters.direction}
        >
          <option value="">All transactions</option>
          <option value="credit">Credits</option>
          <option value="debit">Debits</option>
        </select>
        {filters.userId && (
          <input type="hidden" name="userId" value={filters.userId} />
        )}
        <button className="button secondary">Filter</button>
      </form>

      {rows.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Transaction",
                  "Amount",
                  "Balance after",
                  "Reference",
                  "Time (UTC)",
                ].map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Badge>{r.type}</Badge>
                    <p>{r.reason}</p>
                  </td>
                  <td className={r.amount > 0 ? "accent" : "failure"}>
                    {r.amount > 0 ? "+" : ""}
                    {r.amount.toLocaleString()}
                  </td>
                  <td>{r.balanceAfter.toLocaleString()}</td>
                  <td className="mono">{r.reference}</td>
                  <td>
                    {r.createdAt.toISOString().slice(0, 19).replace("T", " ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>No matching transactions.</Empty>
      )}
      <Pages
        base={base}
        page={page}
        take={take}
        total={total}
        filters={filters}
      />
    </>
  );
}
