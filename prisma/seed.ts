import { prisma } from "@/lib/db";

async function seed() {
  await prisma.user.createMany({
    data: [
      {
        email: "demo@braindump.app",
        name: "Demo User",
        image: "https://avatars.githubusercontent.com/u/1?v=4",
      },
    ],
    skipDuplicates: true,
  });

  console.log("Seed complete");
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
