import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from "vitest";
import { productsRepositories } from "../repositories/products.repository.js";
import { usersRepositories } from "../repositories/users.repository.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { User } from "../../generated/prisma/client.js";
import type {
  CreateProductData,
  UpdateproductData,
} from "../schemas/products.schema.js";
import { makeProduct } from "./factories/product.factory.js";
import { makeUser } from "./factories/user.factory.js";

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

// Usuários "cadastrados" no mock
const commonUser: User = makeUser();
const adminUser: User = makeUser({
  id: 2,
  name: "Admin",
  email: "admin@example.com",
  role: "ADMIN",
});

const registeredUsers: Record<number, User> = {
  [commonUser.id]: commonUser,
  [adminUser.id]: adminUser,
};

const PRODUCT_CREATED_AT = new Date("2026-01-01T10:00:00Z");

const productResponse = {
  id: 1,
  name: "Notebook",
  description: "16GB RAM",
  price: "3500.00",
  createdAt: "2026-01-01T10:00:00.000Z",
};

const validProductPayload: CreateProductData = {
  name: "Notebook",
  description: "16GB RAM",
  price: "3500.00",
};

let userToken: string;
let adminToken: string;

const authHeaders = (token: string) => ({ authorization: `Bearer ${token}` });

function makeRecordNotFoundError() {
  return new Prisma.PrismaClientKnownRequestError("Record not found", {
    code: "P2025",
    clientVersion: "test",
  });
}

beforeAll(async () => {
  await app.ready();

  userToken = app.jwt.sign({ sub: String(commonUser.id) });
  adminToken = app.jwt.sign({ sub: String(adminUser.id) });
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  vi.clearAllMocks();

  const product = makeProduct({ createdAt: PRODUCT_CREATED_AT });

  vi.mocked(productsRepositories.findAll).mockResolvedValue([product]);
  vi.mocked(productsRepositories.findById).mockResolvedValue(product);
  vi.mocked(productsRepositories.createProduct).mockResolvedValue(product);
  vi.mocked(productsRepositories.updateProduct).mockResolvedValue(product);
  vi.mocked(productsRepositories.deleteProduct).mockResolvedValue(product);

  // O RBAC consulta o usuário do token: findById retorna { id, role }
  vi.mocked(usersRepositories.findById).mockImplementation(async (id: number) => {
    const user = registeredUsers[id];
    return user ? { id: user.id, role: user.role } : null;
  });
});

describe("GET /products", () => {
  it("CT01 - deve listar produtos para usuário autenticado e retornar 200 com array (RN01, RN06)", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/products",
      headers: authHeaders(userToken),
    });

    expect(response.statusCode).toBe(200);
    expect(Array.isArray(response.json())).toBe(true);
    expect(response.json()).toEqual([productResponse]);
    expect(typeof response.json()[0].price).toBe("string");
    expect(productsRepositories.findAll).toHaveBeenCalledOnce();
    // Consulta não exige role: o RBAC não é acionado
    expect(usersRepositories.findById).not.toHaveBeenCalled();
  });

  it("CT02 - deve retornar 200 e [] quando não houver produtos (RN01)", async () => {
    vi.mocked(productsRepositories.findAll).mockResolvedValueOnce([]);

    const response = await app.inject({
      method: "GET",
      url: "/products",
      headers: authHeaders(userToken),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
    expect(productsRepositories.findAll).toHaveBeenCalledOnce();
  });

  it("CT07 - deve retornar 401 sem token e não chamar o repository (RN01)", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/products",
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ message: "Unauthorized" });
    expect(productsRepositories.findAll).not.toHaveBeenCalled();
    expect(usersRepositories.findById).not.toHaveBeenCalled();
  });

  it("CT09 - deve retornar 401 com token inválido (RN01)", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/products",
      headers: authHeaders("token-invalido"),
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ message: "Unauthorized" });
    expect(productsRepositories.findAll).not.toHaveBeenCalled();
  });

  it("CT10 - deve permitir que ADMIN também consulte produtos (RN01)", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/products",
      headers: authHeaders(adminToken),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([productResponse]);
  });
});

describe("GET /products/:id", () => {
  it("CT11 - deve buscar um produto pelo ID e serializar o preço como string (RN01, RN06)", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/products/1",
      headers: authHeaders(userToken),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(productResponse);
    expect(productsRepositories.findById).toHaveBeenCalledWith(1);
  });

  it("CT03 - deve retornar 404 quando o produto não existir (RN05)", async () => {
    vi.mocked(productsRepositories.findById).mockResolvedValueOnce(null);

    const response = await app.inject({
      method: "GET",
      url: "/products/99",
      headers: authHeaders(userToken),
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Product not found" });
    expect(productsRepositories.findById).toHaveBeenCalledWith(99);
  });

  it("CT12 - deve retornar 401 sem token (RN01)", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/products/1",
    });

    expect(response.statusCode).toBe(401);
    expect(productsRepositories.findById).not.toHaveBeenCalled();
  });
});

