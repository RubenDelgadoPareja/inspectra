# @inspectra/web

Frontend de Inspectra — Next.js 16, App Router, Tailwind CSS v4, shadcn/ui.

## Requisitos

- Node.js 20.19+, 22.13+ o 24.11+
- pnpm >= 9

## Setup

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

Disponible en: http://localhost:3000

## Variables de entorno

| Variable               | Descripción             |
|------------------------|-------------------------|
| `API_URL`              | URL base del backend; solo la usa el servidor de Next.js |

## Estructura de carpetas

```
src/
├── domain/           # Entidades, value objects, interfaces de repositorio
├── application/      # Casos de uso, DTOs, puertos
├── infrastructure/   # Adaptadores externos, APIs, storage
├── presentation/     # Componentes UI reutilizables, layouts compartidos
└── app/              # App Router de Next.js (páginas y layouts — capa de presentación)
```
