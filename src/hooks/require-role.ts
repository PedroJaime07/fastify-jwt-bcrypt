import type { FastifyRequest, FastifyReply } from "fastify";
import type { Role } from "../../generated/prisma/enums.js";
import { usersRepositories } from "../repositories/users.repository.js";
import { AppError } from "../errors/app-error.js";

function requireRole(allowedRole: Role[]) {
    return async function(request: FastifyRequest, reply: FastifyReply) {
        const userId = Number(request.user.sub) 

        if(!Number.isSafeInteger(userId) || userId <= 0) {
            throw new AppError('Unauthorized', 401)
        }

        const user = await usersRepositories.findById(userId)

        if(!user) {
            throw new AppError('Unauthorized', 401)
        }

        if(!allowedRole.includes(user.role)) {
            throw new AppError("Forbidden", 403)
        }
    }
}

export {requireRole}