describe("POST /products", () => {
  it("CT04 - deve permitir cadastro por ADMIN e retornar 201 (RN02, RN06)", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(adminToken),
      payload: validProductPayload,
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual(productResponse);
    expect(usersRepositories.findById).toHaveBeenCalledWith(adminUser.id);
    expect(productsRepositories.createProduct).toHaveBeenCalledWith(validProductPayload);
  });

  it("CT05 - deve proibir cadastro por USER e retornar 403 (RN02)", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(userToken),
      payload: validProductPayload,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({ message: "Forbidden" });
    expect(usersRepositories.findById).toHaveBeenCalledWith(commonUser.id);
    expect(productsRepositories.createProduct).not.toHaveBeenCalled();
  });

  it("CT06 - deve retornar 400 quando o nome estiver ausente (RN03)", async () => {
    const { name, ...payloadWithoutName } = validProductPayload;

    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(adminToken),
      payload: payloadWithoutName,
    });

    expect(response.statusCode).toBe(400);
    expect(productsRepositories.createProduct).not.toHaveBeenCalled();
  });

  it("CT13 - deve retornar 401 sem token (RN02)", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/products",
      payload: validProductPayload,
    });

    expect(response.statusCode).toBe(401);
    expect(usersRepositories.findById).not.toHaveBeenCalled();
    expect(productsRepositories.createProduct).not.toHaveBeenCalled();
  });

  it("CT14 - deve retornar 401 quando o usuário do token não existir (RN02)", async () => {
    const unknownUserToken = app.jwt.sign({ sub: "999" });

    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(unknownUserToken),
      payload: validProductPayload,
    });

    expect(response.statusCode).toBe(401);
    expect(usersRepositories.findById).toHaveBeenCalledWith(999);
    expect(productsRepositories.createProduct).not.toHaveBeenCalled();
  });

  it("CT15 - deve aceitar preço igual a zero e retornar 201 (RN04)", async () => {
    const payload: CreateProductData = { ...validProductPayload, price: "0.00" };

    vi.mocked(productsRepositories.createProduct).mockResolvedValueOnce(
      makeProduct({
        price: new Prisma.Decimal("0.00"),
        createdAt: PRODUCT_CREATED_AT,
      }),
    );

    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(adminToken),
      payload,
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ ...productResponse, price: "0.00" });
    expect(productsRepositories.createProduct).toHaveBeenCalledWith(payload);
  });

  it("CT16 - deve retornar 400 quando o preço for negativo (RN04)", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/products",
      headers: authHeaders(adminToken),
      payload: { ...validProductPayload, price: "-1.00" },
    });

    expect(response.statusCode).toBe(400);
    expect(productsRepositories.createProduct).not.toHaveBeenCalled();
  });
});

describe("PUT /products/:id", () => {
  const updateData: UpdateproductData = {
    name: "Notebook Pro",
    price: "4000.00",
  };

  it("CT17 - deve permitir edição por ADMIN e retornar 200 (RN02, RN06)", async () => {
    vi.mocked(productsRepositories.updateProduct).mockResolvedValueOnce(
      makeProduct({
        name: "Notebook Pro",
        price: new Prisma.Decimal("4000.00"),
        createdAt: PRODUCT_CREATED_AT,
      }),
    );

    const response = await app.inject({
      method: "PUT",
      url: "/products/1",
      headers: authHeaders(adminToken),
      payload: updateData,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      ...productResponse,
      name: "Notebook Pro",
      price: "4000.00",
    });
    expect(usersRepositories.findById).toHaveBeenCalledWith(adminUser.id);
    expect(productsRepositories.updateProduct).toHaveBeenCalledWith(1, updateData);
  });

  it("CT18 - deve proibir edição por USER e retornar 403 (RN02)", async () => {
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

  it("CT19 - deve retornar 401 sem token (RN02)", async () => {
    const response = await app.inject({
      method: "PUT",
      url: "/products/1",
      payload: updateData,
    });

    expect(response.statusCode).toBe(401);
    expect(usersRepositories.findById).not.toHaveBeenCalled();
    expect(productsRepositories.updateProduct).not.toHaveBeenCalled();
  });

  it("CT20 - deve retornar 404 quando o produto não existir (RN05)", async () => {
    vi.mocked(productsRepositories.updateProduct).mockRejectedValueOnce(
      makeRecordNotFoundError(),
    );

    const response = await app.inject({
      method: "PUT",
      url: "/products/99",
      headers: authHeaders(adminToken),
      payload: updateData,
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Product not found" });
    expect(productsRepositories.updateProduct).toHaveBeenCalledWith(99, updateData);
  });
});

describe("DELETE /products/:id", () => {
  it("CT08 - deve permitir exclusão por ADMIN e retornar 200 com mensagem (RN07)", async () => {
    const response = await app.inject({
      method: "DELETE",
      url: "/products/1",
      headers: authHeaders(adminToken),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      message: "Produto Notebook excluído com sucesso",
    });
    expect(usersRepositories.findById).toHaveBeenCalledWith(adminUser.id);
    expect(productsRepositories.deleteProduct).toHaveBeenCalledWith(1);
  });

  it("CT21 - deve proibir exclusão por USER e retornar 403 (RN02)", async () => {
    const response = await app.inject({
      method: "DELETE",
      url: "/products/1",
      headers: authHeaders(userToken),
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({ message: "Forbidden" });
    expect(productsRepositories.deleteProduct).not.toHaveBeenCalled();
  });

  it("CT22 - deve retornar 401 sem token (RN02)", async () => {
    const response = await app.inject({
      method: "DELETE",
      url: "/products/1",
    });

    expect(response.statusCode).toBe(401);
    expect(usersRepositories.findById).not.toHaveBeenCalled();
    expect(productsRepositories.deleteProduct).not.toHaveBeenCalled();
  });

  it("CT23 - deve retornar 404 quando o produto não existir (RN05)", async () => {
    vi.mocked(productsRepositories.deleteProduct).mockRejectedValueOnce(
      makeRecordNotFoundError(),
    );

    const response = await app.inject({
      method: "DELETE",
      url: "/products/99",
      headers: authHeaders(adminToken),
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Product not found" });
    expect(productsRepositories.deleteProduct).toHaveBeenCalledWith(99);
  });
});
