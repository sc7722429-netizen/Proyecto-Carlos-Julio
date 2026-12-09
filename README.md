# Guía de Peticiones HTTP, RESTful, Fetch y Axios

Este documento explica los conceptos fundamentales de las peticiones web (**HTTP**, **API RESTful**, **Fetch** y **Axios**), sus características principales, cómo funciona cada parte de este proyecto y ejemplos prácticos de **GET**, **POST** y **PUT**.

---

## 1. ¿Qué es HTTP?

**HTTP** (*Hypertext Transfer Protocol*) es el protocolo de comunicación que permite transferir información entre un **cliente** (navegador, app móvil, Postman) y un **servidor**.

### Características principales de HTTP
- **Cliente-Servidor:** El cliente envía una petición (*Request*) y el servidor devuelve una respuesta (*Response*).
- **Sin estado (*Stateless*):** Cada petición es independiente; el servidor no recuerda peticiones anteriores a menos que se usen tokens, cookies o sesiones.
- **Estructura de una petición:**
  - **Método:** Qué acción se quiere realizar (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`).
  - **URL / Endpoint:** Dirección del recurso (ej. `http://localhost:3000/aprendices`).
  - **Headers (Cabeceras):** Metadatos como `Content-Type: application/json` o `Authorization`.
  - **Body (Cuerpo):** Datos enviados al servidor (usado en `POST`, `PUT`, `PATCH`).
- **Códigos de estado (*Status Codes*):**
  - `200 OK`: Petición exitosa.
  - `201 Created`: Recurso creado correctamente.
  - `400 Bad Request`: Error en los datos enviados por el cliente.
  - `404 Not Found`: Recurso no encontrado.
  - `500 Internal Server Error`: Error interno del servidor.

---

## 2. ¿Qué es HTTP RESTful (API REST)?

**REST** (*Representational State Transfer*) es un estilo de arquitectura para diseñar servicios web sobre HTTP. Una API es **RESTful** cuando sigue sus principios.

### Características de una API RESTful
- **Orientada a recursos:** Todo se representa como un recurso accesible mediante una URL (ej. `/aprendices`, `/programas`).
- **Uso semántico de métodos HTTP (CRUD):**
  - `GET /aprendices` → Obtener lista de aprendices (Leer).
  - `GET /aprendices/1` → Obtener un aprendiz específico.
  - `POST /aprendices` → Crear un nuevo aprendiz (Crear).
  - `PUT /aprendices/1` → Reemplazar/actualizar completamente un aprendiz (Actualizar).
  - `PATCH /aprendices/1` → Actualizar parcialmente un aprendiz.
  - `DELETE /aprendices/1` → Eliminar un aprendiz (Eliminar).
- **Formato estándar:** Normalmente intercambia datos en **JSON**.
- **Interfaz uniforme:** URLs predecibles y respuestas consistentes con códigos HTTP adecuados.

---

## 3. Fetch API

**Fetch** es la API nativa de JavaScript (integrada en navegadores modernos y Node.js 18+) para realizar peticiones HTTP de forma asíncrona usando **Promesas**.

### Características de Fetch
- **Nativa:** No requiere instalar librerías externas.
- **Basada en Promesas:** Funciona con `.then()/.catch()` o `async/await`.
- **Conversión manual a JSON:** Requiere llamar a `response.json()` para leer el cuerpo de la respuesta.
- **Manejo de errores HTTP:** `fetch()` solo rechaza la promesa si hay un error de red; si el servidor responde `404` o `500`, la promesa se resuelve y debes verificar `if (!response.ok)`.

---

## 4. Axios

**Axios** es una librería externa muy popular basada en Promesas para hacer peticiones HTTP tanto en el navegador como en Node.js.

### Características de Axios
- **Transformación automática:** Convierte automáticamente las respuestas JSON (no necesitas `res.json()`, los datos vienen directo en `response.data`).
- **Manejo de errores:** Rechaza automáticamente la promesa si el código de estado HTTP es `4xx` o `5xx`.
- **Interceptores:** Permite interceptar peticiones o respuestas globalmente (ideal para agregar tokens de autenticación o manejar errores globales).
- **Configuración sencilla:** Soporta `baseURL`, `timeout` y cancelación de peticiones de forma directa.

---

## 5. ¿Qué significan `async` y `await`?

Las peticiones HTTP toman tiempo en responder (son **asíncronas**). `async` y `await` son palabras clave de JavaScript que permiten escribir código asíncrono basado en **Promesas** de forma limpia y fácil de leer, como si fuera código síncrono.

- **`async`**: Se coloca antes de declarar una función (`async function ...`). Indica que la función es asíncrona y que **siempre devolverá una Promesa**. Además, habilita el uso de `await` dentro de ella.
- **`await`**: Se coloca delante de una operación que devuelve una Promesa (como `fetch(...)`, `res.json()` o `axios.get(...)`). **Pausa la ejecución** de esa función hasta que la Promesa se resuelva y devuelve directamente el resultado (sin bloquear el resto de la aplicación).

> **Tip:** Siempre envuelve el código con `async/await` dentro de un bloque `try { ... } catch (error) { ... }` para capturar errores de red o respuestas fallidas.

---

## 6. Comparativa rápida

| Característica | HTTP (Protocolo) | RESTful (Arquitectura) | Fetch (API nativa) | Axios (Librería) |
| :--- | :--- | :--- | :--- | :--- |
| **Qué es** | Protocolo de red | Estilo de diseño de APIs | API de JS para peticiones | Cliente HTTP externo |
| **Instalación** | N/A | N/A | No requiere | `npm install axios` o CDN |
| **Parseo JSON** | Texto plano / binario | Usa JSON por convención | Manual (`await res.json()`) | Automático (`res.data`) |
| **Error en 404/500** | Devuelve código HTTP | Devuelve código HTTP | No lanza error (revisar `res.ok`) | Lanza error (`catch`) |
| **Interceptores** | No aplica | No aplica | No nativo | Sí |

---

## 7. Cómo funciona cada parte de este proyecto

El proyecto separa la vista, el comportamiento de la interfaz y las peticiones HTTP:

### `server/` (API simulada con `json-server`)
- `server/package.json` define `json-server` como dependencia.
- `server/db.json` contiene las colecciones `programas`, `aprendices`, `instructores`, `cursos`, `matriculas` y `calificaciones`.
- El servidor expone los recursos REST en `http://localhost:3000`.

### `front-end/` (Cliente web)
- `index.html` define los módulos y formularios.
- La navegación superior muestra un módulo a la vez y permite cambiar entre las cuatro secciones.
- `styles.css` contiene la presentación adaptable a móviles y los paneles desplegables.
- `app.js` gestiona la interfaz, validaciones y mensajes HTTP.
- `api.js` concentra las peticiones `fetch` y no manipula el DOM.
- Los datos principales se muestran primero; cada fila permite desplegar sus datos adicionales. Los formularios de registro también se abren al seleccionarlos.

### Cómo ejecutar el proyecto
1. En una terminal, instala las dependencias e inicia `json-server` desde `server/`:
   ```bash
   cd server
   npm install
   npx json-server db.json --port 3000
   ```
   Mantén esta terminal abierta para observar las solicitudes y persistir los cambios en `server/db.json`.
2. En otra terminal, sirve la carpeta `front-end/` con una extensión como **Live Server** y abre `index.html`. Al usar módulos ES, no abras el archivo directamente con `file://`.

---

## 8. Ejemplos generales: GET, POST y PUT

Los ejemplos de esta sección son material didáctico. La aplicación implementada usa Fetch mediante `api.js` y las operaciones GET, POST, PATCH y DELETE; no utiliza Axios ni PUT.

### A. Petición GET (Consultar datos)

#### Con Fetch
```javascript
async function obtenerAprendices() {
  try {
    const res = await fetch("http://localhost:3000/aprendices");
    if (!res.ok) throw new Error(`Error HTTP: ${res.status}`);
    const data = await res.json();
    console.log("Aprendices:", data);
  } catch (error) {
    console.error("Error al consultar:", error);
  }
}
```

#### Con Axios
```javascript
async function obtenerAprendices() {
  try {
    const res = await axios.get("http://localhost:3000/aprendices");
    console.log("Aprendices:", res.data);
  } catch (error) {
    console.error("Error al consultar:", error.response?.status || error.message);
  }
}
```

---

### B. Petición POST (Crear un nuevo registro)

#### Con Fetch
```javascript
async function crearAprendiz() {
  const nuevoAprendiz = {
    documento: "1009998887",
    nombres: "María Camila",
    apellidos: "Gómez Díaz",
    correo: "maria.gomez@example.com",
    telefono: "3005554433",
    fechaNacimiento: "2004-03-10",
    ciudad: "Neiva",
    estado: "Activo"
  };

  try {
    const res = await fetch("http://localhost:3000/aprendices", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(nuevoAprendiz)
    });

    if (!res.ok) throw new Error(`Error HTTP: ${res.status}`);
    const creado = await res.json();
    console.log("Aprendiz creado:", creado);
  } catch (error) {
    console.error("Error al crear:", error);
  }
}
```

#### Con Axios
```javascript
async function crearAprendiz() {
  const nuevoAprendiz = {
    documento: "1009998887",
    nombres: "María Camila",
    apellidos: "Gómez Díaz",
    correo: "maria.gomez@example.com",
    telefono: "3005554433",
    fechaNacimiento: "2004-03-10",
    ciudad: "Neiva",
    estado: "Activo"
  };

  try {
    const res = await axios.post("http://localhost:3000/aprendices", nuevoAprendiz);
    console.log("Aprendiz creado:", res.data);
  } catch (error) {
    console.error("Error al crear:", error.response?.status || error.message);
  }
}
```

---

### C. Petición PUT (Actualizar un registro existente)

> **Nota:** `PUT` reemplaza el recurso completo en el ID indicado (por ejemplo, `/aprendices/1`).

#### Con Fetch
```javascript
async function actualizarAprendiz(id) {
  const datosActualizados = {
    documento: "1001234567",
    nombres: "Juan David",
    apellidos: "Pérez López",
    correo: "juan.perez.nuevo@example.com",
    telefono: "3001234567",
    fechaNacimiento: "2003-05-15",
    ciudad: "Bogotá",
    estado: "Activo"
  };

  try {
    const res = await fetch(`http://localhost:3000/aprendices/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(datosActualizados)
    });

    if (!res.ok) throw new Error(`Error HTTP: ${res.status}`);
    const actualizado = await res.json();
    console.log("Aprendiz actualizado:", actualizado);
  } catch (error) {
    console.error("Error al actualizar:", error);
  }
}
```

#### Con Axios
```javascript
async function actualizarAprendiz(id) {
  const datosActualizados = {
    documento: "1001234567",
    nombres: "Juan David",
    apellidos: "Pérez López",
    correo: "juan.perez.nuevo@example.com",
    telefono: "3001234567",
    fechaNacimiento: "2003-05-15",
    ciudad: "Bogotá",
    estado: "Activo"
  };

  try {
    const res = await axios.put(`http://localhost:3000/aprendices/${id}`, datosActualizados);
    console.log("Aprendiz actualizado:", res.data);
  } catch (error) {
    console.error("Error al actualizar:", error.response?.status || error.message);
  }
}
```
