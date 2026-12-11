import type { FastifyRequest, FastifyReply } from "fastify";
import { authService } from "../services/auth.service.js";
import type { LoginSchema, RegisterSchema } from "../schemas/auth.schema.js";

async function register(request: FastifyRequest<{Body: RegisterSchema}>, reply: FastifyReply) {
    const user = await authService.register(request.body)
    return reply.code(201).send(user)

}

async function login(request: FastifyRequest<{Body: LoginSchema}>, reply: FastifyReply) {
    const user = await authService.login(request.body)
    const token = await reply.jwtSign({sub: String(user.id)})

    return reply.code(200).send({token, user})
}

export const authController = {register, login}