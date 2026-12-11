import { PrismaClient } from '../../generated/prisma/client.js'
import { PrismaPg } from '@prisma/adapter-pg'

const connectionString = process.env.DATABASE_URL

if(!connectionString) {
    throw new Error('DATABASE não configurado')
}

const adapter = new PrismaPg({connectionString})

const prisma = new PrismaClient({adapter})

export {prisma}