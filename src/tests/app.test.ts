import {describe, it, expect, vi} from "vitest"

vi.hoisted(() => {
    process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
})

import {app} from '../app.js'


describe('Fastify App', () => {
    it('deve retornar 404 para uma rota inexistente', async () => {
        const response = await app.inject({
            method: 'GET',
            url: '/rota-inexistente'
        })

        expect(response.statusCode).toBe(404)
    })
})

vi.mock("../repositories/users.repository.js", () => ({
  usersRepositories: {
    findByEmail: vi.fn(),
    createUser: vi.fn(),
    findById: vi.fn(),
  },
}));