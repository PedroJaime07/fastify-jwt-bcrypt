# TEST SPECIFICATION

## 1. Contexto técnico

- Linguagem: Typescript
- Framework: Fastify
- ORM: Prisma 
- Banco de dados: PostgreSQL
- Biblioteca de testes: Vitest
- Tipo de teste: Teste HTTP com repositories mockados
- Cliente HTTP de teste: app.inject()
- Sistema de módulos: ESM
- Biblioteca de validação: Zod
- Autenticação: JWT
- Autorização: RBAC
- Caminho da aplicação: src/app.ts
- Forma de exportação da aplicação: export { app }
- Diretório de testes: src/tests
- Diretório de factories: src/tests/factories
- Configuração do ambiente de testes: vitest.config.ts
- Comando de execução: npm test

## 2. Funcionalidade

- Nome: RBAC testes
- Descrição: Teste de role para USER e ADMIN
- Arquivo de teste a ser criado: src/tests/rbac.test.ts
- Endpoints:
    - GET /products
    - GET /products/:id
    - POST /products
    - PUT /products/:id
    - DELETE /products/:id
- Autenticação obrigatória: JWT
- Permissões necessárias: RBAC

## 3. Dependências e mocks

| Caminho do arquivo | Exportação | Métodos | Retorno padrão |
|---|---|---|---|
|src/repositories/products.repository.ts | productsRepositories | findAll | produtos, {id, name, description, price, createdAt} |
|src/repositories/products.repository.ts | productsRepositories | findById | produto, {id, name, description, price, createdAt} |
|src/repositories/products.repository.ts | productsRepositories | createProduct | produto, {id, name, description, price, createdAt} |
|src/repositories/products.repository.ts | productsRepositories | updateProduct | Produto alterado com o mesmo dados dos outros |
|src/repositories/products.repository.ts | productsRepositories |  deleteProduct | produto excluído, {id, name, description, price, createdAt} (o controller monta a mensagem `Produto ${product.name} excluído com sucesso`) |
|src/repositories/users.repository.ts | usersRepositories | findById | `{ id, role }` do usuário do token, ou `null` se o usuário não existir (usado pelo RBAC em `requireRole`) |
|src/repositories/users.repository.ts | usersRepositories | findByEmail, createUser | `vi.fn()` sem retorno (não usados neste teste) |

## 4. Estrutura dos dados

### 4.1. Tipo da entidade User

```typescript
import type { User } from "../../generated/prisma/client.js";
```

### 4.2. Usuário e Produto retornado pelo repository

```typescript
{
  id: 1,
  name: "Pedro",
  email: "pedro@example.com",
  password: passwordHash,
  role: "USER",
  createdAt: new Date("2026-01-01T10:00:00.000Z")
}
```

```typescript
{
  id: 1,
  name: "Notebook",
  description: "16GB RAM",
  price: new Prisma.Decimal("3500.00"),
  createdAt: new Date("2026-01-01T10:00:00Z")
}
```

O passwordHash deve ser gerado utilizando o bcrypt real, a partir da senha "12345678".

### 4.3. Payload de cadastro — RegisterData

```typescript
{
  name: "Pedro",
  email: "pedro@example.com",
  password: "12345678"
}
```

### 4.4. Payload de login — LoginData

```typescript
{
  email: "pedro@example.com",
  password: "12345678"
}
```

### 4.5. Resposta esperada do cadastro — 201

```json
{
  "id": 1,
  "name": "Pedro",
  "email": "pedro@example.com",
  "createdAt": "2026-01-01T10:00:00.000Z"
}
```

### 4.6. Resposta esperada do login — 200

```typescript
{
  token: "JWT válido gerado pela aplicação",
  user: {
    id: 1,
    name: "Pedro",
    email: "pedro@example.com"
  }
}
```

### 4.7. Payload do JWT

```typescript
{
  sub: "1"
}
```

O JWT também possui os campos iat e exp gerados automaticamente.

### 4.8. Factories

