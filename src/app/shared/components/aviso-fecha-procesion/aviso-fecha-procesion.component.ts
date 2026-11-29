import { Component, Input } from '@angular/core';
import { IonicModule } from '@ionic/angular/lazy';
import { fechaLarga, fechaProcesionPorDefecto, hoyLocal } from '../../../core/utils/fechas';

/**
 * Texto bajo el campo "Fecha de la procesión". Explica qué fecha se pondrá si se deja vacío y qué
 * consecuencias tiene: al pasar la fecha, el paso pasa a "Pasos históricos" y queda solo de lectura.
 */
@Component({
  selector: 'app-aviso-fecha-procesion',
  standalone: true,
  imports: [IonicModule],
  template: `
    <p class="aviso" [class.aviso-pasada]="yaPasada">
      <ion-icon [name]="yaPasada ? 'warning-outline' : 'information-circle-outline'"></ion-icon>
      <span>
        @if (!fecha) {
          Si no indicas fecha, se pondrá <strong>el siguiente 1 de junio</strong> (ahora, el {{ porDefecto }}), después de la Semana Santa.
          Al día siguiente el paso pasará a «Pasos históricos» y quedará solo de lectura (no se podrán añadir
          costaleros ni cambiar ensayos, relevos o datos). Puedes cambiar la fecha editando el paso antes de que llegue.
        } @else if (yaPasada) {
          Esa fecha ya ha pasado: el paso será <strong>histórico</strong> desde el principio y solo se podrá consultar.
        } @else {
          El día siguiente a esta fecha el paso pasará a «Pasos históricos» y quedará solo de lectura.
          Puedes cambiar la fecha editando el paso antes de que llegue.
        }
      </span>
    </p>
  `,
  styles: [`
    .aviso {
      display: flex; align-items: flex-start; gap: 8px;
      margin: 6px 0 0; padding: 8px 10px;
      font-size: 0.78rem; line-height: 1.4;
      color: var(--mc-text-secondary);
      background: var(--mc-accent-subtle); border: 1px solid var(--mc-border); border-radius: 8px;
    }
    .aviso ion-icon { font-size: 1rem; flex-shrink: 0; margin-top: 1px; color: var(--mc-accent); }
    .aviso-pasada { border-color: var(--mc-warning); }
    .aviso-pasada ion-icon { color: var(--mc-warning); }
  `],
})
export class AvisoFechaProcesionComponent {
  /** Fecha escrita en el campo (ISO), o vacío */
  @Input() fecha = '';

  get porDefecto(): string { return fechaLarga(fechaProcesionPorDefecto()); }
  get yaPasada(): boolean { return !!this.fecha && this.fecha < hoyLocal(); }
}