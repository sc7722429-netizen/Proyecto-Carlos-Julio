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

function escaparHTML(valor) {
  const entidades = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };

  return String(valor ?? "").replace(/[&<>"']/g, (caracter) => entidades[caracter]);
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
          <td>${escaparHTML(aprendiz.documento)}</td>
          <td>${escaparHTML(aprendiz.nombres)} ${escaparHTML(aprendiz.apellidos)}</td>
          <td>${escaparHTML(aprendiz.ciudad)}</td>
          <td><span class="badge ${claseBadge}">${escaparHTML(aprendiz.estado)}</span></td>
          <td class="acciones-celda">
            ${esActivo
              ? `<button
                  type="button"
                  class="btn btn-estado"
                  data-accion="desactivar"
                  data-id="${escaparHTML(aprendiz.id)}">
                  Desactivar
                </button>`
              : ""}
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
        <td><strong>${escaparHTML(prog.codigo)}</strong></td>
        <td>${escaparHTML(prog.nombre)}</td>
        <td>${escaparHTML(prog.nivel)}</td>
        <td>${escaparHTML(prog.duracion)} meses</td>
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
          <td><strong>${escaparHTML(curso.nombre)}</strong></td>
          <td>${escaparHTML(curso.descripcion)}</td>
          <td>${escaparHTML(curso.horas)} horas</td>
          <td>${escaparHTML(nombreInstructor)}</td>
        </tr>
      `;
    })
    .join("");
}

function llenarSelectsMatricula(aprendices, cursos) {
  const aprendicesActivos = aprendices.filter(
    (aprendiz) => aprendiz.estado === "Activo"
  );

  selectAprendiz.innerHTML =
    `<option value="">${aprendicesActivos.length
      ? "Seleccione un aprendiz..."
      : "No hay aprendices activos disponibles."}</option>` +
    aprendicesActivos
      .map(
        (aprendiz) =>
          `<option value="${escaparHTML(aprendiz.id)}">${escaparHTML(aprendiz.documento)} - ${escaparHTML(aprendiz.nombres)} ${escaparHTML(aprendiz.apellidos)}</option>`
      )
      .join("");

  selectCurso.innerHTML =
    '<option value="">Seleccione un curso...</option>' +
    cursos
      .map(
        (curso) =>
          `<option value="${escaparHTML(curso.id)}">${escaparHTML(curso.nombre)} (${escaparHTML(curso.horas)} h)</option>`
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
          <td>${escaparHTML(mat.id)}</td>
          <td>${aprendiz
            ? `${escaparHTML(aprendiz.nombres)} ${escaparHTML(aprendiz.apellidos)}`
            : "Aprendiz no encontrado"}</td>
          <td>${escaparHTML(curso ? curso.nombre : "Curso no encontrado")}</td>
          <td>${escaparHTML(mat.fechaMatricula)}</td>
          <td>${escaparHTML(mat.estado)}</td>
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
          <td>${aprendiz
            ? `${escaparHTML(aprendiz.nombres)} ${escaparHTML(aprendiz.apellidos)}`
            : "No disponible"}</td>
          <td>${escaparHTML(curso ? curso.nombre : "No disponible")}</td>
          <td class="${esNotaBaja ? "valor-nota-baja" : ""}">${Number(cal.nota).toFixed(1)}</td>
          <td>${escaparHTML(cal.observacion)}</td>
          <td>${escaparHTML(cal.fecha)}</td>
        </tr>
      `;
    })
    .join("");
}

/* --------------------------------------------------------------------------
   Eventos de usuario (POST, PATCH y prueba 404)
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

// 2. Desactivar aprendices mediante PATCH; no se permite su eliminación
tbodyAprendices.addEventListener("click", async (evento) => {
  const boton = evento.target.closest("button");
  if (!boton) return;

  const accion = boton.dataset.accion;
  const id = boton.dataset.id;

  if (accion === "desactivar") {
    try {
      const respuesta = await actualizarParcial("aprendices", id, {
        estado: "Inactivo",
      });

      if (respuesta.ok) {
        await cargarTodo();
        mostrarAlerta(
          "exito",
          `${respuesta.status} OK`,
          'El aprendiz fue desactivado correctamente.'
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

  const aprendizSeleccionado = cacheAprendices.find(
    (aprendiz) => String(aprendiz.id) === String(aprendizIdRaw)
  );
  if (!aprendizSeleccionado || aprendizSeleccionado.estado !== "Activo") {
    mostrarAlerta(
      "advertencia",
      "Validación",
      "Solo se pueden matricular aprendices activos."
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