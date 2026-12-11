import type { FastifyRequest, FastifyReply } from "fastify";
import { AppError } from "../errors/app-error.js";

async function verifyJwt(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch (error) {
    throw new AppError('Unauthorized', 401)
  }
}

export { verifyJwt };
