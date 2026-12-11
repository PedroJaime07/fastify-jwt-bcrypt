import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { ZodTypeProvider } from "@fastify/type-provider-zod";
import { authController } from "../controllers/auth.controller.js";
import { userSchema } from "../schemas/auth.schema.js";

async function authRoutes(app: FastifyInstance) {
    const server = app.withTypeProvider<ZodTypeProvider>()

    server.post('/register', {schema: {body: userSchema.registerSchema}}, authController.register)
    server.post('/login', {schema: {body: userSchema.loginSchema}}, authController.login)
}

export {authRoutes}