import { Component, EventEmitter, Input, Output } from '@angular/core';
import { TipoEvento } from '../../../core/models';
import { TIPOS_EVENTO } from '../../../core/utils/eventos';

/**
 * Desplegable «Tipo de evento» (Ensayo / Otros) con un texto que explica qué significa la opción elegida.
 * Lo usan el formulario de evento y el segundo paso de «Nuevo paso».
 */
@Component({
  selector: 'app-selector-tipo-evento',
  standalone: true,
  template: `
    <div class="campo">
      <label class="etiqueta" [attr.for]="inputId">Tipo de evento</label>
      <select class="selector" [id]="inputId" (change)="cambiar($any($event.target).value)">
        @for (t of tipos; track t.id) {
          <option [value]="t.id" [selected]="t.id === tipo">{{ t.etiqueta }}</option>
        }
      </select>
      <span class="ayuda">{{ ayuda }}</span>
    </div>
  `,
  styles: [`
    .campo { display: flex; flex-direction: column; gap: 5px; }
    .etiqueta { font-size: 0.82rem; font-weight: 600; color: var(--mc-text-secondary); }
    .selector {
      appearance: none;
      width: 100%;
      background: var(--mc-bg);
      border: 1px solid var(--mc-border);
      border-radius: 8px;
      padding: 10px 32px 10px 13px;
      color: var(--mc-text);
      font-size: 0.9rem;
      font-family: inherit;
      outline: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%239a8a72' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 12px center;
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .selector:focus { border-color: var(--mc-accent); box-shadow: 0 0 0 3px var(--mc-accent-subtle); }
    .selector option { background: #1a1a2e; color: #f0e6d3; }
    .ayuda { font-size: 0.75rem; color: var(--mc-text-muted); }
  `],
})
export class SelectorTipoEventoComponent {
  @Input() tipo: TipoEvento = 'ensayo';
  @Input() inputId = 'tipo-evento';
  @Output() tipoChange = new EventEmitter<TipoEvento>();

  readonly tipos = TIPOS_EVENTO;

  get ayuda(): string {
    return this.tipos.find(t => t.id === this.tipo)?.ayuda ?? '';
  }

  cambiar(valor: string) {
    this.tipo = valor === 'otros' ? 'otros' : 'ensayo';
    this.tipoChange.emit(this.tipo);
  }
}