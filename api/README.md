# ApiCenar (`dinner/api`)

API RESTful construida con **Node.js**, **Express 5**, **Mongoose**, **JWT (`jsonwebtoken`)**, **`express-validator`**, **Multer**, **Swagger (`swagger-jsdoc` + `swagger-ui-express`)** y el **SDK oficial de Resend (`resend`)**.

## Requisitos y ejecución

- Node.js 22 o posterior y `npm`.
- MongoDB disponible para los entornos `development` y `qa` (bases de datos separadas).

```sh
npm install
```

Copia `.env.example` a `.env` si aún no existe y ajusta las variables:

```dotenv
PORT=4000
NODE_ENV=development
APP_URL=http://localhost:4000
CORS_ORIGIN=*

DEV_MONGODB_URI=mongodb://127.0.0.1:27017/apicenar_dev
QA_MONGODB_URI=mongodb://127.0.0.1:27017/apicenar_qa

JWT_SECRET=change_me_apicenar_jwt_secret
JWT_EXPIRES_IN=24h

RESEND_API_KEY=re_xxxxxxxxx
MAIL_FROM="ApiCenar <no-reply@eventia.com.do>"
```

Comandos disponibles:

```sh
npm run dev      # Inicia con nodemon en entorno development
npm start        # Inicia en entorno development (http://localhost:4000)
npm run qa       # Inicia en entorno QA (apicenar_qa)
```

Documentación interactiva OpenAPI 3.0.3:
- Swagger UI: `http://localhost:4000/api-docs` (también disponible en `/api/docs`)
- Especificación JSON: `http://localhost:4000/api/docs.json`
- Healthcheck: `GET http://localhost:4000/api/health`

## Pruebas

```sh
npm test         # Suite smoke en development (MAIL_MODE=mock)
npm run test:qa  # Suite smoke en qa (MAIL_MODE=mock)
```

Ejecuta la suite usando `node:test`, un directorio temporal aislado para cargas Multer y `MAIL_MODE=mock` para el servicio de correo Resend.

## Estructura MVC

- `src/config`: variables de entorno (`development` / `qa`), conexión Mongoose, configuración OpenAPI/Swagger y cliente Resend.
- `src/models`: modelos Mongoose auto-cargados desde `src/models/index.js`.
- `src/services`: servicios de dominio y envío de correos con Resend (`eventia.com.do`).
- `src/controllers`: controladores REST auto-cargados desde `src/controllers/index.js`.
- `src/routes`: rutas auto-registradas bajo `/api` (`src/routes/index.routes.js`) con anotaciones `@openapi`.
- `src/middlewares`: autenticación JWT (`authenticateJwt`), autorización por rol (`authorizeRoles`), Multer, `express-validator` y manejo global de errores JSON.
- `src/utils`: utilidades de JWT, contraseñas (`bcryptjs`), paginación estándar (`page`, `pageSize`, `search`, `sortBy`, `sortDirection`) y `AppError`.
- `tests`: pruebas automatizadas con `node:test`.
