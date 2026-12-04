import "dotenv/config";
import { db } from "../lib/prisma";
import { sports, categories, hero, faqs } from "../lib/defaults";
async function main() {
  await db.$transaction(async (tx) => {
    await tx.websiteSettings.upsert({
      where: { id: "site" },
      create: { id: "site" },
      update: {},
    });

    for (const name of categories)
      await tx.gameCategory.upsert({
        where: { name },
        create: { name },
        update: {},
      });

    for (const [order, name] of sports.entries()) {
      const slug = name.toLowerCase();

      await tx.sport.upsert({
        where: { slug },
        update: {},
        create: { name, slug, order, image: "/art/" + slug + ".jpg" },
      });
    }

    await tx.banner.upsert({
      where: { id: "launch" },
      update: {},
      create: { id: "launch", ...hero, published: true },
    });

    for (const [order, [title, body]] of faqs.entries())
      await tx.content.upsert({
        where: { id: "faq-" + order },
        create: {
          id: "faq-" + order,
          kind: "FAQ",
          title,
          body,
          order,
          published: true,
        },
        update: {},
      });

    await tx.content.upsert({
      where: { id: "welcome-note" },
      update: {},
      create: {
        id: "welcome-note",
        kind: "ANNOUNCEMENT",
        title: "Welcome to the arena",
        body: "Create your account to unlock 1,000 welcome credits.",
        href: "/register",
        published: true,
      },
    });

    for (const [i, [title, body]] of [
      [
        "Virtual wallet",
        "Track every credit, reward and adjustment in one place.",
      ],
      ["Player rewards", "Keep your achievements and milestones together."],
      ["Player support", "Follow every reply to your support tickets."],
    ].entries())
      await tx.content.upsert({
        where: { id: "feature-" + i },
        update: {},
        create: {
          id: "feature-" + i,
          kind: "FEATURE",
          title,
          body,
          order: i,
          published: true,
        },
      });

    await tx.promotion.upsert({
      where: { id: "welcome" },
      update: {},
      create: {
        id: "welcome",
        title: "Welcome credits",
        description:
          "Get 1,000 virtual credits automatically when you join the arena.",
        published: true,
      },
    });
    }, {
    maxWait: 10000,
    timeout: 60000
  });
}
main()
  .catch((error) => {
  console.error("Actual seed error:", error);
  process.exit(1);
})
  .finally(() => db.$disconnect());
