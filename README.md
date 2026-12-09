# Sistema de Gestión Académica

Aplicación web de práctica para consultar y gestionar información académica desde un cliente HTML, CSS y JavaScript. El frontend consume una API REST local creada con `json-server`; los datos iniciales están en `server/db.json`.

> **Alcance:** es un proyecto didáctico. `json-server` simula la API y no incluye autenticación ni controles de seguridad para uso en producción.

## Funcionalidades

- **Navegación por módulos:** Aprendices, Oferta Académica, Matrículas y Calificaciones. El navbar muestra un módulo a la vez; el módulo seleccionado queda reflejado en la URL y funciona con atrás/adelante del navegador.
- **Resumen académico:** indicadores de aprendices activos, programas y cursos, matrículas y calificaciones menores a 3.0.
- **Aprendices:** consulta, búsqueda, registro con validación y comprobación de documento duplicado, cambio de estado y eliminación con confirmación.
- **Oferta Académica:** consulta de programas, cursos e instructores asociados. Los datos secundarios se despliegan desde cada fila.
- **Matrículas:** registro con listas de aprendices y cursos cargadas desde la API. Solo permite matricular aprendices activos y muestra el historial.
- **Calificaciones:** consulta de notas, observaciones y fechas. Las notas inferiores a `3.0` se resaltan.
- **Protocolo HTTP:** mensajes en pantalla según el resultado y botón para probar un `404 Not Found` controlado.
- **Tema claro/oscuro:** el control de luna/sol del encabezado cambia el tema y recuerda la preferencia en el navegador.
- **Diseño adaptable:** las tablas, formularios y navegación se ajustan a pantallas pequeñas.

## Tecnologías

- HTML5, CSS3 y JavaScript con módulos ES.
- Fetch API para las solicitudes HTTP.
- `json-server` `^1.0.0-beta.15` como API REST de prueba.
- Archivo JSON como persistencia local del servidor simulado.

## Estructura del proyecto

```text
.
├── front-end/
│   ├── index.html       # Estructura de la página y módulos
│   ├── styles.css       # Estilos, diseño adaptable y temas
│   ├── app.js           # Navegación, validaciones, eventos y renderizado
│   └── api.js           # Funciones fetch; no manipula el DOM
├── server/
│   ├── db.json          # Datos iniciales de las seis colecciones
│   ├── package.json     # Dependencia json-server
│   └── package-lock.json
├── .gitignore
└── README.md
```

`node_modules/` es una carpeta generada por npm y está excluida del control de versiones mediante `.gitignore`.

## Datos actuales

`server/db.json` contiene estas colecciones y cantidades iniciales:

| Colección | Registros iniciales | Campos principales |
|---|---:|---|
| `programas` | 2 | `id`, `nombre`, `codigo`, `nivel`, `duracion` (meses), `estado` |
| `aprendices` | 3 | `id`, `documento`, `nombres`, `apellidos`, `correo`, `telefono`, `fechaNacimiento`, `ciudad`, `estado` |
| `instructores` | 2 | `id`, `documento`, `nombres`, `apellidos`, `correo`, `especialidad`, `estado` |
| `cursos` | 3 | `id`, `nombre`, `descripcion`, `horas`, `instructorId`, `estado` |
| `matriculas` | 4 | `id`, `aprendizId`, `cursoId`, `fechaMatricula`, `estado` |
| `calificaciones` | 3 | `id`, `matriculaId`, `nota`, `observacion`, `fecha` |

Ejemplos de la oferta inicial: los programas ADSO y DSI; cursos de Fundamentos de Java, Bases de Datos SQL y Desarrollo Web con React. Los cursos referencian instructores mediante `instructorId`; las matrículas relacionan aprendices y cursos; y las calificaciones referencian una matrícula.

## Requisitos

- Node.js y npm.
- Visual Studio Code con la extensión **Live Server** (o un servidor estático equivalente).
- Puerto `3000` disponible para la API.

## Instalación y ejecución local

### 1. Instalar e iniciar la API

Desde la carpeta raíz del proyecto, en una terminal de PowerShell:

```powershell
cd .\server
npm install
npx json-server db.json --port 3000
```

Deja esta terminal abierta. `json-server` mostrará las solicitudes entrantes y guardará las operaciones de escritura en `server/db.json`.

### 2. Iniciar el frontend

En VS Code, abre `front-end/index.html` con **Open with Live Server**. La aplicación debe servirse desde una URL HTTP local, por ejemplo `http://127.0.0.1:5500`; no abras el archivo directamente mediante `file://`, porque `app.js` y `api.js` son módulos ES.

El frontend apunta actualmente a `http://localhost:3000`, configurado en `front-end/api.js`. Si cambias el puerto o despliegas la API en otro host, actualiza esa URL.

## Uso de la aplicación

1. Selecciona un módulo en el navbar. Solo se muestra el módulo elegido; al cambiarlo, el fragmento de la URL también cambia.
2. Usa el botón **Recargar datos (GET)** para volver a consultar las colecciones.
3. En **Aprendices**, registra a una persona o usa las acciones de cada fila para cambiar su estado o eliminarla. La eliminación solicita confirmación.
4. En **Oferta Académica**, consulta programas y cursos. Selecciona **Ver detalles** para consultar información complementaria.
5. En **Matrículas**, elige un aprendiz activo y un curso de las listas cargadas desde el servidor y envía el formulario.
6. En **Calificaciones**, consulta notas y observaciones; las inferiores a `3.0` aparecen resaltadas.
7. El botón **Probar error 404** consulta un identificador de aprendiz inexistente para mostrar la respuesta controlada.

## API utilizada

La API base es `http://localhost:3000`. Al iniciar, `app.js` consulta las seis colecciones en paralelo.

| Método | Ruta | Uso en la interfaz |
|---|---|---|
| `GET` | `/aprendices` | Listar y validar documentos duplicados |
| `POST` | `/aprendices` | Registrar un aprendiz |
| `PATCH` | `/aprendices/:id` | Cambiar el estado de un aprendiz |
| `DELETE` | `/aprendices/:id` | Eliminar un aprendiz confirmado |
| `GET` | `/programas` | Consultar programas |
| `GET` | `/cursos` | Consultar cursos |
| `GET` | `/instructores` | Asociar el instructor a cada curso |
| `GET` | `/matriculas` | Consultar matrículas |
| `POST` | `/matriculas` | Registrar una matrícula |
| `GET` | `/calificaciones` | Consultar notas y observaciones |
| `GET` | `/aprendices/999999` | Probar el manejo de `404 Not Found` |

`api.js` normaliza la respuesta de Fetch e incluye el estado HTTP (`status`, `ok` y `statusText`). `app.js` interpreta el resultado y presenta alertas. Los errores de conexión se manejan por separado de las respuestas HTTP como `404`.

## Persistencia y reinicio de datos

Las operaciones `POST`, `PATCH` y `DELETE` se guardan en `server/db.json` por medio de `json-server`. Para comprobarlo, observa los logs en la terminal del servidor y revisa ese archivo después de cada operación.

Si quieres volver a los datos iniciales, restaura `server/db.json` desde el repositorio. Antes de hacerlo, conserva una copia si necesitas mantener los cambios de prueba.

## Notas de seguridad y publicación

Esta configuración está pensada para aprendizaje local. No publiques `json-server` con datos personales ni expongas su API a Internet: no incorpora autenticación, permisos ni validación de servidor para producción. Para un despliegue real se necesita una API protegida, una base de datos adecuada, HTTPS y configuración de CORS; el frontend debe apuntar a la URL pública correspondiente.
