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

  // 2a: Posts created in the last 7 days (anchored to May 4, 2026 as per the assignment)
  const referenceDate = new Date('2026-05-04');
  const sevenDaysAgo = new Date(referenceDate.getTime() - 7 * 24 * 60 * 60 * 1000);
  const recentPosts = await prisma.post.findMany({
    where: { createdAt: { gte: sevenDaysAgo, lte: referenceDate } },
    select: {
      title: true,
      createdAt: true,
      author: { select: { name: true } },
    },
  });

  console.log('\n=== 2a: Posts from last 7 days ===');
  recentPosts.forEach(post => {
    console.log(`- "${post.title}" by ${post.author.name} (${post.createdAt.toISOString().slice(0, 10)})`);
  });

  // 2b: Affordable in-stock products (under KES 1000)
  const affordableProducts = await prisma.product.findMany({
    where: {
      price: { lt: 1000 },
      stock: { gt: 0 },
    },
    select: { name: true, price: true, stock: true },
  });

  console.log('\n=== 2b: Affordable in-stock products (under KES 1000) ===');
  affordableProducts.forEach(product => {
    console.log(`- ${product.name} - KES ${product.price} (${product.stock} in stock)`);
  });

  // 2c: Orders between KES 5,000 and KES 50,000 with customer and items
  const midOrders = await prisma.order.findMany({
    where: {
      totalAmount: { gte: 5000, lte: 50000 },
    },
    include: {
      customer: { select: { name: true } },
      items: {
        include: { product: { select: { name: true } } },
      },
    },
  });

  console.log('\n=== 2c: Orders between KES 5,000 and KES 50,000 ===');
  midOrders.forEach(order => {
    console.log(`Order #${order.id} - KES ${Number(order.totalAmount).toLocaleString()} (${order.status}) by ${order.customer.name}`);
    order.items.forEach(item => {
      console.log(`  - ${item.product.name} x${item.quantity} @ KES ${Number(item.price).toLocaleString()}`);
    });
  });
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });