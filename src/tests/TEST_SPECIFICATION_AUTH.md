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
- Autorização: 
- Caminho da aplicação: src/app.ts
- Forma de exportação da aplicação: export { app }
- Diretório de testes: src/tests
- Diretório de factories: src/tests/factories
- Configuração do ambiente de testes: vitest.config.ts
- Comando de execução: npm test

## 2. Funcionalidade

- Nome: login e registro de usuarios
- Descrição: login e registro de usuarios com role admin e user
- Arquivo de teste a ser criado: src/tests/auth.test.ts
- Endpoints:
    - POST /auth/register
    - POST /auth/login
- Autenticação obrigatória: não
- Permissões necessárias: nenhuma

## 3. Dependências e mocks

| Caminho do arquivo | Exportação | Métodos | Retorno padrão |
|---|---|---|---|
|src/repositories/users.repository.ts | usersRepositories | findByEmail | null |
|src/repositories/users.repository.ts | usersRepositories | createUser | Usuário criado |
|src/repositories/users.repository.ts | usersRepositories | findById | null |
|src/repositories/products.repository.ts | productsRepositories | findAll, findById, createProduct, update, remove | Sem retorno configurado |

## 4. Estrutura dos dados

### 4.1. Tipo da entidade User

```typescript
import type { User } from "../../generated/prisma/client.js";
```

### 4.2. Usuário retornado pelo repository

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

Não há factory de usuários implementada até o momento.

### 4.9. Tipos existentes

```typescript
import type {
  RegisterData,
  LoginData
} from "../schemas/auth.schema.js";
```

## 5. Regras de negócio

| ID | Regra de negócio |
|---|---|
| RN01 | Cadastrar usuário onde não tenha email já cadastrado|
| RN02 | Cadastro ok retornar 201, email, name, createdAt|
| RN03 | Cadastro com um email já cadastrado retornar 409 e mensagem 'Email already registered'|
| RN04 | Login com email e senha corretas, retornar 200, token e user|
| RN05 | Login com email ou senha incorretas, retornar 401 com mensagem 'Invalid Credentials'|

## 6. Cenários de teste

| ID | Método/Endpoint | Cenário | Entrada | Autenticação/Role | Retorno do mock | Resultado esperado |
|---|---|---|---|---|---|---|
| CT01 | POST/auth/register | cadastro válido | | | | 201|
| CT02 | POST/auth/register| cadastro inválido | | | | 409 |
| CT03 | POST/auth/login | login válido | | | | 200 |
| CT04 | POST/auth/login | login inválido | | | | 401 |

## 7. Ciclo de vida dos testes

- Inicialização da aplicação:
- Configuração dos mocks:
- Limpeza dos mocks:
- Encerramento da aplicação:

## 8. Restrições

- Arquivos autorizados para criação: src/tests/auth.test.ts
- Arquivos autorizados para alteração: src/tests/auth.test.ts
- Dependências que devem ser mockadas: repositories 
- Dependências que não devem ser mockadas: validação Zod, autenticação JWT e autorização RBAC
- Acesso ao banco real: não permitido.
- Alterações no código de produção: não permitidas.
- Instalação de dependências: não permitida sem autorização.