import type { FastifyError, FastifyRequest, FastifyReply } from "fastify";
import { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "./app-error.js";

function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (error instanceof AppError) {
    return reply.code(error.statusCode).send({
      message: error.message,
    });
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code == "P2025"
  ) {
    return reply.code(404).send({ message: "Product not found" });
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return reply.code(409).send({
      message: "Resource already exists",
    });
  }

  if (
    typeof error.statusCode === "number" &&
    error.statusCode >= 400 &&
    error.statusCode < 500
  ) {
    return reply.code(error.statusCode).send({ message: error.message });
  }

  request.log.error(error);

  return reply.code(500).send({ message: "Internal server error" });
}

export const errorsHandler = { errorHandler };
