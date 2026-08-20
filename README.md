# Week 6 Day 3 Assignment — Advanced Prisma Queries

A small Node.js + Prisma project built to practice the trickier side of Prisma:
nested `include`/`select`, filtering on relations (`none`, `every`), pagination,
`_count` aggregations, and transactions. The database models two domains — a blog
(with users, posts, comments, tags) and a tiny e-commerce shop (categories,
products, orders, order items) — so you can see the same patterns applied to
different data.

## What's inside

- `prisma/schema.prisma` — the full schema (User, Post, Comment, Tag, Category,
  Product, Order, OrderItem).
- `prisma/seed.js` — sample data with a Kenyan flavour: bloggers like Wanjiku and
  Ochieng, M-Pesa articles, and products priced in KES.
- `queries.js` — every assignment query, runnable in one go.

### The queries

| # | Task | What it does |
|---|------|--------------|
| 1a | Wanjiku's published posts | Nested `include` — author + comments (with commenter names) |
| 1b | Top 5 most-commented posts | Orders by `_count` of comments, takes the top 5 |
| 1c | Users who never published | `posts: { none: { published: true } }` |
| 2a | Posts from the last 7 days | Date filtering with `gte` / `lte` |
| 2b | Products under KES 1000 in stock | `price < 1000` **and** `stock > 0` |
| 2c | Orders between KES 5k–50k | Range filter + nested includes for customer and items |
| 3 | Create an order atomically | `$transaction` that creates an order + items and decrements stock, or rolls everything back |

## Getting started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL running locally

### Setup

```bash
npm install
```

Copy `.env.example` to `.env` and point `DATABASE_URL` at your database
(`.env` is gitignored, so your credentials stay private):

```bash
cp .env.example .env
```

Create the tables and load the seed data:

```bash
npx prisma migrate dev --name init
npx prisma db seed
```

### Running the queries

```bash
node queries.js
```

You'll see a clean, labelled output for every task, ending with the transaction
that creates a new order for Njoroge and the updated phone stock.

## A couple of notes

- **Seed is re-runnable.** The seed clears tables with
  `TRUNCATE ... RESTART IDENTITY`, so IDs always start from 1 and the expected
  outputs (Order #1, #3, #5, etc.) stay stable no matter how many times you re-seed.
- **Task 2a reference date.** The window is anchored to May 4, 2026 (as the
  assignment suggests). With the seed data, both the April 28 and May 1 posts fall
  inside that 7-day window.
- **Transaction safety.** Task 3 checks stock before creating each item and throws
  inside the transaction if there isn't enough — so you'll never end up with a
  half-created order.

## Expected output snapshot

```
=== Task 3: Order created via transaction ===
Order #5 for Njoroge Mwangi - KES 19,040
  - Samsung Galaxy A14 x1 @ KES 18,500
  - Jogoo Maize Flour 2kg x3 @ KES 180
Samsung Galaxy A14 stock: 24
```

## Stack

Node.js · Prisma 6 · PostgreSQL · JavaScript