- `src/tests/factories/product.factory.ts` — `makeProduct(overrides)`: produto "Notebook". Nos testes de RBAC é usado com `createdAt: new Date("2026-01-01T10:00:00Z")`.
- `src/tests/factories/user.factory.ts` — `makeUser(overrides)`: usuário "Pedro" com `role: "USER"` e `password` gerado com bcrypt real a partir de "12345678".

Usuários usados nos testes:

| Usuário | id | email | role | Token |
|---|---|---|---|---|
| Pedro | 1 | pedro@example.com | USER | `app.jwt.sign({ sub: "1" })` |
| Admin | 2 | admin@example.com | ADMIN | `app.jwt.sign({ sub: "2" })` |
| Inexistente | 999 | — | — | `app.jwt.sign({ sub: "999" })` (findById retorna `null`) |

### 4.10. Payload e resposta padrão de produto

Payload válido de cadastro:

```typescript
{
  name: "Notebook",
  description: "16GB RAM",
  price: "3500.00"
}
```

Resposta esperada (preço serializado como string — RN06):

```json
{
  "id": 1,
  "name": "Notebook",
  "description": "16GB RAM",
  "price": "3500.00",
  "createdAt": "2026-01-01T10:00:00.000Z"
}
```

Payload de edição usado no PUT: `{ name: "Notebook Pro", price: "4000.00" }`.

### 4.9. Tipos existentes

```typescript
import type {
  RegisterSchema,
  LoginSchema
} from "../schemas/auth.schema.js";
```

```typescript
import type {
  CreateProductData, UpdateproductData
} from "../schemas/products.schema.js";
```

## 5. Regras de negócio

| ID | Regra de negócio |
|---|---|
| RN01 | Somente usuários autenticados podem consultar produtos. |
| RN02 | Somente ADMIN pode cadastrar, editar e excluir produtos.|
| RN03 | O nome do produto é obrigatório. |
| RN04 | O preço deve ser maior ou igual a zero. |
| RN05 | Produtos inexistentes devem retornar 404. |
| RN06 | O preço deve ser serializado como string decimal. |
| RN07 | A exclusão bem-sucedida deve retornar 200 e com mensagem Produto ${product.name} excluído com sucesso. |

## 6. Cenários de teste

