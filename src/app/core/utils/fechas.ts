/**
 * Fecha de hoy en formato ISO (YYYY-MM-DD) usando la hora LOCAL del dispositivo.
 * (toISOString() usa UTC y cerca de medianoche daría el día equivocado.)
 */
export function hoyLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Fecha de procesión que se pone a un paso cuando el capataz no indica ninguna: el siguiente 1 de junio
 * posterior a `hoy` (la Semana Santa ya habrá pasado). Con hoy = 15/12/2026 o 10/01/2027 da 01/06/2027;
 * con hoy = 20/03/2026 da 01/06/2026. El 1 de junio de hoy cuenta como pasado (da el del año siguiente).
 * Se compara en texto ISO (YYYY-MM-DD), que ordena igual que las fechas.
 */
export function fechaProcesionPorDefecto(hoy: string = hoyLocal()): string {
  const anio = Number(hoy.slice(0, 4));
  return hoy < `${anio}-06-01` ? `${anio}-06-01` : `${anio + 1}-06-01`;
}

/** "1 de junio de 2027" a partir de una fecha ISO (YYYY-MM-DD), sin pasar por UTC */
export function fechaLarga(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}