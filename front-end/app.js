/**
 * ============================================================================
 * Capa de Lógica de Interfaz (app.js)
 * Maneja el DOM, validaciones de campos, filtros, modal y retroalimentación HTTP.
 * Consume exclusivamente los servicios definidos en api.js.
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
const toastContenedor = document.getElementById("toast-contenedor");

const estadoServidor = document.getElementById("estado-servidor");
const textoEstadoServidor = document.getElementById("texto-estado-servidor");

const kpiAprendices = document.getElementById("kpi-aprendices");
const kpiOferta = document.getElementById("kpi-oferta");
const kpiMatriculas = document.getElementById("kpi-matriculas");
const kpiNotasBajas = document.getElementById("kpi-notas-bajas");

const tbodyAprendices = document.getElementById("tbody-aprendices");
const tbodyProgramas = document.getElementById("tbody-programas");
const tbodyCursos = document.getElementById("tbody-cursos");
const tbodyMatriculas = document.getElementById("tbody-matriculas");
const tbodyCalificaciones = document.getElementById("tbody-calificaciones");

const formAprendiz = document.getElementById("form-aprendiz");
const formMatricula = document.getElementById("form-matricula");
const selectAprendiz = document.getElementById("select-aprendiz");
const selectCurso = document.getElementById("select-curso");
const filtroAprendices = document.getElementById("filtro-aprendices");

const btnRecargar = document.getElementById("btn-recargar");
const btnProbar404 = document.getElementById("btn-probar-404");
const btnTema = document.getElementById("btn-tema");
const iconoTema = document.getElementById("icono-tema");
const modulos = Array.from(document.querySelectorAll(".modulo-seccion"));
const enlacesNavegacion = Array.from(document.querySelectorAll(".nav-secciones a"));

const modalConfirmacion = document.getElementById("modal-confirmacion");
const modalDescripcion = document.getElementById("modal-descripcion");
const btnModalCancelar = document.getElementById("btn-modal-cancelar");
const btnModalConfirmar = document.getElementById("btn-modal-confirmar");

// Estado en memoria para cruzar colecciones y filtrar en cliente
let cacheAprendices = [];
let cacheProgramas = [];
let cacheInstructores = [];
let cacheCursos = [];
let cacheMatriculas = [];
let cacheCalificaciones = [];
let idAprendizAEliminar = null;

function establecerTema(tema, guardar = false) {
  const esOscuro = tema === "oscuro";
  const etiqueta = esOscuro ? "Cambiar a tema claro" : "Cambiar a tema oscuro";

  document.documentElement.dataset.tema = esOscuro ? "oscuro" : "claro";
  btnTema.setAttribute("aria-label", etiqueta);
  btnTema.setAttribute("title", etiqueta);
  btnTema.setAttribute("aria-pressed", String(esOscuro));
  iconoTema.textContent = esOscuro ? "☀" : "☾";

  if (guardar) {
    localStorage.setItem("tema-gestion-academica", esOscuro ? "oscuro" : "claro");
  }
}

function inicializarTema() {
  const temaGuardado = localStorage.getItem("tema-gestion-academica");
  establecerTema(temaGuardado === "oscuro" ? "oscuro" : "claro");

  btnTema.addEventListener("click", () => {
    const temaActual = document.documentElement.dataset.tema;
    establecerTema(temaActual === "oscuro" ? "claro" : "oscuro", true);
  });
}

function mostrarModuloActivo() {
  const idSolicitado = window.location.hash.slice(1);
  const moduloActivo = modulos.find((modulo) => modulo.id === idSolicitado) || modulos[0];

  if (!moduloActivo) return;

  modulos.forEach((modulo) => {
    modulo.hidden = modulo !== moduloActivo;
  });

  enlacesNavegacion.forEach((enlace) => {
    const estaActivo = enlace.hash === `#${moduloActivo.id}`;
    enlace.classList.toggle("activo", estaActivo);
    if (estaActivo) {
      enlace.setAttribute("aria-current", "page");
    } else {
      enlace.removeAttribute("aria-current");
    }
  });
}

window.addEventListener("hashchange", mostrarModuloActivo);

// Expresiones regulares para validación de campos
const REGEX_SOLO_DIGITOS = /^\d+$/;
const REGEX_SOLO_LETRAS = /^[a-zA-ZÁÉÍÓÚáéíóúÜüÑñ\s]+$/;
const REGEX_CIUDAD = /^[a-zA-ZÁÉÍÓÚáéíóúÜüÑñ\s-]+$/;
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Escapa caracteres HTML para evitar inyección en plantillas.
 * @param {string|number} valor
 */
