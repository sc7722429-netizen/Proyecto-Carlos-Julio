/**
 * ============================================================================
 * Capa de Lógica de Interfaz (app.js)
 * Maneja el DOM, validaciones, eventos y retroalimentación visual.
 * Consume los datos a través del módulo api.js.
 * ============================================================================
 */

import {
  obtenerRecurso,
  obtenerPorId,
  crearRecurso,
  actualizarParcial,
  eliminarRecurso,
} from "./api.js";

// Referencias a elementos del DOM
const zonaAlerta = document.getElementById("zona-alerta");
const alertaCodigo = document.getElementById("alerta-codigo");
const alertaMensaje = document.getElementById("alerta-mensaje");

const tbodyAprendices = document.getElementById("tbody-aprendices");
const tbodyProgramas = document.getElementById("tbody-programas");
const tbodyCursos = document.getElementById("tbody-cursos");
const tbodyMatriculas = document.getElementById("tbody-matriculas");
const tbodyCalificaciones = document.getElementById("tbody-calificaciones");

const formAprendiz = document.getElementById("form-aprendiz");
const formMatricula = document.getElementById("form-matricula");
const selectAprendiz = document.getElementById("select-aprendiz");
const selectCurso = document.getElementById("select-curso");

const btnRecargar = document.getElementById("btn-recargar");
const btnProbar404 = document.getElementById("btn-probar-404");

// Estado en memoria para cruzar relaciones entre colecciones
let cacheAprendices = [];
let cacheInstructores = [];
let cacheCursos = [];
let cacheMatriculas = [];

/**
 * Muestra un banner dinámico en la interfaz con el código HTTP devuelto.
 * @param {"exito"|"advertencia"|"error"} tipo
 * @param {string} codigo - Ej: "200 OK", "201 Created", "404 Not Found"
 * @param {string} mensaje
 */
function mostrarAlerta(tipo, codigo, mensaje) {
  zonaAlerta.className = `alerta ${tipo}`;
  alertaCodigo.textContent = codigo;
  alertaMensaje.textContent = mensaje;
}

/**
 * Carga todas las colecciones desde json-server en paralelo.
 */
async function cargarTodo() {
  try {
    const [
      resAprendices,
      resProgramas,
      resInstructores,
      resCursos,
      resMatriculas,
      resCalificaciones,
    ] = await Promise.all([
      obtenerRecurso("aprendices"),
      obtenerRecurso("programas"),
      obtenerRecurso("instructores"),
      obtenerRecurso("cursos"),
      obtenerRecurso("matriculas"),
      obtenerRecurso("calificaciones"),
    ]);

    // Verificar si alguna petición falló
    const respuestas = [
      resAprendices,
      resProgramas,
      resInstructores,
      resCursos,
      resMatriculas,
      resCalificaciones,
    ];
    const fallo = respuestas.find((r) => !r.ok);
    if (fallo) {
      mostrarAlerta(
        "error",
        `${fallo.status} ${fallo.statusText}`,
        "No se pudieron cargar todas las colecciones del servidor."
      );
      return;
    }

    cacheAprendices = resAprendices.data;
    cacheInstructores = resInstructores.data;
    cacheCursos = resCursos.data;
    cacheMatriculas = resMatriculas.data;

    renderizarAprendices(cacheAprendices);
    renderizarProgramas(resProgramas.data);
    renderizarCursos(cacheCursos, cacheInstructores);
    llenarSelectsMatricula(cacheAprendices, cacheCursos);
    renderizarMatriculas(cacheMatriculas, cacheAprendices, cacheCursos);
    renderizarCalificaciones(
      resCalificaciones.data,
      cacheMatriculas,
      cacheAprendices,
      cacheCursos
    );

    mostrarAlerta(
      "exito",
      `${resAprendices.status} OK`,
      "Datos académicos cargados correctamente desde el servidor."
    );
  } catch (error) {
    mostrarAlerta(
      "error",
      "Error de red",
      "No fue posible conectar con http://localhost:3000. Verifica que json-server esté encendido."
    );
    console.error(error);
  }
}

