import bcrypt from "bcrypt";
import type { User } from "../../../generated/prisma/client.js";

const DEFAULT_PASSWORD = "12345678";

// Hash real gerado com bcrypt a partir da senha padrão "12345678"
const defaultPasswordHash = bcrypt.hashSync(DEFAULT_PASSWORD, 10);

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    name: "Pedro",
    email: "pedro@example.com",
    password: defaultPasswordHash,
    role: "USER",
    createdAt: new Date("2026-01-01T10:00:00.000Z"),
    ...overrides,
  };
}

export { makeUser, DEFAULT_PASSWORD };
