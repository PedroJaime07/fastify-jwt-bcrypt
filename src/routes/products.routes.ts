import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { ZodTypeProvider } from "@fastify/type-provider-zod";
import { productsControllers } from "../controllers/products.controllers.js";
import { productSchema } from "../schemas/products.schema.js";
import { verifyJwt } from "../hooks/verify-jwt.js";
import { requireRole } from "../hooks/require-role.js";


async function check(app: FastifyInstance) {
  const server = app
  server.get('/',(request: FastifyRequest, reply: FastifyReply)=>{reply.code(200).send('Funcionando')})
}

async function productsRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();
  
  server.addHook('onRequest', verifyJwt)

  server.get("/", {preHandler: verifyJwt}, productsControllers.listProducts);
  server.get(
    "/:id",
    {preHandler: verifyJwt, schema: { params: productSchema.productParamsSchema } },
    productsControllers.listProductById,
  );
  server.post(
    "/",
    { preHandler: requireRole(['ADMIN']), schema: { body: productSchema.createProductSchema } },
    productsControllers.createProduct,
  );
  server.put(
    "/:id",
    {
      preHandler: requireRole(['ADMIN']), 
      schema: {
        params: productSchema.productParamsSchema,
        body: productSchema.updateProductSchema,
      },
    },
    productsControllers.updateProduct,
  );
  server.delete(
    "/:id",
    { preHandler: requireRole(['ADMIN']), schema: { params: productSchema.productParamsSchema } },
    productsControllers.deleteProduct,
  );
}

export { productsRoutes, check };
