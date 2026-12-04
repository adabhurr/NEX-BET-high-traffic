import { requireUser } from "@/lib/permissions";
import { Ledger } from "@/components/dashboard/ledger";
import { Title, Panel } from "@/components/ui/common";
import { Wallet } from "lucide-react";
export default async function WalletPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; direction?: string }>;
}) {
  const u = await requireUser();
  return (
    <>
      <Title
        title="Virtual Wallet"
        description="Your credits, rewards and transaction history."
      />
      <div className="wallet-card">
        <Wallet />
        <span>Available balance</span>
        <strong>
          {u.wallet?.balance.toLocaleString() ?? "0"} <small>credits</small>
        </strong>
        <p>Non-transferable · No cash value</p>
      </div>
      <Panel title="Transactions">
        <Ledger filters={await searchParams} userId={u.id} base="/wallet" />
      </Panel>
    </>
  );
}
