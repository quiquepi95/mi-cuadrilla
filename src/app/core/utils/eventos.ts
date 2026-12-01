import { Ensayo, TipoEvento } from '../models';

/** Opciones del desplegable «Tipo de evento», con lo que significa cada una */
export const TIPOS_EVENTO: { id: TipoEvento; etiqueta: string; ayuda: string }[] = [
  {
    id: 'ensayo',
    etiqueta: 'Ensayo (se pasa lista)',
    ayuda: 'Se pasa lista y cuenta en las estadísticas y en el reparto de relevos.',
  },
  {
    id: 'otros',
    etiqueta: 'Otros (sin pasar lista)',
    ayuda: 'Igualá, convivencia, retranqueo... Solo marca la fecha en la agenda: no se pasa lista ni cuenta como ensayo.',
  },
];

/** ¿Es un ensayo de verdad (se pasa lista y cuenta)? Sin tipo se considera ensayo. */
export function pasaLista(e: Pick<Ensayo, 'tipo'>): boolean {
  return (e.tipo ?? 'ensayo') === 'ensayo';
}