/* --------------------------------------------------------------------------
   Renderizado de tablas y listas desplegables
   -------------------------------------------------------------------------- */

function renderizarAprendices(aprendices) {
  if (!aprendices.length) {
    tbodyAprendices.innerHTML =
      '<tr><td colspan="5" class="texto-centro">No hay aprendices registrados.</td></tr>';
    return;
  }

  tbodyAprendices.innerHTML = aprendices
    .map((aprendiz) => {
      const esActivo = aprendiz.estado === "Activo";
      const claseBadge = esActivo ? "badge-activo" : "badge-inactivo";
      return `
        <tr>
          <td>${aprendiz.documento}</td>
          <td>${aprendiz.nombres} ${aprendiz.apellidos}</td>
          <td>${aprendiz.ciudad}</td>
          <td><span class="badge ${claseBadge}">${aprendiz.estado}</span></td>
          <td class="acciones-celda">
            <button
              type="button"
              class="btn btn-estado"
              data-accion="estado"
              data-id="${aprendiz.id}"
              data-estado="${aprendiz.estado}">
              Cambiar a ${esActivo ? "Inactivo" : "Activo"}
            </button>
            <button
              type="button"
              class="btn btn-eliminar"
              data-accion="eliminar"
              data-id="${aprendiz.id}">
              Eliminar
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderizarProgramas(programas) {
  tbodyProgramas.innerHTML = programas
    .map(
      (prog) => `
      <tr>
        <td><strong>${prog.codigo}</strong></td>
        <td>${prog.nombre}</td>
        <td>${prog.nivel}</td>
        <td>${prog.duracion} meses</td>
      </tr>
    `
    )
    .join("");
}

function renderizarCursos(cursos, instructores) {
  tbodyCursos.innerHTML = cursos
    .map((curso) => {
      const instructor = instructores.find(
        (inst) => String(inst.id) === String(curso.instructorId)
      );
      const nombreInstructor = instructor
        ? `${instructor.nombres} ${instructor.apellidos}`
        : "Sin asignar";

      return `
        <tr>
          <td><strong>${curso.nombre}</strong></td>
          <td>${curso.descripcion}</td>
          <td>${curso.horas} horas</td>
          <td>${nombreInstructor}</td>
        </tr>
      `;
    })
    .join("");
}

function llenarSelectsMatricula(aprendices, cursos) {
  // Opciones de aprendices
  selectAprendiz.innerHTML =
    '<option value="">Seleccione un aprendiz...</option>' +
    aprendices
      .map(
        (a) =>
          `<option value="${a.id}">${a.documento} - ${a.nombres} ${a.apellidos} (${a.estado})</option>`
      )
      .join("");

  // Opciones de cursos
  selectCurso.innerHTML =
    '<option value="">Seleccione un curso...</option>' +
    cursos
      .map(
        (c) => `<option value="${c.id}">${c.nombre} (${c.horas} h)</option>`
      )
      .join("");
}

function renderizarMatriculas(matriculas, aprendices, cursos) {
  if (!matriculas.length) {
    tbodyMatriculas.innerHTML =
      '<tr><td colspan="5" class="texto-centro">No hay matrículas registradas.</td></tr>';
    return;
  }

  tbodyMatriculas.innerHTML = matriculas
    .map((mat) => {
      const aprendiz = aprendices.find(
        (a) => String(a.id) === String(mat.aprendizId)
      );
      const curso = cursos.find((c) => String(c.id) === String(mat.cursoId));

      return `
        <tr>
          <td>${mat.id}</td>
          <td>${aprendiz ? `${aprendiz.nombres} ${aprendiz.apellidos}` : "Aprendiz eliminado"}</td>
          <td>${curso ? curso.nombre : "Curso no encontrado"}</td>
          <td>${mat.fechaMatricula}</td>
          <td>${mat.estado}</td>
        </tr>
      `;
    })
    .join("");
}

function renderizarCalificaciones(calificaciones, matriculas, aprendices, cursos) {
  if (!calificaciones.length) {
    tbodyCalificaciones.innerHTML =
      '<tr><td colspan="5" class="texto-centro">No hay calificaciones registradas.</td></tr>';
    return;
  }

  tbodyCalificaciones.innerHTML = calificaciones
    .map((cal) => {
      const matricula = matriculas.find(
        (m) => String(m.id) === String(cal.matriculaId)
      );
      const aprendiz = matricula
        ? aprendices.find((a) => String(a.id) === String(matricula.aprendizId))
        : null;
      const curso = matricula
        ? cursos.find((c) => String(c.id) === String(matricula.cursoId))
        : null;

      // Resaltar visualmente notas inferiores a 3.0
      const esNotaBaja = Number(cal.nota) < 3.0;

      return `
        <tr class="${esNotaBaja ? "nota-baja" : ""}">
          <td>${aprendiz ? `${aprendiz.nombres} ${aprendiz.apellidos}` : "No disponible"}</td>
          <td>${curso ? curso.nombre : "No disponible"}</td>
          <td class="${esNotaBaja ? "valor-nota-baja" : ""}">${Number(cal.nota).toFixed(1)}</td>
          <td>${cal.observacion}</td>
          <td>${cal.fecha}</td>
        </tr>
      `;
    })
    .join("");
}

/* --------------------------------------------------------------------------
   Eventos de usuario (POST, PATCH, DELETE y prueba 404)
   -------------------------------------------------------------------------- */

// 1. Registrar nuevo aprendiz (POST) validando documento duplicado
formAprendiz.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const documento = document.getElementById("documento").value.trim();
  const nombres = document.getElementById("nombres").value.trim();
  const apellidos = document.getElementById("apellidos").value.trim();
  const correo = document.getElementById("correo").value.trim();
  const telefono = document.getElementById("telefono").value.trim();
  const fechaNacimiento = document.getElementById("fechaNacimiento").value;
  const ciudad = document.getElementById("ciudad").value.trim();

  // Validar que el documento no esté duplicado antes de enviar la petición
  const resActuales = await obtenerRecurso("aprendices");
  if (resActuales.ok) {
    const existe = resActuales.data.some(
      (a) => String(a.documento).trim() === documento
    );
    if (existe) {
      mostrarAlerta(
        "advertencia",
        "Validación",
        `El documento ${documento} ya se encuentra registrado.`
      );
      return;
    }
  }

  const nuevoAprendiz = {
    documento,
    nombres,
    apellidos,
    correo,
    telefono,
    fechaNacimiento,
    ciudad,
    estado: "Activo",
  };

  try {
    const respuesta = await crearRecurso("aprendices", nuevoAprendiz);
    if (respuesta.status === 201 || respuesta.ok) {
      formAprendiz.reset();
      await cargarTodo();
      mostrarAlerta(
        "exito",
        `${respuesta.status} Created`,
        `Aprendiz ${nombres} ${apellidos} registrado correctamente.`
      );
    } else {
      mostrarAlerta(
        "error",
        `${respuesta.status} ${respuesta.statusText}`,
        "No se pudo registrar el aprendiz."
      );
    }
  } catch (error) {
    mostrarAlerta("error", "Error de red", "Falló la petición POST al servidor.");
    console.error(error);
  }
});

// 2. Acciones por fila en la tabla de aprendices: Cambiar estado (PATCH) y Eliminar (DELETE)
tbodyAprendices.addEventListener("click", async (evento) => {
  const boton = evento.target.closest("button");
  if (!boton) return;

  const accion = boton.dataset.accion;
  const id = boton.dataset.id;

  if (accion === "estado") {
    const estadoActual = boton.dataset.estado;
    const nuevoEstado = estadoActual === "Activo" ? "Inactivo" : "Activo";

    try {
      const respuesta = await actualizarParcial("aprendices", id, {
        estado: nuevoEstado,
      });

      if (respuesta.ok) {
        await cargarTodo();
        mostrarAlerta(
          "exito",
          `${respuesta.status} OK`,
          `Estado del aprendiz actualizado a "${nuevoEstado}".`
        );
      } else {
        mostrarAlerta(
          "error",
          `${respuesta.status} ${respuesta.statusText}`,
          "No se pudo actualizar el estado del aprendiz."
        );
      }
    } catch (error) {
      mostrarAlerta("error", "Error de red", "Falló la petición PATCH.");
      console.error(error);
    }
  }

  if (accion === "eliminar") {
    const confirmado = confirm(
      "¿Estás seguro de que deseas eliminar este aprendiz? Esta acción se guardará en db.json."
    );
    if (!confirmado) return;

    try {
      const respuesta = await eliminarRecurso("aprendices", id);
      if (respuesta.ok) {
        await cargarTodo();
        mostrarAlerta(
          "exito",
          `${respuesta.status} OK`,
          "Aprendiz eliminado correctamente del servidor."
        );
      } else {
        mostrarAlerta(
          "error",
          `${respuesta.status} ${respuesta.statusText}`,
          "No se pudo eliminar el aprendiz."
        );
      }
    } catch (error) {
      mostrarAlerta("error", "Error de red", "Falló la petición DELETE.");
      console.error(error);
    }
  }
});

// 3. Registrar nueva matrícula (POST)
formMatricula.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const aprendizIdRaw = selectAprendiz.value;
  const cursoIdRaw = selectCurso.value;

  if (!aprendizIdRaw || !cursoIdRaw) {
    mostrarAlerta(
      "advertencia",
      "Validación",
      "Debes seleccionar un aprendiz y un curso."
    );
    return;
  }

  const hoy = new Date().toISOString().split("T")[0];
  const nuevaMatricula = {
    aprendizId: Number(aprendizIdRaw) || aprendizIdRaw,
    cursoId: Number(cursoIdRaw) || cursoIdRaw,
    fechaMatricula: hoy,
    estado: "Matriculado",
  };

  try {
    const respuesta = await crearRecurso("matriculas", nuevaMatricula);
    if (respuesta.status === 201 || respuesta.ok) {
      formMatricula.reset();
      await cargarTodo();
      mostrarAlerta(
        "exito",
        `${respuesta.status} Created`,
        "Matrícula registrada correctamente."
      );
    } else {
      mostrarAlerta(
        "error",
        `${respuesta.status} ${respuesta.statusText}`,
        "No se pudo registrar la matrícula."
      );
    }
  } catch (error) {
    mostrarAlerta("error", "Error de red", "Falló la petición POST de matrícula.");
    console.error(error);
  }
});

// 4. Botón de recarga manual
btnRecargar.addEventListener("click", cargarTodo);

// 5. Prueba controlada de recurso inexistente (404 Not Found)
btnProbar404.addEventListener("click", async () => {
  const idInexistente = 999999;
  try {
    const respuesta = await obtenerPorId("aprendices", idInexistente);
    if (respuesta.status === 404) {
      mostrarAlerta(
        "error",
        "404 Not Found",
        `Prueba controlada exitosa: el aprendiz con ID ${idInexistente} no existe en el servidor.`
      );
    } else if (respuesta.ok) {
      mostrarAlerta(
        "advertencia",
        `${respuesta.status} OK`,
        `El recurso ${idInexistente} sí existía en la base de datos.`
      );
    }
  } catch (error) {
    mostrarAlerta("error", "Error de red", "No se pudo conectar con el servidor.");
    console.error(error);
  }
});

// Iniciar aplicación al cargar el documento
document.addEventListener("DOMContentLoaded", cargarTodo);