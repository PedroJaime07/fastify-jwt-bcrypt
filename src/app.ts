import fastify from "fastify";
import { validatorCompiler, serializerCompiler } from "@fastify/type-provider-zod";
import { check, productsRoutes } from "./routes/products.routes.js";
import { errorsHandler } from "./errors/error-handler.js";
import { authRoutes } from "./routes/auth.routes.js";
import fastifyJwt from "@fastify/jwt";

const app = fastify()

app.setValidatorCompiler(validatorCompiler)
app.setSerializerCompiler(serializerCompiler)
app.setErrorHandler(errorsHandler.errorHandler)

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error("JWT_SECRET is not configured");
}

app.register(fastifyJwt, {
  secret: jwtSecret,
  sign: {
    expiresIn: "1h",
  },
});

app.register(check, {
    prefix: '/'
})
app.register(productsRoutes, {
    prefix: '/products', 
})

app.register(authRoutes, {
    prefix: '/auth'
})

export {app}