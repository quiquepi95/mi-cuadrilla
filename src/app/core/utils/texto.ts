/**
 * Quita tildes y pasa a minúsculas para comparar texto sin importar
 * acentuación ni mayúsculas: "Héctor" == "hector" == "HÉCTOR".
 */
export const normalizar = (s: string): string =>
  s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
