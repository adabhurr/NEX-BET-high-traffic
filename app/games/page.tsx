import { Library, type Filters } from "@/components/games/library";
import { Title } from "@/components/ui/common";
export const metadata = { title: "Games Library" };
export default async function Games({
  searchParams,
}: {
  searchParams: Promise<Filters>;
}) {
  return (
    <main className="container page">
      <Title
        title="Games Library"
        description="Browse published games and find your next favourite."
      />
      <Library filters={await searchParams} />
    </main>
  );
}