| ID | Método/Endpoint | Cenário | Entrada | Autenticação/Role | Retorno do mock | Resultado esperado |
|---|---|---|---|---|---|---|
| CT01 | GET /products | Listar produtos (RN01, RN06) | — | JWT válido / USER | findAll retorna [produto] | 200 e array com o produto (preço `"3500.00"` string); RBAC (`usersRepositories.findById`) não chamado |
| CT02 | GET /products | Lista vazia (RN01) | — | JWT válido / USER | findAll retorna [] | 200 e [] |
| CT03 | GET /products/99 | Produto inexistente (RN05) | id = 99 | JWT válido / USER | findById retorna null | 404 e `{ message: "Product not found" }`; findById chamado com 99 |
| CT04 | POST /products | Cadastro autorizado (RN02, RN06) | Payload válido | JWT válido / ADMIN | usersRepositories.findById retorna ADMIN; createProduct retorna produto | 201 e produto; findById chamado com 2; createProduct chamado com o payload |
| CT05 | POST /products | Cadastro proibido (RN02) | Payload válido | JWT válido / USER | usersRepositories.findById retorna USER | 403 e `{ message: "Forbidden" }`; createProduct não chamado |
| CT06 | POST /products | Nome ausente (RN03) | Payload sem `name` | JWT válido / ADMIN | Repository de produtos não chamado | 400 |
| CT07 | GET /products | Sem autenticação (RN01) | — | Sem token | Repositories não chamados | 401 e `{ message: "Unauthorized" }` |
| CT08 | DELETE /products/1 | Exclusão autorizada (RN07) | id = 1 | JWT válido / ADMIN | usersRepositories.findById retorna ADMIN; deleteProduct retorna produto | 200 e `{ message: "Produto Notebook excluído com sucesso" }`; deleteProduct chamado com 1 |
| CT09 | GET /products | Token inválido (RN01) | — | `Bearer token-invalido` | findAll não chamado | 401 e `{ message: "Unauthorized" }` |
| CT10 | GET /products | ADMIN também consulta (RN01) | — | JWT válido / ADMIN | findAll retorna [produto] | 200 e array com o produto |
| CT11 | GET /products/1 | Buscar produto por ID (RN01, RN06) | id = 1 | JWT válido / USER | findById retorna produto | 200 e produto (preço string); findById chamado com 1 |
| CT12 | GET /products/1 | Sem autenticação (RN01) | id = 1 | Sem token | findById não chamado | 401 |
| CT13 | POST /products | Sem autenticação (RN02) | Payload válido | Sem token | usersRepositories.findById e createProduct não chamados | 401 |
| CT14 | POST /products | Usuário do token não existe (RN02) | Payload válido | JWT válido / sub = "999" | usersRepositories.findById retorna null | 401; findById chamado com 999; createProduct não chamado |
| CT15 | POST /products | Preço igual a zero (RN04) | Payload com `price: "0.00"` | JWT válido / ADMIN | createProduct retorna produto com preço 0.00 | 201 e produto com `price: "0.00"` |
| CT16 | POST /products | Preço negativo (RN04) | Payload com `price: "-1.00"` | JWT válido / ADMIN | createProduct não chamado | 400 |
| CT17 | PUT /products/1 | Edição autorizada (RN02, RN06) | `{ name: "Notebook Pro", price: "4000.00" }` | JWT válido / ADMIN | updateProduct retorna produto alterado | 200 e produto alterado; updateProduct chamado com (1, payload) |
| CT18 | PUT /products/1 | Edição proibida (RN02) | Payload de edição | JWT válido / USER | usersRepositories.findById retorna USER | 403 e `{ message: "Forbidden" }`; updateProduct não chamado |
| CT19 | PUT /products/1 | Sem autenticação (RN02) | Payload de edição | Sem token | usersRepositories.findById e updateProduct não chamados | 401 |
| CT20 | PUT /products/99 | Produto inexistente (RN05) | Payload de edição | JWT válido / ADMIN | updateProduct lança Prisma P2025 | 404 e `{ message: "Product not found" }` |
| CT21 | DELETE /products/1 | Exclusão proibida (RN02) | id = 1 | JWT válido / USER | usersRepositories.findById retorna USER | 403 e `{ message: "Forbidden" }`; deleteProduct não chamado |
| CT22 | DELETE /products/1 | Sem autenticação (RN02) | id = 1 | Sem token | usersRepositories.findById e deleteProduct não chamados | 401 |
| CT23 | DELETE /products/99 | Produto inexistente (RN05) | id = 99 | JWT válido / ADMIN | deleteProduct lança Prisma P2025 | 404 e `{ message: "Product not found" }` |

Observação: no Fastify a validação Zod do corpo roda antes do `preHandler` (RBAC). Por isso, um payload inválido retorna 400 antes de a role ser verificada.

## 7. Ciclo de vida dos testes

- Inicialização da aplicação: `beforeAll` → `await app.ready()` e geração dos tokens com `app.jwt.sign`.
- Configuração dos mocks: `vi.mock` dos repositories de produtos e usuários antes do import do `app`; no `beforeEach`, retornos padrão (findAll → [produto], findById/createProduct/updateProduct/deleteProduct → produto, usersRepositories.findById → `{ id, role }` ou `null`).
- Limpeza dos mocks: `beforeEach` → `vi.clearAllMocks()`; sobrescritas pontuais com `mockResolvedValueOnce` / `mockRejectedValueOnce`.
- Encerramento da aplicação: `afterAll` → `await app.close()`.

## 8. Restrições

- Arquivos autorizados para criação: src/tests/rbac.test.ts, src/tests/factories/user.factory.ts
- Arquivos autorizados para alteração: src/tests/rbac.test.ts, src/tests/factories/user.factory.ts
- Dependências que devem ser mockadas: repositories 
- Dependências que não devem ser mockadas: validação Zod, autenticação JWT e autorização RBAC
- Acesso ao banco real: não permitido.
- Alterações no código de produção: não permitidas.
- Instalação de dependências: não permitida sem autorização.