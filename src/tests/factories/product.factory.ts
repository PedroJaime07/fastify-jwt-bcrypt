import { Prisma } from "../../../generated/prisma/client.js";
import type { Product } from "../../../generated/prisma/client.js";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    name: "Notebook",
    description: "16GB RAM",
    price: new Prisma.Decimal("3500.00"),
    createdAt: new Date("2026-11-18T10:00:00.000Z"),
    ...overrides,
  };
}

export { makeProduct };