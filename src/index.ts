import { app } from "./app.js";

const PORT = Number(process.env.PORT)

async function start() {
    try {
        await app.listen({port: PORT})
        console.log(`🚀 Servidor rodando na porta ${PORT}`)
    } catch (error) {
        app.log.error(error)
        process.exit(1)
    }
}

start()