function escaparHtml(valor) {
  return String(valor ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Actualiza el indicador visual de conexión con el servidor en el encabezado.
 * @param {boolean} conectado
 */
function actualizarEstadoConexion(conectado) {
  estadoServidor.classList.remove("conectado", "desconectado");
  if (conectado) {
    estadoServidor.classList.add("conectado");
    textoEstadoServidor.textContent = "Servidor en línea (Puerto 3000)";
  } else {
    estadoServidor.classList.add("desconectado");
    textoEstadoServidor.textContent = "Sin conexión con :3000";
  }
}

/**
 * Muestra retroalimentación visual en el banner superior y como notificación Toast.
 * @param {"exito"|"advertencia"|"error"} tipo
 * @param {string} codigo - Ej: "200 OK", "201 Created", "404 Not Found"
 * @param {string} mensaje
 */
function mostrarAlerta(tipo, codigo, mensaje, mostrarToast = true) {
  zonaAlerta.className = `alerta ${tipo}`;
  alertaCodigo.textContent = codigo;
  alertaMensaje.textContent = mensaje;

  if (!mostrarToast) return;

  const toast = document.createElement("div");
  toast.className = `toast ${tipo}`;
  toast.innerHTML = `<span class="alerta-codigo">${escaparHtml(codigo)}</span><span>${escaparHtml(mensaje)}</span>`;
  toastContenedor.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 4500);
}

/* --------------------------------------------------------------------------
   Validación de campos del formulario
   -------------------------------------------------------------------------- */

/**
 * Actualiza el estado visual (válido/inválido) y mensaje de error de un campo.
 * @param {HTMLElement} input
 * @param {string} mensajeError
 * @returns {boolean}
 */
function aplicarEstadoCampo(input, mensajeError) {
  const contenedor = input.closest(".campo");
  const spanError = document.getElementById(`error-${input.id}`);
  if (!contenedor || !spanError) return !mensajeError;

  if (mensajeError) {
    contenedor.classList.remove("valido");
    contenedor.classList.add("invalido");
    input.setAttribute("aria-invalid", "true");
    spanError.textContent = mensajeError;
    return false;
  }

  contenedor.classList.remove("invalido");
  contenedor.classList.add("valido");
  input.setAttribute("aria-invalid", "false");
  spanError.textContent = "";
  return true;
}

/**
 * Limpia los estilos y mensajes de validación de un formulario.
 * @param {HTMLFormElement} formulario
 */
function limpiarValidacionFormulario(formulario) {
  formulario.querySelectorAll(".campo").forEach((campo) => {
    campo.classList.remove("valido", "invalido");
  });
  formulario.querySelectorAll(".campo-error").forEach((span) => {
    span.textContent = "";
  });
  formulario.querySelectorAll("input, select").forEach((ctrl) => {
    ctrl.removeAttribute("aria-invalid");
  });
}

/**
 * Reglas de validación por campo para el formulario de aprendices.
 * @param {HTMLInputElement} input
 * @returns {string} Mensaje de error o cadena vacía si es válido
 */
function validarCampoAprendiz(input) {
  const valor = input.value.trim();

  switch (input.id) {
    case "documento": {
      if (!valor) return "El número de documento es obligatorio.";
      if (!REGEX_SOLO_DIGITOS.test(valor)) {
        return "Ingresa solo dígitos numéricos, sin puntos ni espacios.";
      }
      if (valor.length < 6 || valor.length > 15) {
        return "El documento debe tener entre 6 y 15 dígitos.";
      }
      return "";
    }
    case "nombres": {
      if (!valor) return "Los nombres son obligatorios.";
      if (valor.length < 2) return "Ingresa al menos 2 caracteres.";
      if (!REGEX_SOLO_LETRAS.test(valor)) {
        return "Solo se permiten letras y espacios.";
      }
      return "";
    }
    case "apellidos": {
      if (!valor) return "Los apellidos son obligatorios.";
      if (valor.length < 2) return "Ingresa al menos 2 caracteres.";
      if (!REGEX_SOLO_LETRAS.test(valor)) {
        return "Solo se permiten letras y espacios.";
      }
      return "";
    }
    case "correo": {
      if (!valor) return "El correo electrónico es obligatorio.";
      if (!REGEX_CORREO.test(valor)) {
        return "Ingresa un correo válido (ej: nombre@dominio.com).";
      }
      return "";
    }
    case "telefono": {
      if (!valor) return "El número de teléfono es obligatorio.";
      if (!REGEX_SOLO_DIGITOS.test(valor)) {
        return "Ingresa solo números (sin guiones ni espacios).";
      }
      if (valor.length < 7 || valor.length > 15) {
        return "El teléfono debe tener entre 7 y 15 dígitos.";
      }
      return "";
    }
    case "fechaNacimiento": {
      if (!valor) return "La fecha de nacimiento es obligatoria.";
      const fechaIngresada = new Date(`${valor}T00:00:00`);
      if (Number.isNaN(fechaIngresada.getTime())) {
        return "La fecha ingresada no es válida.";
      }
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      if (fechaIngresada > hoy) {
        return "La fecha de nacimiento no puede ser futura.";
      }
      let edad = hoy.getFullYear() - fechaIngresada.getFullYear();
      const mesDif = hoy.getMonth() - fechaIngresada.getMonth();
      if (mesDif < 0 || (mesDif === 0 && hoy.getDate() < fechaIngresada.getDate())) {
        edad--;
      }
      if (edad < 14 || edad > 100) {
        return "La edad del aprendiz debe estar entre 14 y 100 años.";
      }
      return "";
    }
    case "ciudad": {
      if (!valor) return "La ciudad es obligatoria.";
      if (valor.length < 2) return "Ingresa al menos 2 caracteres.";
      if (!REGEX_CIUDAD.test(valor)) {
        return "Solo se permiten letras, espacios o guiones.";
      }
      return "";
    }
    default:
      return "";
  }
}

/**
 * Valida todos los campos del formulario de aprendices.
 * @returns {boolean}
 */
function validarFormularioAprendiz() {
  const campos = Array.from(formAprendiz.querySelectorAll("input"));
  let primerInvalido = null;
  let todoValido = true;

  for (const input of campos) {
    const error = validarCampoAprendiz(input);
    const esValido = aplicarEstadoCampo(input, error);
    if (!esValido) {
      todoValido = false;
      if (!primerInvalido) primerInvalido = input;
    }
  }

  if (primerInvalido) {
    primerInvalido.focus();
  }
  return todoValido;
}

/**
 * Valida los selects del formulario de matrícula.
 * @returns {boolean}
 */
function validarFormularioMatricula() {
  const aprendizIdRaw = selectAprendiz.value;
  const cursoIdRaw = selectCurso.value;

  let errorAprendiz = "";
  let errorCurso = "";

  if (!aprendizIdRaw) {
    errorAprendiz = "Selecciona un aprendiz de la lista.";
  } else {
    const aprendiz = cacheAprendices.find(
      (a) => String(a.id) === String(aprendizIdRaw)
    );
    if (aprendiz && aprendiz.estado !== "Activo") {
      errorAprendiz = "El aprendiz está Inactivo. Actívalo antes de matricularlo.";
    }
  }

  if (!cursoIdRaw) {
    errorCurso = "Selecciona un curso disponible.";
  } else if (aprendizIdRaw) {
    const yaMatriculado = cacheMatriculas.some(
      (m) =>
        String(m.aprendizId) === String(aprendizIdRaw) &&
        String(m.cursoId) === String(cursoIdRaw) &&
        m.estado === "Matriculado"
    );
    if (yaMatriculado) {
      errorCurso = "Este aprendiz ya tiene una matrícula activa en este curso.";
    }
  }

  const okAprendiz = aplicarEstadoCampo(selectAprendiz, errorAprendiz);
  const okCurso = aplicarEstadoCampo(selectCurso, errorCurso);

  if (!okAprendiz) selectAprendiz.focus();
  else if (!okCurso) selectCurso.focus();

  return okAprendiz && okCurso;
}

/* --------------------------------------------------------------------------
   Carga de datos desde json-server
   -------------------------------------------------------------------------- */

/**
 * Carga todas las colecciones desde json-server en paralelo.
 * @param {boolean} mostrarBanner - Si debe mostrar el banner 200 OK de carga
 */
async function cargarTodo(mostrarBanner = true, mostrarToast = false) {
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
      actualizarEstadoConexion(false);
      mostrarAlerta(
        "error",
        `${fallo.status} ${fallo.statusText}`,
        "No se pudieron cargar todas las colecciones del servidor."
      );
      return;
    }

    actualizarEstadoConexion(true);

    cacheAprendices = resAprendices.data;
    cacheProgramas = resProgramas.data;
    cacheInstructores = resInstructores.data;
    cacheCursos = resCursos.data;
    cacheMatriculas = resMatriculas.data;
    cacheCalificaciones = resCalificaciones.data;

    actualizarResumen();
    aplicarFiltroAprendices();
    renderizarProgramas(cacheProgramas);
    renderizarCursos(cacheCursos, cacheInstructores);
    llenarSelectsMatricula(cacheAprendices, cacheCursos);
    renderizarMatriculas(cacheMatriculas, cacheAprendices, cacheCursos);
    renderizarCalificaciones(
      cacheCalificaciones,
      cacheMatriculas,
      cacheAprendices,
      cacheCursos
    );

    if (mostrarBanner) {
      mostrarAlerta(
        "exito",
        `${resAprendices.status} OK`,
        "Datos académicos cargados correctamente desde el servidor.",
        mostrarToast
      );
    }
  } catch (error) {
    actualizarEstadoConexion(false);
    mostrarAlerta(
      "error",
      "Error de red",
      "No fue posible conectar con http://localhost:3000. Verifica que json-server esté en ejecución."
    );
    console.error(error);
  }
}

