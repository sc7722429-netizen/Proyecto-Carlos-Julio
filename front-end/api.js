/**
 * ============================================================================
 * Capa de Consumo de Servicios (api.js)
 * Módulo dedicado exclusivamente a las peticiones HTTP (fetch) contra json-server.
 * No manipula el DOM ni contiene lógica de interfaz.
 * ============================================================================
 */

const URL_BASE = "http://localhost:3000";

/**
 * Función auxiliar interna para procesar la respuesta de fetch
 * y devolver siempre un objeto uniforme con el estado HTTP y metadatos.
 * @param {Response} respuesta
 * @param {string} metodo
 * @param {string} endpoint
 */
async function procesarRespuesta(respuesta, metodo, endpoint) {
  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }

  return {
    ok: respuesta.ok,
    status: respuesta.status,
    statusText: respuesta.statusText || (respuesta.ok ? "OK" : "Error"),
    method: metodo,
    endpoint,
    data: datos,
  };
}

/**
 * Consulta todos los registros de una colección (GET /recurso).
 * @param {string} recurso - Nombre de la colección en db.json (ej: "aprendices")
 */
export async function obtenerRecurso(recurso) {
  const endpoint = `/${recurso}`;
  const respuesta = await fetch(`${URL_BASE}${endpoint}`);
  return procesarRespuesta(respuesta, "GET", endpoint);
}

/**
 * Consulta un registro específico por ID (GET /recurso/id).
 * Útil también para probar respuestas 404 Not Found.
 * @param {string} recurso
 * @param {string|number} id
 */
export async function obtenerPorId(recurso, id) {
  const endpoint = `/${recurso}/${id}`;
  const respuesta = await fetch(`${URL_BASE}${endpoint}`);
  return procesarRespuesta(respuesta, "GET", endpoint);
}

/**
 * Crea un nuevo registro en una colección (POST /recurso).
 * @param {string} recurso
 * @param {object} datos - Objeto JSON a guardar
 */
export async function crearRecurso(recurso, datos) {
  const endpoint = `/${recurso}`;
  const respuesta = await fetch(`${URL_BASE}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(datos),
  });
  return procesarRespuesta(respuesta, "POST", endpoint);
}

/**
 * Actualiza parcialmente un registro existente (PATCH /recurso/id).
 * @param {string} recurso
 * @param {string|number} id
 * @param {object} cambios - Solo los campos a modificar (ej: { estado: "Inactivo" })
 */
export async function actualizarParcial(recurso, id, cambios) {
  const endpoint = `/${recurso}/${id}`;
  const respuesta = await fetch(`${URL_BASE}${endpoint}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(cambios),
  });
  return procesarRespuesta(respuesta, "PATCH", endpoint);
}

/**
 * Elimina un registro existente (DELETE /recurso/id).
 * @param {string} recurso
 * @param {string|number} id
 */
export async function eliminarRecurso(recurso, id) {
  const endpoint = `/${recurso}/${id}`;
  const respuesta = await fetch(`${URL_BASE}${endpoint}`, {
    method: "DELETE",
  });
  return procesarRespuesta(respuesta, "DELETE", endpoint);
}
