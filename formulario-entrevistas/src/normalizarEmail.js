/**
 * FUNCIÓN: normalizarEmail
 * 
 * Limpia y estandariza una dirección de correo electrónico:
 * 1. Elimina espacios en blanco al inicio y al final (trim).
 * 2. Convierte todas las letras a minúsculas para comparaciones y persistencia homogénea.
 * 3. Valida de forma segura entradas vacías, nulas o con tipos no válidos, retornando una cadena vacía.
 *
 * @param {string} email - Dirección de correo electrónico a normalizar.
 * @returns {string} Correo electrónico limpio y en minúsculas.
 */
export function normalizarEmail(email) {
  if (typeof email !== 'string') {
    return '';
  }

  return email.trim().toLowerCase();
}
