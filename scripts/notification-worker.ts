import "dotenv/config";
import { setTimeout as pause } from "node:timers/promises";
import { db } from "../lib/prisma";
import { drainBroadcasts } from "../services/notification-queue";
let running = true;
process.once("SIGTERM", () => {
  running = false;
});
process.once("SIGINT", () => {
  running = false;
});
async function main() {
  while (running) {
    try {
      if (!(await drainBroadcasts())) await pause(3000);
    } catch {
      console.error("Notification database operation will be retried.");
      await pause(5000);
    }
  }
}
main().finally(() => db.$disconnect());
