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

  // Task 3: Atomic order creation
  async function createOrder() {
    const njoroge = await prisma.user.findUnique({ where: { email: 'njoroge@example.com' } });
    const phone = await prisma.product.findFirst({ where: { name: 'Samsung Galaxy A14' } });
    const maizeFlour = await prisma.product.findFirst({ where: { name: 'Jogoo Maize Flour 2kg' } });

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          totalAmount: 0,
          status: 'pending',
          customerId: njoroge.id,
        },
      });

      const itemsToOrder = [
        { productId: phone.id, quantity: 1 },
        { productId: maizeFlour.id, quantity: 3 },
      ];

      let totalAmount = 0;

      for (const item of itemsToOrder) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product || product.stock < item.quantity) {
          throw new Error(`Insufficient stock for ${product?.name || 'unknown product'}`);
        }

        await tx.orderItem.create({
          data: {
            orderId: order.id,
            productId: item.productId,
            quantity: item.quantity,
            price: product.price,
          },
        });

        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });

        totalAmount += Number(product.price) * item.quantity;
      }

      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: { totalAmount },
        include: {
          customer: { select: { name: true } },
          items: {
            include: { product: { select: { name: true } } },
          },
        },
      });

      return updatedOrder;
    });

    console.log('\n=== Task 3: Order created via transaction ===');
    console.log(`Order #${result.id} for ${result.customer.name} - KES ${Number(result.totalAmount).toLocaleString()}`);
    result.items.forEach(item => {
      console.log(`  - ${item.product.name} x${item.quantity} @ KES ${Number(item.price).toLocaleString()}`);
    });

    const updatedPhone = await prisma.product.findUnique({ where: { id: phone.id } });
    console.log(`Samsung Galaxy A14 stock: ${updatedPhone.stock}`);
  }

  await createOrder();
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });