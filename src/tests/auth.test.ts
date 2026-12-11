import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from "vitest";
import bcrypt from "bcrypt";
import { usersRepositories } from "../repositories/users.repository.js";
import type { User } from "../../generated/prisma/client.js";
import type { RegisterSchema, LoginSchema } from "../schemas/auth.schema.js";

vi.mock("../repositories/users.repository.js", () => ({
  usersRepositories: {
    findByEmail: vi.fn(),
    createUser: vi.fn(),
    findById: vi.fn(),
  },
}));

vi.mock("../repositories/products.repository.js", () => ({
  productsRepositories: {
    findAll: vi.fn(),
    findById: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    deleteProduct: vi.fn(),
  },
}));

import { app } from "../app.js";

const PASSWORD = "12345678";

const registerData: RegisterSchema = {
  name: "Pedro",
  email: "pedro@example.com",
  password: PASSWORD,
};

const loginData: LoginSchema = {
  email: "pedro@example.com",
  password: PASSWORD,
};

let passwordHash: string;
let user: User;

beforeAll(async () => {
  passwordHash = await bcrypt.hash(PASSWORD, 10);

  user = {
    id: 1,
    name: "Pedro",
    email: "pedro@example.com",
    password: passwordHash,
    role: "USER",
    createdAt: new Date("2026-01-01T10:00:00.000Z"),
  };

  await app.ready();
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  vi.clearAllMocks();

  vi.mocked(usersRepositories.findByEmail).mockResolvedValue(null);
  vi.mocked(usersRepositories.createUser).mockResolvedValue(user);
  vi.mocked(usersRepositories.findById).mockResolvedValue(null);
});

describe("POST /auth/register", () => {
  it("CT01 - deve cadastrar um usuário e retornar 201 (RN01, RN02)", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: registerData,
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      name: "Pedro",
      email: "pedro@example.com",
      createdAt: "2026-01-01T10:00:00.000Z",
    });
    expect(response.json()).not.toHaveProperty("password");

    expect(usersRepositories.findByEmail).toHaveBeenCalledWith("pedro@example.com");
    expect(usersRepositories.createUser).toHaveBeenCalledOnce();

    // A senha deve ser persistida como hash bcrypt, nunca em texto puro
    const createArgs = vi.mocked(usersRepositories.createUser).mock.calls[0]![0];
    expect(createArgs.name).toBe("Pedro");
    expect(createArgs.email).toBe("pedro@example.com");
    expect(createArgs.password).not.toBe(PASSWORD);
    await expect(bcrypt.compare(PASSWORD, createArgs.password)).resolves.toBe(true);
  });

  it("CT02 - deve retornar 409 quando o email já estiver cadastrado (RN03)", async () => {
    vi.mocked(usersRepositories.findByEmail).mockResolvedValueOnce(user);

    const response = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: registerData,
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ message: "Email already registered" });
    expect(usersRepositories.findByEmail).toHaveBeenCalledWith("pedro@example.com");
    expect(usersRepositories.createUser).not.toHaveBeenCalled();
  });
});

describe("POST /auth/login", () => {
  it("CT03 - deve autenticar e retornar 200 com token e user (RN04)", async () => {
    vi.mocked(usersRepositories.findByEmail).mockResolvedValueOnce(user);

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: loginData,
    });

    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body).toEqual({
      token: expect.any(String),
      user: {
        id: 1,
        name: "Pedro",
        email: "pedro@example.com",
      },
    });
    expect(body.user).not.toHaveProperty("password");
    expect(usersRepositories.findByEmail).toHaveBeenCalledWith("pedro@example.com");

    // O token deve ser um JWT válido assinado pela aplicação
    const payload = app.jwt.verify<{ sub: string; iat: number; exp: number }>(body.token);
    expect(payload.sub).toBe("1");
    expect(payload.iat).toEqual(expect.any(Number));
    expect(payload.exp).toEqual(expect.any(Number));
  });

  it("CT04 - deve retornar 401 quando a senha estiver incorreta (RN05)", async () => {
    vi.mocked(usersRepositories.findByEmail).mockResolvedValueOnce(user);

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { ...loginData, password: "senha-errada" },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ message: "Invalid Credentials" });
  });

  it("CT04 - deve retornar 401 quando o email não estiver cadastrado (RN05)", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { ...loginData, email: "naoexiste@example.com" },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ message: "Invalid Credentials" });
    expect(usersRepositories.findByEmail).toHaveBeenCalledWith("naoexiste@example.com");
  });
});
