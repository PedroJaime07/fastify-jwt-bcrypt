import bcrypt from 'bcrypt'
import { usersRepositories } from '../repositories/users.repository.js'
import type { RegisterSchema, LoginSchema } from '../schemas/auth.schema.js'
import { AppError } from '../errors/app-error.js'

async function register(data: RegisterSchema) {
    const {name, email, password} = data

    const normalizeEmail = email.trim().toLowerCase()
    const existingEmail = await usersRepositories.findByEmail(normalizeEmail)

    if(existingEmail) {
        throw new AppError('Email already registered', 409)
    }

    const salt = await bcrypt.genSalt(12)
    const hashPassword = await bcrypt.hash(password, salt)

    const user = await usersRepositories.createUser({name, email: normalizeEmail, password: hashPassword})

    return {email: user.email, name: user.name, createdAt: user.createdAt}
}

async function login(data: LoginSchema) {
    const {email, password} = data
    const normalizeEmail = email.trim().toLowerCase()
    const user = await usersRepositories.findByEmail(normalizeEmail)

    if(!user) {
        throw new AppError('Invalid Credentials', 401)
    }

    const isMatch = await bcrypt.compare(password, user.password)

    if(!isMatch) {
        throw new AppError('Invalid Credentials', 401)
    }

    return {id: user.id, email: user.email, name: user.name}
}

export const authService = {register, login}