/**
 * Actualiza los indicadores KPI superiores.
 */
function actualizarResumen() {
  const activos = cacheAprendices.filter((a) => a.estado === "Activo").length;
  const notasBajas = cacheCalificaciones.filter((c) => Number(c.nota) < 3.0).length;

  kpiAprendices.textContent = `${activos} / ${cacheAprendices.length}`;
  kpiOferta.textContent = `${cacheProgramas.length} / ${cacheCursos.length}`;
  kpiMatriculas.textContent = String(cacheMatriculas.length);
  kpiNotasBajas.textContent = String(notasBajas);
}

/**
 * Filtra la tabla de aprendices según el texto buscado.
 */
function aplicarFiltroAprendices() {
  const termino = filtroAprendices.value.trim().toLowerCase();
  if (!termino) {
    renderizarAprendices(cacheAprendices);
    return;
  }

  const filtrados = cacheAprendices.filter((a) => {
    const nombreCompleto = `${a.nombres} ${a.apellidos}`.toLowerCase();
    return (
      String(a.documento).toLowerCase().includes(termino) ||
      nombreCompleto.includes(termino) ||
      String(a.ciudad).toLowerCase().includes(termino)
    );
  });

  renderizarAprendices(filtrados);
}

/* --------------------------------------------------------------------------
   Renderizado de tablas y listas desplegables (con data-label para móvil)
   -------------------------------------------------------------------------- */

