# Sistema de Gestión Académica - Cliente Web REST

Aplicación web desarrollada en la **Capa de Cliente (Frontend)** con **HTML, CSS y JavaScript puro (ES Modules)** que consume una API REST local simulada con **`json-server`**, aplicando estricta **separación de capas** y manejo de peticiones HTTP y códigos de estado.

**Autor:** Santiago Castro Cerón

---

## 1. Objetivo del Proyecto

Construir una interfaz web desacoplada para la gestión académica que se comunique con una base de datos local en formato JSON (`db.json`) mediante peticiones `fetch` (`GET`, `POST`, `PATCH`, `DELETE`), mostrando retroalimentación visual según los códigos de respuesta HTTP (`200 OK`, `201 Created`, `404 Not Found`) y garantizando la persistencia de los cambios en el servidor.

---

## 2. Arquitectura y Separación de Capas

El proyecto está organizado separando claramente cada responsabilidad para evitar código espagueti:

```text
proyecto/
├── db.json                 # Capa de persistencia (6 colecciones en JSON)
├── package.json            # Configuración de dependencias (json-server ^1.0.0-beta.15)
├── package-lock.json       # Registro exacto de dependencias
├── README.md               # Documentación del proyecto
└── front-end/
    ├── index.html          # Capa de Vista: estructura semántica HTML5
    ├── styles.css          # Capa de Presentación: estilos, tablas, badges y alertas
    ├── api.js              # Capa de Servicios: módulo dedicado exclusivamente a fetch()
    └── app.js              # Capa de Lógica de Interfaz: manejo del DOM, eventos y validaciones
```

---

## 3. Modelo de Datos (`db.json`)

El servidor local expone seis colecciones principales en `http://localhost:3000`:

| Colección | Endpoint | Campos principales |
| :--- | :--- | :--- |
| **`programas`** | `/programas` | `id`, `nombre`, `codigo`, `nivel`, `duracion` (meses), `estado` |
| **`aprendices`** | `/aprendices` | `id`, `documento`, `nombres`, `apellidos`, `correo`, `telefono`, `fechaNacimiento`, `ciudad`, `estado` (`"Activo"` / `"Inactivo"`) |
| **`instructores`** | `/instructores` | `id`, `documento`, `nombres`, `apellidos`, `correo`, `especialidad`, `estado` |
| **`cursos`** | `/cursos` | `id`, `nombre`, `descripcion`, `horas`, `instructorId`, `estado` |
| **`matriculas`** | `/matriculas` | `id`, `aprendizId`, `cursoId`, `fechaMatricula`, `estado` |
| **`calificaciones`** | `/calificaciones` | `id`, `matriculaId`, `nota`, `observacion`, `fecha` |

---

## 4. Módulos y Funcionalidades Implementadas

### 4.1 Gestión y Registro de Aprendices
- **Consulta (`GET /aprendices`):** Lista los aprendices en una tabla mostrando documento, nombre completo, ciudad, estado actual (con badge visual verde/rojo) y acciones por fila.
- **Registro (`POST /aprendices`):** Formulario completo con validación previa en cliente que consulta los registros existentes para impedir el envío de un número de documento duplicado.
- **Actualización de estado (`PATCH /aprendices/:id`):** Botón por fila que alterna el estado del aprendiz entre `"Activo"` e `"Inactivo"`.
- **Eliminación (`DELETE /aprendices/:id`):** Botón por fila con cuadro de confirmación previo (`confirm`) antes de eliminar el registro en `db.json`.

### 4.2 Oferta Académica
- **Programas (`GET /programas`):** Muestra código, nombre, nivel de formación y duración en meses.
- **Cursos (`GET /cursos` + `GET /instructores`):** Muestra nombre, descripción, intensidad horaria en horas y el nombre del instructor asignado cruzando `instructorId`.

### 4.3 Proceso de Matrícula
- **Registro (`POST /matriculas`):** Formulario con listas desplegables (`<select>`) alimentadas dinámicamente desde `/aprendices` y `/cursos` para asociar un aprendiz a un curso con fecha automática.

### 4.4 Historial de Notas
- **Consulta (`GET /calificaciones`):** Cruza calificaciones con matrículas, aprendices y cursos para mostrar aprendiz, curso, nota, observación y fecha.
- **Resaltado visual:** Las calificaciones inferiores a `3.0` se destacan automáticamente con fondo y texto en color rojo.

### 4.5 Manejo de Protocolo HTTP y Prueba `404 Not Found`
- **Banner dinámico de estado:** Muestra en la parte superior el código HTTP devuelto por el servidor en cada operación (`200 OK`, `201 Created`, `404 Not Found` o error de red).
- **Prueba controlada de error 404:** Botón **Probar error 404 (ID inexistente)** en el panel de control que ejecuta `GET /aprendices/999999`, captura la respuesta `404 Not Found` y muestra una alerta amigable sin bloquear la aplicación.

---

## 5. Requisitos Previos

- **Node.js** (versión 18 o superior recomendada).
- **Visual Studio Code** con la extensión **Live Server** instalada.

---

## 6. Instalación y Ejecución Paso a Paso

1. **Clonar o descargar el repositorio** y abrir la carpeta raíz en Visual Studio Code.
2. **Instalar dependencias** (si no existe la carpeta `node_modules`):
   ```bash
   npm install
   ```
3. **Iniciar el servidor REST en primer plano** apuntando a `db.json` en el puerto `3000`:
   ```bash
   npx json-server db.json --port 3000
   ```
   > Mantén esta terminal abierta para monitorear en vivo cada petición (`GET`, `POST`, `PATCH`, `DELETE` y `404`).
4. **Abrir la interfaz web:**
   - Haz clic derecho sobre `front-end/index.html` en VS Code.
   - Selecciona **Open with Live Server** (es necesario usar Live Server porque `app.js` se carga como módulo ES con `type="module"`).
5. **Verificar persistencia:**
   - Realiza un registro, cambio de estado o eliminación desde el navegador y comprueba tanto los logs en la terminal de `json-server` como los cambios guardados en `db.json`.
