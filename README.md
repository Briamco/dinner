# Dinner (AppCenar & ApiCenar)

Repositorio de la plataforma de pedidos de deliveries a comercios, organizado en **dos proyectos independientes de Express 5** bajo arquitectura MVC y persistencia en **MongoDB (Mongoose)**:

- [`webapp/`](./webapp) — **AppCenar**: Aplicación web MVC renderizada en servidor con Handlebars (`hbs`), Tailwind CSS 4, sesiones (`express-session` + `connect-mongo`), Multer, `express-validator` y Resend SDK (`eventia.com.do`).
- [`api/`](./api) — **ApiCenar**: API RESTful con autenticación JWT, autorización por roles, documentación OpenAPI/Swagger, Multer, `express-validator` y Resend SDK (`eventia.com.do`).
- [`docs/`](./docs) — Documentación funcional y técnica de referencia (`webapp.md` y `api.md`).

## Requisitos previos

- **Node.js 22** o posterior y **npm**.
- **MongoDB** (bases de datos separadas para los entornos `development` y `qa`).
- Clave de API de **Resend** con el dominio verificado **`eventia.com.do`** para envío real de correos.

## Instalación y configuración rápida

Cada subproyecto tiene su propio `package.json`, `.env` y ciclo de ejecución:

### 1. Webapp (`AppCenar`)

```sh
cd webapp
npm install
cp .env.example .env
```

Edita `webapp/.env` según tu entorno (`DEV_MONGODB_URI`, `QA_MONGODB_URI`, `SESSION_SECRET`, `RESEND_API_KEY`, `MAIL_FROM`).

```sh
npm run dev      # Recarga automática de servidor y Tailwind CSS (development)
npm start        # Compila CSS y ejecuta development (http://localhost:3001)
npm run qa       # Compila CSS y ejecuta QA (apunta a appcenar_qa)
npm test         # Pruebas smoke en development (MAIL_MODE=mock, SESSION_STORE=memory)
npm run test:qa  # Pruebas smoke en QA
```

### 2. API (`ApiCenar`)

```sh
cd api
npm install
cp .env.example .env
```

Edita `api/.env` según tu entorno (`DEV_MONGODB_URI`, `QA_MONGODB_URI`, `JWT_SECRET`, `RESEND_API_KEY`, `MAIL_FROM`).

```sh
npm run dev      # Recarga automática con nodemon (development)
npm start        # Ejecuta development (http://localhost:4000)
npm run qa       # Ejecuta QA (apunta a apicenar_qa)
npm test         # Pruebas smoke en development (MAIL_MODE=mock)
npm run test:qa  # Pruebas smoke en QA
```

Al iniciar la API, la documentación interactiva estará disponible en `http://localhost:4000/api/docs` (y el JSON OpenAPI en `http://localhost:4000/api/docs.json`).

## Entornos (`development` y `qa`)

Ambos proyectos gestionan entornos multiplataforma con `dotenv` y `cross-env`:

- `development` y `qa` apuntan a bases de datos MongoDB distintas (`appcenar_dev` / `appcenar_qa` para `webapp`; `apicenar_dev` / `apicenar_qa` para `api`).
- Puedes sobreescribir variables por entorno creando un archivo `.env.development` o `.env.qa` (ignorados por Git).

## Estructura general

```text
dinner/
├── api/          # Proyecto Express REST API (ApiCenar)
├── webapp/       # Proyecto Express + HBS (AppCenar)
└── docs/         # Especificaciones funcionales y técnicas
```