function renderizarAprendices(aprendices) {
  if (!aprendices.length) {
    tbodyAprendices.innerHTML =
      '<tr><td colspan="5" class="texto-centro">No se encontraron aprendices para mostrar.</td></tr>';
    return;
  }

  tbodyAprendices.innerHTML = aprendices
    .map((aprendiz) => {
      const esActivo = aprendiz.estado === "Activo";
      const claseBadge = esActivo ? "badge-activo" : "badge-inactivo";
      const nombreCompleto = `${aprendiz.nombres} ${aprendiz.apellidos}`;
      return `
        <tr>
          <td data-label="Documento">${escaparHtml(aprendiz.documento)}</td>
          <td data-label="Nombre completo"><strong>${escaparHtml(nombreCompleto)}</strong></td>
          <td data-label="Ciudad">${escaparHtml(aprendiz.ciudad)}</td>
          <td data-label="Estado actual"><span class="badge ${claseBadge}">${escaparHtml(aprendiz.estado)}</span></td>
          <td data-label="Más información">
            <details class="detalle-fila">
              <summary>Ver detalles</summary>
              <div class="detalle-contenido">
                <dl class="datos-adicionales">
                  <div><dt>Correo</dt><dd>${escaparHtml(aprendiz.correo)}</dd></div>
                  <div><dt>Teléfono</dt><dd>${escaparHtml(aprendiz.telefono)}</dd></div>
                  <div><dt>Fecha de nacimiento</dt><dd>${escaparHtml(aprendiz.fechaNacimiento)}</dd></div>
                </dl>
                <div class="acciones-celda">
                  <button
                    type="button"
                    class="btn btn-estado"
                    data-accion="estado"
                    data-id="${escaparHtml(aprendiz.id)}"
                    data-estado="${escaparHtml(aprendiz.estado)}">
                    Cambiar a ${esActivo ? "Inactivo" : "Activo"}
                  </button>
                  <button
                    type="button"
                    class="btn btn-eliminar"
                    data-accion="eliminar"
                    data-id="${escaparHtml(aprendiz.id)}"
                    data-nombre="${escaparHtml(nombreCompleto)}"
                    data-documento="${escaparHtml(aprendiz.documento)}">
                    Eliminar
                  </button>
                </div>
              </div>
            </details>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderizarProgramas(programas) {
  if (!programas.length) {
    tbodyProgramas.innerHTML =
      '<tr><td colspan="3" class="texto-centro">No hay programas registrados.</td></tr>';
    return;
  }

  tbodyProgramas.innerHTML = programas
    .map(
      (programa) => `
      <tr>
        <td data-label="Código"><strong>${escaparHtml(programa.codigo)}</strong></td>
        <td data-label="Programa">${escaparHtml(programa.nombre)}</td>
        <td data-label="Detalles">
          <details class="detalle-fila">
            <summary>Ver detalles</summary>
            <div class="detalle-contenido">
              <dl class="datos-adicionales">
                <div><dt>Nivel</dt><dd><span class="badge badge-neutro">${escaparHtml(programa.nivel)}</span></dd></div>
                <div><dt>Duración</dt><dd>${escaparHtml(programa.duracion)} meses</dd></div>
                <div><dt>Estado</dt><dd>${programa.estado ? "Disponible" : "No disponible"}</dd></div>
              </dl>
            </div>
          </details>
        </td>
      </tr>
    `
    )
    .join("");
}

function renderizarCursos(cursos, instructores) {
  if (!cursos.length) {
    tbodyCursos.innerHTML =
      '<tr><td colspan="3" class="texto-centro">No hay cursos disponibles.</td></tr>';
    return;
  }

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
          <td data-label="Curso"><strong>${escaparHtml(curso.nombre)}</strong></td>
          <td data-label="Intensidad">${escaparHtml(curso.horas)} horas</td>
          <td data-label="Detalles">
            <details class="detalle-fila">
              <summary>Ver detalles</summary>
              <div class="detalle-contenido">
                <dl class="datos-adicionales">
                  <div><dt>Descripción</dt><dd>${escaparHtml(curso.descripcion)}</dd></div>
                  <div><dt>Instructor</dt><dd>${escaparHtml(nombreInstructor)}</dd></div>
                  <div><dt>Estado</dt><dd>${escaparHtml(curso.estado)}</dd></div>
                </dl>
              </div>
            </details>
          </td>
        </tr>
      `;
    })
    .join("");
}

