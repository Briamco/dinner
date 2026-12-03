# Proyecto final - ApiCenar

![Logo del ITLA](imagenes/logo-itla-api.png)

[2026] Documento Funcional

**Versión 1.0**  
20 de Marzo, 2026

© Itla 2026  
Autopista Las Américas, Km. 27, PCSD,  
La Caleta, Boca Chica 11606.

## Índice

- [Objetivo general](#objetivo-general)
- [Funcionalidades del API](#funcionalidades-del-api)
  - [Seguridad](#seguridad)
  - [Convenciones generales del API](#convenciones-generales-del-api)
- [Módulo: Auth](#módulo-auth)
  - [Seguridad](#seguridad-1)
  - [Listado de endpoints de este módulo](#listado-de-endpoints-de-este-módulo)
    - [1. Login](#1-login)
    - [2. Register client](#2-register-client)
    - [3. Register delivery](#3-register-delivery)
    - [4. Register commerce](#4-register-commerce)
    - [5. Confirm email](#5-confirm-email)
    - [6. Forgot password](#6-forgot-password)
    - [7. Reset password](#7-reset-password)
- [Módulo: Account](#módulo-account)
  - [Seguridad](#seguridad-2)
  - [Listado de endpoints](#listado-de-endpoints)
    - [1. Get authenticated profile](#1-get-authenticated-profile)
    - [2. Update authenticated profile](#2-update-authenticated-profile)
- [Módulo: Commerce catalog para Client](#módulo-commerce-catalog-para-client)
  - [Seguridad](#seguridad-3)
  - [Listado de endpoints](#listado-de-endpoints-1)
    - [1. Get commerce types](#1-get-commerce-types)
    - [2. Get commerces by type](#2-get-commerces-by-type)
    - [3. Get commerce catalog](#3-get-commerce-catalog)
- [Módulo: Orders](#módulo-orders)
  - [Seguridad](#seguridad-4)
  - [Endpoints para Client](#endpoints-para-client)
    - [1. Create order](#1-create-order)
    - [2. Get my orders](#2-get-my-orders)
    - [3. Get my order detail](#3-get-my-order-detail)
  - [Endpoints para Commerce](#endpoints-para-commerce)
    - [4. Get commerce orders](#4-get-commerce-orders)
    - [5. Get commerce order detail](#5-get-commerce-order-detail)
    - [6. Assign delivery automatically](#6-assign-delivery-automatically)
  - [Endpoints para Delivery](#endpoints-para-delivery)
    - [7. Get delivery orders](#7-get-delivery-orders)
    - [8. Get delivery order detail](#8-get-delivery-order-detail)
    - [9. Complete order](#9-complete-order)
- [Módulo: Addresses](#módulo-addresses)
  - [Seguridad](#seguridad-5)
  - [Listado de endpoints](#listado-de-endpoints-2)
    - [1. Get my addresses](#1-get-my-addresses)
    - [2. Get address by id](#2-get-address-by-id)
    - [3. Create address](#3-create-address)
    - [4. Update address](#4-update-address)
    - [5. Delete address](#5-delete-address)
- [Módulo: Favorites](#módulo-favorites)
  - [Seguridad](#seguridad-6)
  - [Listado de endpoints](#listado-de-endpoints-3)
    - [1. Get my favorites](#1-get-my-favorites)
    - [2. Add favorite](#2-add-favorite)
    - [3. Remove favorite](#3-remove-favorite)
- [Módulo: Categories](#módulo-categories)
  - [Seguridad](#seguridad-7)
  - [Listado de endpoints](#listado-de-endpoints-4)
    - [1. Get my categories](#1-get-my-categories)
    - [2. Get category by id](#2-get-category-by-id)
    - [3. Create category](#3-create-category)
    - [4. Update category](#4-update-category)
    - [5. Delete category](#5-delete-category)
- [Módulo: Products](#módulo-products)
  - [Seguridad](#seguridad-8)
  - [Listado de endpoints](#listado-de-endpoints-5)
    - [1. Get my products](#1-get-my-products)
    - [2. Get product by id](#2-get-product-by-id)
    - [3. Create product](#3-create-product)
    - [4. Update product](#4-update-product)
    - [5. Delete product](#5-delete-product)
- [Módulo: Admin Dashboard](#módulo-admin-dashboard)
  - [Seguridad](#seguridad-9)
  - [Listado de endpoints](#listado-de-endpoints-6)
    - [1. Get dashboard metrics](#1-get-dashboard-metrics)
- [Módulo: Admin Users](#módulo-admin-users)
  - [Seguridad](#seguridad-10)
  - [Listado de endpoints](#listado-de-endpoints-7)
    - [1. Get clients](#1-get-clients)
    - [2. Get deliveries](#2-get-deliveries)
    - [3. Get commerces](#3-get-commerces)
    - [4. Get administrators](#4-get-administrators)
    - [5. Create administrator](#5-create-administrator)
    - [6. Update administrator](#6-update-administrator)
    - [7. Update user status](#7-update-user-status)
- [Módulo: Configurations](#módulo-configurations)
  - [Seguridad](#seguridad-11)
  - [Listado de endpoints](#listado-de-endpoints-8)
    - [1. Get configurations](#1-get-configurations)
    - [2. Get configuration by key](#2-get-configuration-by-key)
    - [3. Update configuration](#3-update-configuration)
- [Módulo: Commerce Types](#módulo-commerce-types)
  - [Seguridad](#seguridad-12)
  - [Listado de endpoints](#listado-de-endpoints-9)
    - [1. Get commerce types](#1-get-commerce-types-1)
    - [2. Get commerce type by id](#2-get-commerce-type-by-id)
    - [3. Create commerce type](#3-create-commerce-type)
    - [4. Update commerce type](#4-update-commerce-type)
    - [5. Delete commerce type](#5-delete-commerce-type)
- [Reglas globales de negocio más importantes](#reglas-globales-de-negocio-más-importantes)
- [Requerimientos técnico](#requerimientos-técnico)

## Objetivo general

Desarrollar una API RESTful utilizando Node.js y Express para la gestión integral de una plataforma de pedidos de comida (ApiCenar), permitiendo administrar usuarios, roles, comercios, productos, pedidos, direcciones y configuraciones del sistema.

El sistema debe implementar autenticación y autorización basada en JWT, garantizando el acceso seguro a los distintos módulos según el rol del usuario (Admin, Client, Delivery y Commerce), así como la correcta aplicación de las reglas de negocio definidas.

La API debe soportar operaciones completas de mantenimiento (CRUD), consultas eficientes con paginación, filtros y ordenamiento, así como el manejo de archivos mediante carga de imágenes y el envío de notificaciones por correo electrónico.

Adicionalmente, el proyecto debe asegurar la correcta separación de responsabilidades mediante arquitectura MVC, validación de datos en cada endpoint, documentación completa con Swagger y persistencia de datos en MongoDB, cumpliendo con todos los requerimientos funcionales y técnicos establecidos.

## Funcionalidades del API

### Seguridad

Este sistema tendrá cuatro roles: Admin, Client, Delivery y Commerce. La seguridad de los endpoints del API debe validarse mediante autenticación JWT Bearer. El sistema debe crear por defecto estos roles, además de un admin por defecto no modificable. Los usuarios se crean inicialmente inactivos, por lo que deben confirmar su cuenta antes de poder iniciar sesión. Si un usuario no está autenticado no puede acceder a los endpoints protegidos y debe recibir 401 Unauthorized. Si está autenticado pero intenta consumir endpoints de otro rol, debe recibir 403 Forbidden.

En todos los endpoints protegidos se debe incluir el encabezado:

`Authorization: Bearer {token_jwt}`

### Convenciones generales del API

- Todas las rutas, modelos y propiedades del request/response estarán en inglés.
- Todos los listados deben soportar, cuando aplique:
  - page
  - pageSize
  - search
  - filtros por campos relevantes
  - sortBy
  - sortDirection
- Las imágenes se manejarán en el mismo endpoint funcional usando multipart/form-data cuando corresponda.
- User es la entidad base del sistema. Commerce tendrá relación con User para guardar sus datos específicos.

## Módulo: Auth

### Seguridad

Los endpoints de login, registro, confirmación de cuenta, solicitud de recuperación de contraseña y reseteo de contraseña son públicos. Los endpoints de refresh/logout no se documentan aquí porque no fueron definidos en el requerimiento original.

### Listado de endpoints de este módulo

#### 1. Login

`POST /api/auth/login`

Descripción: Permite autenticarse con username o email y password. Si las credenciales son correctas, retorna un token JWT. Si la cuenta está inactiva, no permite el acceso.

**Body**

```json
{
  "userNameOrEmail": "admin@.com",
  "password": "P@ssw0rd!"
}
```

**Respuestas**

- 200 OK: autenticación exitosa.
- 400 Bad Request: faltan campos requeridos.
- 401 Unauthorized: credenciales inválidas o cuenta inactiva.

**Ejemplo de respuesta 200**

```json
{
  "token": "jwt_token_value",
  "expiresAt": "2026-03-15T20:00:00Z",
  "user": {
    "id": "user-id",
    "userName": "admin",
    "email": "admin@.com",
    "role": "Admin"
  }
}
```

#### 2. Register client

`POST /api/auth/register-client`

Descripción: Registra un usuario con rol Client. El usuario se crea inactivo y se envía un correo de activación. Los campos userName y email deben ser únicos. La imagen se envía en el mismo endpoint.

`Content-Type: multipart/form-data`

**Body**

- firstName (string, requerido)
- lastName (string, requerido)
- userName (string, requerido, único)
- email (string, requerido, único)
- password (string, requerido)
- confirmPassword (string, requerido)
- phone (string, requerido)
- profileImage (file, requerido)

**Reglas**

- password y confirmPassword deben coincidir.
- userName y email no pueden existir en el sistema.
- El usuario se registra con isActive = false.
- Debe generarse token de activación y enviarse por correo.

**Respuestas**

- 201 Created
- 400 Bad Request
- 409 Conflict: username o email ya existen.

#### 3. Register delivery

`POST /api/auth/register-delivery`

Descripción: Registra un usuario con rol Delivery. Se crea inactivo y con disponibilidad inicial libre para futuras asignaciones. La imagen se envía en el mismo endpoint.

`Content-Type: multipart/form-data`

**Body**

- firstName
- lastName
- userName
- email
- password
- confirmPassword
- phone
- profileImage

**Reglas**

- Las mismas validaciones del registro de client.
- El delivery se crea sin pedidos en proceso y por tanto disponible para futuras asignaciones cuando esté activo.

**Respuestas**

- 201 Created
- 400 Bad Request
- 409 Conflict

#### 4. Register commerce

`POST /api/auth/register-commerce`

Descripción: Registra un usuario con rol Commerce y crea su perfil relacionado de comercio. Se crea inactivo y se envía correo de activación. El logo se envía en el mismo endpoint.

`Content-Type: multipart/form-data`

**Body**

- userName (string, requerido, único)
- email (string, requerido, único)
- password (string, requerido)
- confirmPassword (string, requerido)
- name (string, requerido)
- description (string, opcional)
- phone (string, requerido)
- openingTime (string, requerido)
- closingTime (string, requerido)
- commerceTypeId (guid/int, requerido)
- logo (file, requerido)

**Reglas**

- password y confirmPassword deben coincidir.
- userName y email deben ser únicos.
- commerceTypeId debe existir.
- El comercio se crea inactivo.

**Respuestas**

- 201 Created
- 400 Bad Request
- 409 Conflict

#### 5. Confirm email

`POST /api/auth/confirm-email`

Descripción: Confirma la cuenta de usuario usando el token recibido por correo. Este endpoint es público.

**Body**

```json
{
  "token": "activation-token"
}
```

**Reglas**

- El token debe existir, ser válido y no estar expirado.
- Una vez usado, no puede reutilizarse.

**Respuestas**

- 200 OK
- 400 Bad Request: token inválido o expirado.
- 404 Not Found: token no encontrado.

#### 6. Forgot password

`POST /api/auth/forgot-password`

Descripción: Solicita la recuperación de contraseña usando username o email. Si el usuario existe, genera un token y envía correo.

**Body**

```json
{
  "userNameOrEmail": "user@.com"
}
```

**Respuestas**

- 200 OK
- 400 Bad Request

#### 7. Reset password

`POST /api/auth/reset-password`

Descripción: Permite establecer una nueva contraseña usando el token enviado por correo. El token queda invalidado luego de usarse.

**Body**

```json
{
  "token": "reset-token",
  "password": "NewP@ssw0rd!",
  "confirmPassword": "NewP@ssw0rd!"
}
```

**Respuestas**

- 200 OK
- 400 Bad Request

## Módulo: Account

### Seguridad

Todos los endpoints de este módulo requieren JWT. Pueden ser consumidos por cualquier usuario autenticado, pero el contenido retornado dependerá del rol. Para Commerce, el perfil debe incluir además los datos de su entidad relacionada.

### Listado de endpoints

#### 1. Get authenticated profile

`GET /api/account/me`

Descripción: Retorna el perfil del usuario autenticado. Si el usuario es Commerce, también retorna la información del commerce relacionado. Si es Delivery, puede retornar el indicador isAvailable.

**Respuestas**

- 200 OK
- 401 Unauthorized

#### 2. Update authenticated profile

`PATCH /api/account/me`

Descripción: Permite actualizar el perfil del usuario autenticado. El contrato exacto cambia según el rol. Se permite enviar imagen/logo en el mismo endpoint.

`Content-Type: multipart/form-data`

**Body para Client / Delivery**

- firstName
- lastName
- phone
- profileImage (opcional)

**Body para Commerce**

- email
- phone
- openingTime
- closingTime
- logo (opcional)

**Respuestas**

- 200 OK
- 400 Bad Request
- 401 Unauthorized

## Módulo: Commerce catalog para Client

### Seguridad

Todos los endpoints de este módulo requieren autenticación JWT con rol Client.

### Listado de endpoints

#### 1. Get commerce types

`GET /api/commerce-types`

Descripción: Obtiene el listado de tipos de comercio activos para mostrar en el home del cliente. Debe retornar nombre e icono.

**Parámetros de consulta**

- page
- pageSize
- search
- sortBy
- sortDirection

**Respuestas**

- 200 OK
- 401 Unauthorized
- 403 Forbidden

#### 2. Get commerces by type

`GET /api/commerce`

Descripción: Retorna el listado paginado de comercios activos. Permite filtrar por tipo de comercio y buscar por nombre. También puede marcar si cada comercio es favorito del cliente actual.

**Parámetros de consulta**

- commerceTypeId (requerido en la pantalla de filtro por tipo)
- search (opcional)
- page
- pageSize
- sortBy
- sortDirection

**Respuestas**

- 200 OK
- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden

#### 3. Get commerce catalog

`GET /api/commerce/{commerceId}/catalog`

Descripción: Retorna el catálogo de productos del comercio agrupado por categorías. Solo deben mostrarse productos activos del comercio activo indicado.

**Parámetros de ruta**

- commerceId

**Respuestas**

- 200 OK
- 404 Not Found
- 401 Unauthorized
- 403 Forbidden

## Módulo: Orders

### Seguridad

Este módulo requiere JWT. Hay endpoints para Client, Commerce, Delivery y Admin según corresponda. Los estados oficiales del pedido son: Pending, InProgress y Completed. No se contempla Canceled.

### Endpoints para Client

#### 1. Create order

`POST /api/orders`

Descripción: Crea un pedido directamente enviando la dirección y los productos seleccionados. No existe carrito persistente como recurso independiente. El sistema calcula subtotal, ITBIS y total. El pedido se crea en estado Pending.

**Body**

```json
{
  "addressId": "address-id",
  "items": [
    {
      "productId": "product-1",
      "quantity": 2
    },
    {
      "productId": "product-2",
      "quantity": 1
    }
  ]
}
```

**Reglas**

- Debe existir al menos un item.
- quantity debe ser mayor que 0.
- Todos los productId deben existir y pertenecer al mismo commerce.
- Si los productos pertenecen a comercios distintos, retornar 400 Bad Request.
- La dirección debe pertenecer al cliente autenticado.
- El subtotal se calcula como sum(price * quantity).
- El ITBIS se calcula usando la configuración vigente.
- El total se calcula como subtotal + itbisAmount.
- Deben guardarse cliente, comercio, dirección, detalle de líneas, subtotal, ITBIS, total y fecha/hora.

**Respuestas**

- 201 Created
- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden
- 404 Not Found

**Ejemplo de respuesta 201**

```json
{
  "id": "order-id",
  "status": "Pending",
  "commerceId": "commerce-id",
  "clientId": "client-id",
  "addressId": "address-id",
  "subtotal": 850.00,
  "itbisPercentage": 18,
  "itbisAmount": 153.00,
  "total": 1003.00,
  "createdAt": "2026-03-15T19:20:00Z"
}
```

#### 2. Get my orders

`GET /api/orders/my-orders`

Descripción: Retorna el listado paginado de pedidos del cliente autenticado, con logo del comercio, estado, nombre del comercio, total, cantidad de productos y fecha.

**Parámetros**

- page
- pageSize
- status (opcional: Pending, InProgress o Completed)

**Respuestas**

- 200 OK
- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden

#### 3. Get my order detail

`GET /api/orders/my-orders/{id}`

Descripción: Retorna el detalle de un pedido del cliente autenticado. Debe mostrar comercio, estado, fecha, productos y total.

**Respuestas**

- 200 OK
- 404 Not Found
- 401 Unauthorized
- 403 Forbidden

### Endpoints para Commerce

#### 4. Get commerce orders

`GET /api/orders/commerce`

Descripción: Retorna el listado paginado de pedidos del commerce autenticado, ordenados del más reciente al más antiguo.

**Parámetros**

- page
- pageSize
- status (opcional: Pending, InProgress o Completed)

**Respuestas**

- 200 OK
- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden

#### 5. Get commerce order detail

`GET /api/orders/commerce/{id}`

Descripción: Retorna el detalle de un pedido del commerce autenticado. Incluye `canAssignDelivery`, que solo es `true` cuando el pedido está Pending.

**Respuestas**

- 200 OK
- 400 Bad Request
- 404 Not Found
- 401 Unauthorized
- 403 Forbidden

#### 6. Assign delivery automatically

`PATCH /api/orders/{id}/assign-delivery`

Descripción: Busca automáticamente el primer delivery disponible y lo asigna al pedido. El pedido cambia de Pending a InProgress y el delivery pasa a occupied.

**Reglas**

- Solo el commerce dueño del pedido puede ejecutarlo.
- Solo puede ejecutarse sobre pedidos Pending.
- Debe existir al menos un delivery activo, disponible y sin otro pedido InProgress.
- El delivery asignado no puede tener otro pedido en proceso.
- Si no hay delivery disponible, debe retornar el error de negocio.

**Respuestas**

- 200 OK
- 400 Bad Request
- 404 Not Found
- 409 Conflict: no hay delivery disponible.
- 401 Unauthorized
- 403 Forbidden

### Endpoints para Delivery

#### 7. Get delivery orders

`GET /api/orders/delivery`

Descripción: Retorna los pedidos asignados al delivery autenticado, ordenados del más reciente al más antiguo. La dirección solo se incluye para pedidos InProgress.

**Parámetros**

- page
- pageSize
- status (opcional: Pending, InProgress o Completed)

**Respuestas**

- 200 OK
- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden

#### 8. Get delivery order detail

`GET /api/orders/delivery/{id}`

Descripción: Retorna el detalle del pedido asignado al delivery autenticado. Si está InProgress, incluye la dirección de entrega; en cualquier otro estado omite `addressId`, `addressSnapshot` y `address`.

**Respuestas**

- 200 OK
- 400 Bad Request
- 404 Not Found
- 401 Unauthorized
- 403 Forbidden

#### 9. Complete order

`PATCH /api/orders/{id}/complete`

Descripción: Marca un pedido en proceso como completado. Al completarse, el delivery vuelve a estado disponible.

**Reglas**

- Solo el delivery asignado puede ejecutar esta acción.
- Solo puede completarse un pedido InProgress.
- Debe liberarse el delivery para futuras asignaciones.
- Luego de completarse, la dirección deja de mostrarse al delivery en consultas posteriores.

**Respuestas**

- 200 OK
- 400 Bad Request
- 404 Not Found
- 401 Unauthorized
- 403 Forbidden

## Módulo: Addresses

### Seguridad

Todos los endpoints de este módulo requieren JWT con rol Client. Las direcciones pertenecen únicamente al cliente autenticado. En el documento original eran nombre y descripción; para el API se normalizan a label, street, sector, city, reference, según lo acordado.

### Listado de endpoints

#### 1. Get my addresses

`GET /api/addresses`

#### 2. Get address by id

`GET /api/addresses/{id}`

#### 3. Create address

`POST /api/addresses`

**Body**

```json
{
  "label": "Casa",
  "street": "Calle 27 #10",
  "sector": "Mirador Norte",
  "city": "Santo Domingo",
  "reference": "Apt 3B"
}
```

#### 4. Update address

`PUT /api/addresses/{id}`

#### 5. Delete address

`DELETE /api/addresses/{id}`

**Reglas**

- Todos los campos son requeridos.
- El cliente solo puede consultar y modificar sus propias direcciones.
- No puede eliminar una dirección inexistente.
- No puede crear pedido con dirección de otro usuario.

**Respuestas comunes**

- 200 OK
- 201 Created
- 204 No Content
- 400 Bad Request
- 404 Not Found
- 401 Unauthorized
- 403 Forbidden

## Módulo: Favorites

### Seguridad

Todos los endpoints de este módulo requieren JWT con rol Client. Solo los comercios pueden ser marcados como favoritos.

### Listado de endpoints

#### 1. Get my favorites

`GET /api/favorites`

Descripción: Retorna el listado paginado de comercios favoritos del cliente autenticado.

#### 2. Add favorite

`POST /api/favorites`

**Body**

```json
{
  "commerceId": "commerce-id"
}
```

#### 3. Remove favorite

`DELETE /api/favorites/{commerceId}`

**Reglas**

- Solo se permiten favoritos de tipo commerce.
- No debe duplicarse el mismo favorito para un mismo cliente.
- El commerce debe existir y estar activo para ser agregado.

**Respuestas**

- 200 OK
- 201 Created
- 204 No Content
- 400 Bad Request
- 404 Not Found
- 409 Conflict
- 401 Unauthorized
- 403 Forbidden

## Módulo: Categories

### Seguridad

Todos los endpoints de este módulo requieren JWT con rol Commerce. Cada commerce solo puede administrar sus propias categorías.

### Listado de endpoints

#### 1. Get my categories

`GET /api/categories`

Acepta los parámetros opcionales `page`, `pageSize`, `search`, `sortBy` (`name`, `createdAt` o `updatedAt`) y `sortDirection` (`asc` o `desc`). Cada elemento incluye `productsCount`, con el número de productos asociados a la categoría.

#### 2. Get category by id

`GET /api/categories/{id}`

El identificador debe ser un ObjectId válido. Las categorías de otro commerce se responden como no encontradas.

#### 3. Create category

`POST /api/categories`

**Body**

```json
{
  "name": "Pizzas",
  "description": "Categoría de pizzas"
}
```

#### 4. Update category

`PUT /api/categories/{id}`

`name` y `description` son requeridos.

#### 5. Delete category

`DELETE /api/categories/{id}`

**Reglas**

- name y description son requeridos.
- La categoría pertenece al commerce autenticado.
- El listado y las respuestas de categoría incluyen `productsCount`.
- La categoría no se puede eliminar mientras tenga productos asociados; responde `409 Conflict`. El producto debe eliminarse primero.
- El modelo no declara un índice único para `name`, por lo que se permiten nombres repetidos dentro del mismo commerce.

**Respuestas**

- 200 OK
- 201 Created
- 204 No Content
- 400 Bad Request
- 409 Conflict
- 404 Not Found
- 401 Unauthorized
- 403 Forbidden

## Módulo: Products

### Seguridad

Todos los endpoints de este módulo requieren JWT con rol Commerce. Cada commerce solo puede administrar sus productos.

### Listado de endpoints

#### 1. Get my products

`GET /api/products`

Acepta los parámetros opcionales `page`, `pageSize`, `search`, `categoryId`, `isActive`, `sortBy` (`name`, `price`, `createdAt`, `updatedAt` o `isActive`) y `sortDirection` (`asc` o `desc`). El listado solo incluye productos del commerce autenticado.

#### 2. Get product by id

`GET /api/products/{id}`

El identificador debe ser un ObjectId válido. Los productos de otro commerce se responden como no encontrados.

#### 3. Create product

`POST /api/products`

`Content-Type: multipart/form-data`

**Body**

- name (requerido)
- description (requerido)
- price (requerido)
- categoryId (requerido)
- image (requerido)

`price` debe ser numérico y mayor o igual a `0.01`. `categoryId` debe ser un ObjectId válido y pertenecer al commerce autenticado. `image` debe ser una imagen `.jpg`, `.jpeg`, `.png` o `.webp` de hasta 5 MB.

#### 4. Update product

`PUT /api/products/{id}`

`Content-Type: multipart/form-data`

**Body**

- name
- description
- price
- categoryId
- image (opcional)

`name`, `description`, `price` y `categoryId` son requeridos también al actualizar. Si se envía una imagen nueva, reemplaza la anterior.

#### 5. Delete product

`DELETE /api/products/{id}`

**Reglas**

- Todos los campos son requeridos al crear.
- En edición `name`, `description`, `price` y `categoryId` son requeridos; la imagen es opcional.
- categoryId debe pertenecer al commerce autenticado.
- El producto debe pertenecer al commerce autenticado.
- Al reemplazar o eliminar un producto, se limpia el archivo de imagen anterior.

**Respuestas**

- 200 OK
- 201 Created
- 204 No Content
- 400 Bad Request
- 404 Not Found
- 401 Unauthorized
- 403 Forbidden

## Módulo: Admin Dashboard

### Seguridad

Todos los endpoints de este módulo requieren JWT con rol Admin.

### Listado de endpoints

#### 1. Get dashboard metrics

`GET /api/admin/dashboard`

Descripción: Retorna los indicadores del home del administrador:

- total de pedidos del sistema
- pedidos del día
- comercios activos e inactivos
- clientes activos e inactivos
- deliveries activos e inactivos
- total de productos creados.

**Respuestas**

- 200 OK
- 401 Unauthorized
- 403 Forbidden

**Ejemplo de respuesta**

```json
{
  "orders": {
    "total": 2500,
    "today": 18
  },
  "commerces": {
    "active": 120,
    "inactive": 8
  },
  "clients": {
    "active": 980,
    "inactive": 35
  },
  "deliveries": {
    "active": 76,
    "inactive": 6
  },
  "products": {
    "total": 4120
}}
```

## Módulo: Admin Users

### Seguridad

Todos los endpoints de este módulo requieren JWT con rol Admin. El administrador autenticado no puede editarse ni inactivarse a sí mismo. El admin por defecto no puede ser modificado por nadie.

### Listado de endpoints

#### 1. Get clients

`GET /api/admin/users/clients`

Descripción: Retorna listado paginado de usuarios con rol Client, incluyendo nombre, apellido, cantidad de pedidos, teléfono, correo y estado.

#### 2. Get deliveries

`GET /api/admin/users/deliveries`

Descripción: Retorna listado paginado de usuarios con rol Delivery, incluyendo nombre, apellido, cantidad de pedidos entregados, teléfono, correo y estado.

#### 3. Get commerces

`GET /api/admin/users/commerces`

Descripción: Retorna listado paginado de usuarios con rol Commerce, incluyendo nombre del comercio, logo, cantidad de pedidos, teléfono, hora de apertura, hora de cierre, correo y estado.

#### 4. Get administrators

`GET /api/admin/users/admins`

Descripción: Retorna listado paginado de administradores, exceptuando restricciones de edición sobre el admin por defecto según reglas del sistema.

#### 5. Create administrator

`POST /api/admin/users/admins`

**Body**

```json
{
  "firstName": "Juan",
  "lastName": "Pérez",
  "userName": "juan.admin",
  "email": "juan.admin@.com",
  "password": "P@ssw0rd!",
  "confirmPassword": "P@ssw0rd!",
  "phone": "8090000000"
}
```

#### 6. Update administrator

`PUT /api/admin/users/admins/{id}`

#### 7. Update user status

`PATCH /api/admin/users/{id}/status`

**Body**

```json
{
  "isActive": true
}
```

**Reglas**

- Solo un admin puede consumir estos endpoints.
- No puede cambiarse el estado del admin autenticado.
- No puede editarse ni inactivarse el admin por defecto.
- Solo aplica activación/inactivación para client, delivery, commerce y admins editables.
- Deben soportar paginación, búsqueda, filtros y ordenamiento.

**Respuestas**

- 200 OK
- 201 Created
- 400 Bad Request
- 404 Not Found
- 409 Conflict
- 401 Unauthorized
- 403 Forbidden

## Módulo: Configurations

### Seguridad

Todos los endpoints de este módulo requieren JWT con rol Admin. Aunque hoy solo existe ITBIS, debe modelarse como colección extensible de configuraciones.

### Listado de endpoints

#### 1. Get configurations

`GET /api/configurations`

#### 2. Get configuration by key

`GET /api/configurations/{key}`

#### 3. Update configuration

`PUT /api/configurations/{key}`

**Body**

```json
{
  "key": "ITBIS",
  "value": "18"
}
```

**Reglas**

- Debe existir al menos la configuración ITBIS.
- value debe ser válido según el tipo esperado de la configuración.
- El valor de ITBIS vigente será usado en el cálculo del total de los pedidos.

**Respuestas**

- 200 OK
- 400 Bad Request
- 404 Not Found
- 401 Unauthorized
- 403 Forbidden

## Módulo: Commerce Types

### Seguridad

Los endpoints de lectura pueden ser usados por clientes autenticados. Los endpoints de administración requieren JWT con rol Admin. La eliminación de un tipo de comercio debe ser hard delete en cascada, eliminando también los comercios y todo lo asociado: productos, categorías, pedidos y favoritos relacionados.

### Listado de endpoints

#### 1. Get commerce types

`GET /api/admin/commerce-types`

#### 2. Get commerce type by id

`GET /api/admin/commerce-types/{id}`

#### 3. Create commerce type

`POST /api/admin/commerce-types`

`Content-Type: multipart/form-data`

**Body**

- name (requerido)
- icon (requerido)

#### 4. Update commerce type

`PUT /api/admin/commerce-types/{id}`

`Content-Type: multipart/form-data`

**Body**

- name
- icon (opcional)

#### 5. Delete commerce type

`DELETE /api/admin/commerce-types/{id}`

**Reglas**

- name es requerido.
- El icono se maneja en el mismo endpoint.
- Al eliminar un commerce type se ejecuta eliminación física en cascada de sus comercios y toda la información asociada.

**Respuestas**

- 200 OK
- 201 Created
- 204 No Content
- 400 Bad Request
- 404 Not Found
- 401 Unauthorized
- 403 Forbidden

## Reglas globales de negocio más importantes

1. Un usuario inactivo no puede iniciar sesión hasta confirmar su cuenta.
2. userName y email deben ser únicos en todo el sistema.
3. Los favoritos solo aplican a commerces.
4. Todos los productos de un pedido deben pertenecer al mismo commerce.
5. El total del pedido se calcula usando subtotal por líneas (price * quantity) más ITBIS.
6. Un delivery solo puede tener un pedido InProgress a la vez.
7. Al asignar un pedido a delivery, el pedido pasa a InProgress y el delivery a ocupado.
8. Al completar un pedido, el delivery vuelve a estar disponible.
9. Cuando un pedido está completado, el delivery no debe ver más la dirección de entrega.
10. El admin autenticado no puede editarse ni cambiar su propio estado.
11. El admin por defecto no puede ser modificado.
12. Todos los listados deben incluir paginación, filtros, búsqueda y ordenamiento.

## Requerimientos técnico

1. Arquitectura MVC utilizando Node.js y Express
   - El proyecto debe implementar la arquitectura Modelo-Vista-Controlador (MVC) utilizando Express.js como framework principal de servidor en Node.js
2. Persistencia de datos con Mongoose
   - Se debe utilizar Mongoose como ORM para interactuar con la base de datos de mongodb(los datos deben de persistir en mongodb).
3. La API del proyecto debe estar documentada de forma clara y comprensible para el consumidor, por lo que se requiere la correcta configuración de Swagger (OpenAPI) para exponer y probar los endpoints, facilitando la exploración, validación y entendimiento de la funcionalidad del sistema.
4. La API debe implementar un middleware de validación utilizando express-validator para asegurar la integridad de los datos de entrada en cada endpoint. Todas las solicitudes deben ser validadas antes de llegar a la lógica de negocio, manejando errores de forma consistente y retornando respuestas claras con códigos HTTP adecuados en caso de validaciones fallidas.
5. Gestión de variables de entorno con dotenv y cross-env
   - Las credenciales y configuraciones sensibles, como los datos de conexión a la base de datos, deben almacenarse en un archivo .env.
   - Se debe usar dotenv para cargarlas en tiempo de ejecución y cross-env para establecer entornos de forma multiplataforma.
   - El sistema debe permitir al menos dos entornos configurables: development y qa.
   - El ambiente de qa y dev usará mongodb(pero deben apuntar a base de datos diferentes)
6. Se debe utilizar Nodemailer para la funcionalidad de envío de correos electrónicos.
7. La API debe implementar y configurar Multer para la gestión de archivos enviados desde el cliente mediante solicitudes multipart/form-data. El sistema debe permitir la carga de archivos en los endpoints que lo requieran (como imágenes de perfil, logos de comercios, productos e iconos), validando tipo y tamaño de archivo, y asegurando su correcta persistencia.

<!-- Se conserva la numeración del PDF original. -->

9. La API debe implementar control de acceso basado en autenticación mediante JSON Web Tokens (JWT), garantizando que únicamente los usuarios autenticados puedan acceder a endpoints protegidos. Cada solicitud a rutas seguras debe incluir un token válido en el header Authorization (Bearer Token), el cual será verificado mediante un middleware antes de permitir el acceso a la lógica de negocio. El sistema debe rechazar cualquier petición no autorizada o con token inválido/expirado, incluso si el endpoint es conocido, retornando respuestas HTTP adecuadas (401 Unauthorized / 403 Forbidden).
