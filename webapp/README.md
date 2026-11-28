# AppCenar (`dinner/webapp`)

Aplicación web MVC para la gestión de pedidos de deliveries a comercios. Construida con **Node.js**, **Express 5**, **Mongoose**, **Handlebars (`hbs`)**, **Tailwind CSS 4**, **Multer**, **`express-validator`**, **`express-session` (`connect-mongo`)** y el **SDK oficial de Resend (`resend`)**.

La interfaz utiliza la tipografía local **Nunito** en `public/fonts` (licencia SIL Open Font License en `public/fonts/OFL.txt`) y formatea los montos en pesos dominicanos (`RD$`).

## Requisitos y ejecución

- Node.js 22 o posterior y `npm`.
- MongoDB disponible para los entornos `development` y `qa` (bases de datos separadas).

```sh
npm install
```

Copia `.env.example` a `.env` si aún no existe y ajusta las variables:

```dotenv
PORT=3001
NODE_ENV=development
APP_URL=http://localhost:3001

DEV_MONGODB_URI=mongodb://127.0.0.1:27017/appcenar_dev
QA_MONGODB_URI=mongodb://127.0.0.1:27017/appcenar_qa

SESSION_SECRET=change_me_appcenar_session_secret
SESSION_COOKIE_NAME=appcenar.sid
SESSION_STORE=mongo

RESEND_API_KEY=re_xxxxxxxxx
MAIL_FROM="AppCenar <no-reply@eventia.com.do>"
```

Comandos disponibles:

```sh
npm run dev      # Recarga servidor y CSS automáticamente (development)
npm start        # Compila CSS y ejecuta development en http://localhost:3001
npm run qa       # Compila CSS y ejecuta QA (appcenar_qa)
npm run css      # Compila src/input.css hacia public/css/style.css
```

## Pruebas

```sh
npm test         # Suite smoke en development (SESSION_STORE=memory, MAIL_MODE=mock)
npm run test:qa  # Suite smoke en qa (SESSION_STORE=memory, MAIL_MODE=mock)
```

Ejecuta la suite usando `node:test`, un directorio temporal aislado para archivos subidos con Multer y el servicio de correo en modo simulado (`MAIL_MODE=mock`) para no enviar correos reales.

## Estructura MVC

- `src/config`: variables de entorno (`development` / `qa`), conexión Mongoose, sesiones MongoDB (`connect-mongo`) y cliente Resend.
- `src/models`: modelos Mongoose auto-cargados desde `src/models/index.js`.
- `src/services`: lógica de negocio y envío de correos transaccionales vía Resend (`eventia.com.do`).
- `src/controllers`: controladores MVC auto-cargados desde `src/controllers/index.js`.
- `src/routes`: rutas Express auto-registradas (`src/routes/index.routes.js`).
- `src/middlewares`: sesiones y roles (`requireAuth`, `requireGuest`, `requireRole`), Multer (`profiles`, `commerces`, `products`, `commerce-types`), `express-validator` y manejo de errores (`403`/`404`/`500`).
- `src/views`: plantillas Handlebars extendiendo `layouts/layout.hbs`.
- `public`: CSS compilado, JS progresivo, fuentes locales, SVGs y directorio de subidas (`/uploads`).
- `tests`: pruebas automatizadas con `node:test`.