function llenarSelectsMatricula(aprendices, cursos) {
  const valorAprendizPrevio = selectAprendiz.value;
  const valorCursoPrevio = selectCurso.value;

  selectAprendiz.innerHTML =
    '<option value="">Seleccione un aprendiz...</option>' +
    aprendices
      .map(
        (a) =>
          `<option value="${escaparHtml(a.id)}">${escaparHtml(a.documento)} - ${escaparHtml(a.nombres)} ${escaparHtml(a.apellidos)} (${escaparHtml(a.estado)})</option>`
      )
      .join("");

  selectCurso.innerHTML =
    '<option value="">Seleccione un curso...</option>' +
    cursos
      .map(
        (c) =>
          `<option value="${escaparHtml(c.id)}">${escaparHtml(c.nombre)} (${escaparHtml(c.horas)} h)</option>`
      )
      .join("");

  if (valorAprendizPrevio) selectAprendiz.value = valorAprendizPrevio;
  if (valorCursoPrevio) selectCurso.value = valorCursoPrevio;
}

function renderizarMatriculas(matriculas, aprendices, cursos) {
  if (!matriculas.length) {
    tbodyMatriculas.innerHTML =
      '<tr><td colspan="3" class="texto-centro">No hay matrículas registradas.</td></tr>';
    return;
  }

  tbodyMatriculas.innerHTML = matriculas
    .map((mat) => {
      const aprendiz = aprendices.find(
        (a) => String(a.id) === String(mat.aprendizId)
      );
      const curso = cursos.find((c) => String(c.id) === String(mat.cursoId));
      const esMatriculado = mat.estado === "Matriculado";

      return `
        <tr>
          <td data-label="Aprendiz">${aprendiz ? escaparHtml(`${aprendiz.nombres} ${aprendiz.apellidos}`) : "Aprendiz eliminado"}</td>
          <td data-label="Curso"><strong>${curso ? escaparHtml(curso.nombre) : "Curso no encontrado"}</strong></td>
          <td data-label="Detalles">
            <details class="detalle-fila">
              <summary>Ver detalles</summary>
              <div class="detalle-contenido">
                <dl class="datos-adicionales">
                  <div><dt>ID de matrícula</dt><dd>#${escaparHtml(mat.id)}</dd></div>
                  <div><dt>Fecha</dt><dd>${escaparHtml(mat.fechaMatricula)}</dd></div>
                  <div><dt>Estado</dt><dd><span class="badge ${esMatriculado ? "badge-activo" : "badge-inactivo"}">${escaparHtml(mat.estado)}</span></dd></div>
                </dl>
              </div>
            </details>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderizarCalificaciones(calificaciones, matriculas, aprendices, cursos) {
  if (!calificaciones.length) {
    tbodyCalificaciones.innerHTML =
      '<tr><td colspan="3" class="texto-centro">No hay calificaciones registradas.</td></tr>';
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

      const notaNum = Number(cal.nota);
      const esNotaBaja = notaNum < 3.0;

      return `
        <tr class="${esNotaBaja ? "nota-baja" : ""}">
          <td data-label="Aprendiz">${aprendiz ? escaparHtml(`${aprendiz.nombres} ${aprendiz.apellidos}`) : "No disponible"}</td>
          <td data-label="Curso">${curso ? escaparHtml(curso.nombre) : "No disponible"}</td>
          <td data-label="Nota" class="${esNotaBaja ? "valor-nota-baja" : "valor-nota-ok"}">
            ${notaNum.toFixed(1)} ${esNotaBaja ? '<span class="badge badge-inactivo">Menor a 3.0</span>' : ""}
          </td>
          <td data-label="Detalles">
            <details class="detalle-fila">
              <summary>Ver detalles</summary>
              <div class="detalle-contenido">
                <dl class="datos-adicionales">
                  <div><dt>Observación</dt><dd>${escaparHtml(cal.observacion)}</dd></div>
                  <div><dt>Fecha</dt><dd>${escaparHtml(cal.fecha)}</dd></div>
                </dl>
              </div>
            </details>
          </td>
        </tr>
      `;
    })
    .join("");
}

/* --------------------------------------------------------------------------
   Modal de confirmación accesible (DELETE)
   -------------------------------------------------------------------------- */

function abrirModalEliminar(id, nombre, documento) {
  idAprendizAEliminar = id;
  modalDescripcion.textContent = `¿Estás seguro de que deseas eliminar al aprendiz ${nombre} (Doc: ${documento})? Esta acción actualizará el archivo db.json de forma permanente.`;
  modalConfirmacion.classList.remove("oculto");
  btnModalCancelar.focus();
}

function cerrarModalEliminar() {
  idAprendizAEliminar = null;
  modalConfirmacion.classList.add("oculto");
}

/* --------------------------------------------------------------------------
   Eventos de usuario (Validación, POST, PATCH, DELETE y prueba 404)
   -------------------------------------------------------------------------- */

// Validación en vivo mientras el usuario interactúa con el formulario de aprendices
formAprendiz.querySelectorAll("input").forEach((input) => {
  input.addEventListener("blur", () => {
    const error = validarCampoAprendiz(input);
    aplicarEstadoCampo(input, error);
  });

  input.addEventListener("input", () => {
    const campo = input.closest(".campo");
    if (campo && (campo.classList.contains("invalido") || campo.classList.contains("valido"))) {
      const error = validarCampoAprendiz(input);
      aplicarEstadoCampo(input, error);
    }
  });
});

// Validación en vivo para matrícula
[selectAprendiz, selectCurso].forEach((select) => {
  select.addEventListener("change", () => {
    const campo = select.closest(".campo");
    if (campo && campo.classList.contains("invalido")) {
      validarFormularioMatricula();
    }
  });
});

// 1. Registrar nuevo aprendiz (POST) con validación de campos y documento único
formAprendiz.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  if (!validarFormularioAprendiz()) {
    mostrarAlerta(
      "advertencia",
      "Validación",
      "Revisa los campos resaltados antes de enviar el registro."
    );
    return;
  }

  const documentoInput = document.getElementById("documento");
  const documento = documentoInput.value.trim();
  const nombres = document.getElementById("nombres").value.trim();
  const apellidos = document.getElementById("apellidos").value.trim();
  const correo = document.getElementById("correo").value.trim();
  const telefono = document.getElementById("telefono").value.trim();
  const fechaNacimiento = document.getElementById("fechaNacimiento").value;
  const ciudad = document.getElementById("ciudad").value.trim();

  try {
    // Validar en servidor que el documento no esté duplicado antes del POST
    const resActuales = await obtenerRecurso("aprendices");
    if (!resActuales.ok) {
      mostrarAlerta(
        "error",
        `${resActuales.status} ${resActuales.statusText}`,
        "No se pudo verificar si el documento ya existe en el servidor."
      );
      return;
    }

    const existe = resActuales.data.some(
      (a) => String(a.documento).trim() === documento
    );

    if (existe) {
      aplicarEstadoCampo(
        documentoInput,
        `El documento ${documento} ya se encuentra registrado.`
      );
      documentoInput.focus();
      mostrarAlerta(
        "advertencia",
        "Validación",
        `El documento ${documento} ya existe en la base de datos.`
      );
      return;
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

    const respuesta = await crearRecurso("aprendices", nuevoAprendiz);
    if (respuesta.status === 201 || respuesta.ok) {
      formAprendiz.reset();
      limpiarValidacionFormulario(formAprendiz);
      await cargarTodo(false);
      mostrarAlerta(
        "exito",
        `${respuesta.status} Created`,
        `Aprendiz ${nombres} ${apellidos} registrado correctamente en db.json.`
      );
    } else {
      mostrarAlerta(
        "error",
        `${respuesta.status} ${respuesta.statusText}`,
        "No se pudo registrar el aprendiz."
      );
    }
  } catch (error) {
    actualizarEstadoConexion(false);
    mostrarAlerta("error", "Error de red", "Falló la petición POST al servidor.");
    console.error(error);
  }
});

// Filtro en tiempo real de aprendices
filtroAprendices.addEventListener("input", aplicarFiltroAprendices);

// 2. Acciones por fila en aprendices: Cambiar estado (PATCH) y abrir modal Eliminar (DELETE)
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
        await cargarTodo(false);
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
      actualizarEstadoConexion(false);
      mostrarAlerta("error", "Error de red", "Falló la petición PATCH.");
      console.error(error);
    }
  }

  if (accion === "eliminar") {
    abrirModalEliminar(id, boton.dataset.nombre, boton.dataset.documento);
  }
});

// Confirmar eliminación desde modal (DELETE)
btnModalConfirmar.addEventListener("click", async () => {
  if (!idAprendizAEliminar) return;
  const id = idAprendizAEliminar;
  cerrarModalEliminar();

  try {
    const respuesta = await eliminarRecurso("aprendices", id);
    if (respuesta.ok) {
      await cargarTodo(false);
      mostrarAlerta(
        "exito",
        `${respuesta.status} OK`,
        "Aprendiz eliminado correctamente de db.json."
      );
    } else {
      mostrarAlerta(
        "error",
        `${respuesta.status} ${respuesta.statusText}`,
        "No se pudo eliminar el aprendiz."
      );
    }
  } catch (error) {
    actualizarEstadoConexion(false);
    mostrarAlerta("error", "Error de red", "Falló la petición DELETE.");
    console.error(error);
  }
});

btnModalCancelar.addEventListener("click", cerrarModalEliminar);
modalConfirmacion.addEventListener("click", (evento) => {
  if (evento.target === modalConfirmacion) cerrarModalEliminar();
});
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && !modalConfirmacion.classList.contains("oculto")) {
    cerrarModalEliminar();
  }
});

// 3. Registrar nueva matrícula (POST)
formMatricula.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  if (!validarFormularioMatricula()) {
    mostrarAlerta(
      "advertencia",
      "Validación",
      "Corrige la selección de matrícula antes de continuar."
    );
    return;
  }

  const aprendizIdRaw = selectAprendiz.value;
  const cursoIdRaw = selectCurso.value;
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
      limpiarValidacionFormulario(formMatricula);
      await cargarTodo(false);
      mostrarAlerta(
        "exito",
        `${respuesta.status} Created`,
        "Matrícula registrada correctamente en el servidor."
      );
    } else {
      mostrarAlerta(
        "error",
        `${respuesta.status} ${respuesta.statusText}`,
        "No se pudo registrar la matrícula."
      );
    }
  } catch (error) {
    actualizarEstadoConexion(false);
    mostrarAlerta("error", "Error de red", "Falló la petición POST de matrícula.");
    console.error(error);
  }
});

// 4. Botón de recarga manual
btnRecargar.addEventListener("click", () => cargarTodo(true, true));

// 5. Prueba controlada de recurso inexistente (404 Not Found)
btnProbar404.addEventListener("click", async () => {
  const idInexistente = 999999;
  try {
    const respuesta = await obtenerPorId("aprendices", idInexistente);
    if (respuesta.status === 404) {
      mostrarAlerta(
        "error",
        "404 Not Found",
        `Prueba controlada exitosa: GET /aprendices/${idInexistente} no existe en el servidor.`
      );
    } else if (respuesta.ok) {
      mostrarAlerta(
        "advertencia",
        `${respuesta.status} OK`,
        `El recurso ${idInexistente} sí existía en la base de datos.`
      );
    }
  } catch (error) {
    actualizarEstadoConexion(false);
    mostrarAlerta("error", "Error de red", "No se pudo conectar con el servidor.");
    console.error(error);
  }
});

// Iniciar aplicación al cargar el documento
document.addEventListener("DOMContentLoaded", () => {
  mostrarModuloActivo();
  inicializarTema();

  const fechaInput = document.getElementById("fechaNacimiento");
  if (fechaInput) {
    fechaInput.max = new Date().toISOString().split("T")[0];
  }
  cargarTodo(true);
});
