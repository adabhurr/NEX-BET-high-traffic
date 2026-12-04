import { getSports } from "@/services/public";
import { SportsTiles } from "@/components/sports";
import { Events } from "@/components/events";
import { Panel, Title } from "@/components/ui/common";
export const metadata = { title: "Sports Arena" };
export default async function Sports() {
  return (
    <main className="container page">
      <Title
        title="Sports Arena"
        description="Choose a sport to explore its upcoming fixtures."
      />
      <SportsTiles sports={await getSports()} />
      <Panel title="Upcoming fixtures">
        <Events />
      </Panel>
    </main>
  );
}
