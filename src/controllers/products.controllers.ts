import type { FastifyRequest, FastifyReply } from "fastify";
import { productsRepositories } from "../repositories/products.repository.js";
import {
  CreateProductData,
  UpdateproductData,
} from "../schemas/products.schema.js";
import { mapper } from "../mappers/product.mapper.js";

async function listProducts(request: FastifyRequest, reply: FastifyReply) {
  const products = await productsRepositories.findAll();

  return reply.code(200).send(mapper.toProductsResponse(products));
}

async function listProductById(
  request: FastifyRequest<{ Params: { id: number } }>,
  reply: FastifyReply,
) {
  const { id } = request.params;

  const product = await productsRepositories.findById(id);

  if (!product) {
    return reply.code(404).send({ message: "Product not found" });
  }

  return reply.code(200).send(mapper.toProductResponse(product));
}

async function createProduct(
  request: FastifyRequest<{ Body: CreateProductData }>,
  reply: FastifyReply,
) {
  const { name, description, price } = request.body;

  const product = await productsRepositories.createProduct({
    name,
    description,
    price,
  });

  return reply.code(201).send(mapper.toProductResponse(product));
}

async function updateProduct(
  request: FastifyRequest<{ Params: { id: number }; Body: UpdateproductData }>,
  reply: FastifyReply,
) {
  const { id } = request.params;
  const data = request.body;

  const product = await productsRepositories.updateProduct(id, data);

  return reply.code(200).send(mapper.toProductResponse(product));
}

async function deleteProduct(
  request: FastifyRequest<{ Params: { id: number } }>,
  reply: FastifyReply,
) {
  const { id } = request.params;

  const product = await productsRepositories.deleteProduct(id);

  return reply
    .code(200)
    .send({ message: `Produto ${product.name} excluído com sucesso` });
}

export const productsControllers = {
  listProducts,
  listProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
