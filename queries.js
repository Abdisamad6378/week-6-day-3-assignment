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

  // 1b: Top 5 most-commented posts
  const topPosts = await prisma.post.findMany({
    take: 5,
    orderBy: [{ comments: { _count: 'desc' } }, { id: 'asc' }],
    include: {
      author: { select: { name: true } },
      _count: { select: { comments: true } },
    },
  });

  console.log('\n=== 1b: Top 5 most-commented posts ===');
  topPosts.forEach((post, i) => {
    console.log(`${i + 1}. "${post.title}" by ${post.author.name} - ${post._count.comments} comments`);
  });

  // 1c: Users who never published
  const neverPublished = await prisma.user.findMany({
    where: { posts: { none: { published: true } } },
    select: { name: true },
  });

  console.log('\n=== 1c: Users who never published ===');
  neverPublished.forEach(user => console.log(`- ${user.name}`));
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });