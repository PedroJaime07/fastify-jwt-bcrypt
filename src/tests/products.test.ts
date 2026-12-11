import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from "vitest";
import { productsRepositories } from "../repositories/products.repository.js";
import { usersRepositories } from "../repositories/users.repository.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { Role } from "../../generated/prisma/enums.js";
import { makeProduct } from "./factories/product.factory.js";

vi.mock("../repositories/products.repository.js", () => ({
  productsRepositories: {
    findAll: vi.fn(),
    findById: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    deleteProduct: vi.fn(),
  },
}));

vi.mock("../repositories/users.repository.js", () => ({
  usersRepositories: {
    findByEmail: vi.fn(),
    createUser: vi.fn(),
    findById: vi.fn(),
  },
}));

import { app } from "../app.js";

// Usuários "cadastrados" no mock: só o ADMIN pode criar, atualizar e excluir
const users: Record<number, { id: number; role: Role }> = {
  1: { id: 1, role: "ADMIN" },
  2: { id: 2, role: "USER" },
};

let adminToken: string;
let userToken: string;
let unknownUserToken: string;

const authHeaders = (token: string) => ({ authorization: `Bearer ${token}` });

const productResponse = {
  id: 1,
  name: "Notebook",
  description: "16GB RAM",
  price: "3500.00",
  createdAt: "2026-11-18T10:00:00.000Z",
};

function makeRecordNotFoundError() {
  return new Prisma.PrismaClientKnownRequestError("Record not found", {
    code: "P2025",
    clientVersion: "test",
  });
}

beforeAll(async () => {
  await app.ready();

  adminToken = app.jwt.sign({ sub: "1" });
  userToken = app.jwt.sign({ sub: "2" });
  unknownUserToken = app.jwt.sign({ sub: "999" });
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  vi.clearAllMocks();

  const product = makeProduct();

  vi.mocked(productsRepositories.findAll).mockResolvedValue([product]);
  vi.mocked(productsRepositories.findById).mockResolvedValue(product);

  vi.mocked(usersRepositories.findById).mockImplementation(
    async (id: number) => users[id] ?? null,
  );
});

describe("Autenticação", () => {
  it("deve retornar 401 quando não houver token", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/products",
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ message: "Unauthorized" });
    expect(productsRepositories.findAll).not.toHaveBeenCalled();
  });

  it("deve retornar 401 quando o token for inválido", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/products",
      headers: { authorization: "Bearer token-invalido" },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ message: "Unauthorized" });
    expect(productsRepositories.findAll).not.toHaveBeenCalled();
  });
});

describe("GET /products", () => {
  it("deve retornar a lista de produtos", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/products",
      headers: authHeaders(userToken),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([productResponse]);
    expect(productsRepositories.findAll).toHaveBeenCalledOnce();
    // GET não exige ADMIN: qualquer usuário autenticado acessa
    expect(usersRepositories.findById).not.toHaveBeenCalled();
  });

  it("deve retornar lista vazia quando não houver produtos", async () => {
    vi.mocked(productsRepositories.findAll).mockResolvedValueOnce([]);

    const response = await app.inject({
      method: "GET",
      url: "/products",
      headers: authHeaders(userToken),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });
});

describe("GET /products/:id", () => {
  it("deve buscar um produto pelo ID", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/products/1",
      headers: authHeaders(userToken),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(productResponse);
    expect(productsRepositories.findById).toHaveBeenCalledWith(1);
  });

  it("deve retornar 404 quando o produto não existir", async () => {
    vi.mocked(productsRepositories.findById).mockResolvedValueOnce(null);

    const response = await app.inject({
      method: "GET",
      url: "/products/9999",
      headers: authHeaders(userToken),
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Product not found" });
    expect(productsRepositories.findById).toHaveBeenCalledWith(9999);
  });

  it("deve retornar 400 quando o ID for inválido", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/products/abc",
      headers: authHeaders(userToken),
    });

    expect(response.statusCode).toBe(400);
    expect(productsRepositories.findById).not.toHaveBeenCalled();
  });
});

describe("POST /products", () => {
  const newProduct = {
    name: "Mouse Gamer",
    description: "Mouse RGB",
    price: "150.00",
  };

  it("deve criar um produto e retornar 201", async () => {
    const createdProduct = makeProduct({
      id: 2,
      name: "Mouse Gamer",
      description: "Mouse RGB",
      price: new Prisma.Decimal("150.00"),
    });

    vi.mocked(productsRepositories.createProduct).mockResolvedValueOnce(
      createdProduct,
    );

    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(adminToken),
      payload: newProduct,
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      id: 2,
      name: "Mouse Gamer",
      description: "Mouse RGB",
      price: "150.00",
      createdAt: "2026-11-18T10:00:00.000Z",
    });
    expect(usersRepositories.findById).toHaveBeenCalledWith(1);
    expect(productsRepositories.createProduct).toHaveBeenCalledWith(newProduct);
  });

  it("deve retornar 403 quando o usuário não for ADMIN", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(userToken),
      payload: newProduct,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({ message: "Forbidden" });
    expect(productsRepositories.createProduct).not.toHaveBeenCalled();
  });

  it("deve retornar 401 quando o usuário do token não existir", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(unknownUserToken),
      payload: newProduct,
    });

    expect(response.statusCode).toBe(401);
    expect(productsRepositories.createProduct).not.toHaveBeenCalled();
  });

  it("deve retornar 401 quando não houver token", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/products",
      payload: newProduct,
    });

    expect(response.statusCode).toBe(401);
    expect(usersRepositories.findById).not.toHaveBeenCalled();
    expect(productsRepositories.createProduct).not.toHaveBeenCalled();
  });

  it("deve retornar 400 quando o preço for inválido", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(adminToken),
      payload: { ...newProduct, price: "150" },
    });

    expect(response.statusCode).toBe(400);
    expect(productsRepositories.createProduct).not.toHaveBeenCalled();
  });

  it("deve retornar 400 quando o nome não for informado", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(adminToken),
      payload: { price: "150.00" },
    });

    expect(response.statusCode).toBe(400);
    expect(productsRepositories.createProduct).not.toHaveBeenCalled();
  });

  it("deve retornar 409 quando o produto já existir", async () => {
    vi.mocked(productsRepositories.createProduct).mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(adminToken),
      payload: newProduct,
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ message: "Resource already exists" });
  });
});

describe("PUT /products/:id", () => {
  const updateData = {
    name: "Mouse Gamer Pro",
    price: "200.00",
  };

  it("deve atualizar um produto e retornar 200", async () => {
    const updatedProduct = makeProduct({
      id: 1,
      name: "Mouse Gamer Pro",
      description: "Mouse RGB",
      price: new Prisma.Decimal("200.00"),
    });

    vi.mocked(productsRepositories.updateProduct).mockResolvedValueOnce(
      updatedProduct,
    );

    const response = await app.inject({
      method: "PUT",
      url: "/products/1",
      headers: authHeaders(adminToken),
      payload: updateData,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: 1,
      name: "Mouse Gamer Pro",
      description: "Mouse RGB",
      price: "200.00",
      createdAt: "2026-11-18T10:00:00.000Z",
    });
    expect(usersRepositories.findById).toHaveBeenCalledWith(1);
    expect(productsRepositories.updateProduct).toHaveBeenCalledWith(
      1,
      updateData,
    );
  });

  it("deve retornar 404 quando o produto não existir", async () => {
    vi.mocked(productsRepositories.updateProduct).mockRejectedValueOnce(
      makeRecordNotFoundError(),
    );

    const response = await app.inject({
      method: "PUT",
      url: "/products/9999",
      headers: authHeaders(adminToken),
      payload: updateData,
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Product not found" });
    expect(productsRepositories.updateProduct).toHaveBeenCalledWith(
      9999,
      updateData,
    );
  });

  it("deve retornar 400 quando o corpo estiver vazio", async () => {
    const response = await app.inject({
      method: "PUT",
      url: "/products/1",
      headers: authHeaders(adminToken),
      payload: {},
    });

    expect(response.statusCode).toBe(400);
    expect(productsRepositories.updateProduct).not.toHaveBeenCalled();
  });

  it("deve retornar 403 quando o usuário não for ADMIN", async () => {
    const response = await app.inject({
      method: "PUT",
      url: "/products/1",
      headers: authHeaders(userToken),
      payload: updateData,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({ message: "Forbidden" });
    expect(productsRepositories.updateProduct).not.toHaveBeenCalled();
  });
});

describe("DELETE /products/:id", () => {
  it("deve excluir um produto e retornar 200", async () => {
    vi.mocked(productsRepositories.deleteProduct).mockResolvedValueOnce(
      makeProduct(),
    );

    const response = await app.inject({
      method: "DELETE",
      url: "/products/1",
      headers: authHeaders(adminToken),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      message: "Produto Notebook excluído com sucesso",
    });
    expect(usersRepositories.findById).toHaveBeenCalledWith(1);
    expect(productsRepositories.deleteProduct).toHaveBeenCalledWith(1);
  });

  it("deve retornar 404 quando o produto não existir", async () => {
    vi.mocked(productsRepositories.deleteProduct).mockRejectedValueOnce(
      makeRecordNotFoundError(),
    );

    const response = await app.inject({
      method: "DELETE",
      url: "/products/9999",
      headers: authHeaders(adminToken),
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Product not found" });
    expect(productsRepositories.deleteProduct).toHaveBeenCalledWith(9999);
  });

  it("deve retornar 403 quando o usuário não for ADMIN", async () => {
    const response = await app.inject({
      method: "DELETE",
      url: "/products/1",
      headers: authHeaders(userToken),
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({ message: "Forbidden" });
    expect(productsRepositories.deleteProduct).not.toHaveBeenCalled();
  });

  it("deve retornar 500 quando ocorrer um erro inesperado", async () => {
    vi.mocked(productsRepositories.deleteProduct).mockRejectedValueOnce(
      new Error("Falha no banco"),
    );

    const response = await app.inject({
      method: "DELETE",
      url: "/products/1",
      headers: authHeaders(adminToken),
    });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ message: "Internal server error" });
  });
});
