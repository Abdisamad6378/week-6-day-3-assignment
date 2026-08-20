// queries.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // 1a: Published posts by Wanjiku with comments
  const wanjikuPosts = await prisma.post.findMany({
    where: {
      published: true,
      author: { name: 'Wanjiku Kamau' },
    },
    include: {
      author: { select: { name: true } },
      comments: {
        include: {
          user: { select: { name: true } },
        },
      },
    },
  });

  console.log("=== 1a: Wanjiku's published posts with comments ===");
  wanjikuPosts.forEach(post => {
    console.log(`\n"${post.title}" by ${post.author.name} (${post.comments.length} comments)`);
    post.comments.forEach(c => console.log(`  - ${c.user.name}: ${c.text}`));
  });

  // Write queries 1b and 1c below...
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });