import { prisma } from "../lib/prisma.js";
import { CreateProductData, UpdateproductData } from "../schemas/products.schema.js";

async function findAll() {
  return prisma.product.findMany({
    orderBy: { id: "asc" },
  });
}

async function findById(id: number) {
    return prisma.product.findUnique({
        where: {id}
    })
}

async function createProduct(data: CreateProductData) {
    return prisma.product.create({data})
}

async function updateProduct(id: number, data: UpdateproductData) {
    return prisma.product.update({where: {id}, data})
}

async function deleteProduct(id: number) {
    return prisma.product.delete({where: {id}})
}

export const productsRepositories = {findAll, findById, createProduct, updateProduct, deleteProduct}