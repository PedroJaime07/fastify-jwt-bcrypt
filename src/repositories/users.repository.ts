import {prisma} from '../lib/prisma.js'
import { RegisterSchema } from '../schemas/auth.schema.js'

async function findByEmail(email: string) {
    return prisma.user.findUnique({
        where: {email}
    })
}

async function findById(id: number) {
    return prisma.user.findUnique({
        where: {id},
        select: {id: true, role: true}
    })
}

async function createUser(data: RegisterSchema) {
    return prisma.user.create({data})
}

export const usersRepositories = {findByEmail, findById, createUser}