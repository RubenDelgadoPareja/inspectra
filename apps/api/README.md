# @inspectra/api

Backend de Inspectra — NestJS 11, TypeScript, Clean Architecture.

## Requisitos

- Node.js 20.19+, 22.13+ o 24.11+
- pnpm >= 9

## Setup

```bash
cp .env.example .env          # y define JWT_SECRET
pnpm install
docker compose -f ../../docker-compose.yml up -d --wait
pnpm migration:run
pnpm dev
```

Disponible en: http://localhost:3001

## Endpoints

| Método | Ruta      | Descripción           |
|--------|-----------|-----------------------|
| GET    | /health   | Estado de la API (público) |
| POST   | /api/auth/register | Registro; crea usuario y workspace (público) |
| POST   | /api/auth/login | Login; devuelve `accessToken` (público) |
| GET    | /api/workspaces | Workspace del usuario autenticado |
| POST   | /api/workspaces/:workspaceId/websites | Añade un sitio web |
| GET    | /api/workspaces/:workspaceId/websites | Lista los sitios web |
| GET    | /api/websites/:id | Devuelve un sitio web |
| POST   | /api/websites/:websiteId/analyses | Inicia un análisis (202) |
| GET    | /api/websites/:websiteId/analyses/latest | Último análisis con sus hallazgos |
| DELETE | /api/websites/:id | Elimina un sitio web |

## Variables de entorno

| Variable       | Descripción                  |
|----------------|------------------------------|
| `PORT`         | Puerto del servidor (3001)   |
| `NODE_ENV`     | Entorno (development/production) |
| `DATABASE_URL` | Conexión a PostgreSQL        |
| `JWT_SECRET`   | Secreto para firmar los JWT  |
| `REDIS_URL`    | Conexión a Redis (cola de análisis) |

## Worker de análisis

Los análisis se ejecutan en un proceso aparte de la API. En desarrollo, `pnpm dev` arranca ambos en el mismo proceso. En producción son dos:

```bash
pnpm start:prod     # API
pnpm start:worker   # worker
```

Toda conexión a los sitios analizados debe pasar por `SafeClient`, que solo permite direcciones públicas. Redis necesita `maxmemory-policy noeviction`.

## Estructura de carpetas

```
src/
├── domain/           # Entidades, value objects, interfaces de repositorio
├── application/      # Casos de uso, DTOs, puertos
├── infrastructure/   # DB, APIs externas, adaptadores de framework
└── presentation/     # Controladores, módulos NestJS, bootstrap
```
