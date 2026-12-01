import { Directive, ElementRef, HostListener, OnDestroy, OnInit, Renderer2, inject } from '@angular/core';
import { NgControl } from '@angular/forms';
import { Subscription } from 'rxjs';

/** A partir de qué parte del límite se muestra el contador (0,8 = al llegar al 80 %) */
const UMBRAL = 0.8;

/**
 * Contador de caracteres discreto para un campo de texto con `maxlength`.
 *
 * Uso: <input maxlength="150" appContador [(ngModel)]="..." />  (también en <textarea>)
 *
 * Solo aparece cuando el texto ocupa el 80 % del límite o más, justo debajo del campo, pequeño y apagado
 * ("132 / 150"). Al llegar al límite cambia de color. Mientras se escribe con normalidad no se ve.
 * El elemento se crea con Renderer2 (no depende del repintado de Angular, que aquí no usa zone.js).
 * Se pone solo en campos cuyo padre es un bloque normal (los `.field` de los formularios): no en filas flex.
 */
@Directive({
  selector: 'input[appContador][maxlength], textarea[appContador][maxlength]',
  standalone: true,
})
export class ContadorCaracteresDirective implements OnInit, OnDestroy {
  private el = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef);
  private renderer = inject(Renderer2);
  private ngControl = inject(NgControl, { optional: true, self: true });

  private contador?: HTMLElement;
  private suscripcion?: Subscription;

  ngOnInit() {
    const input = this.el.nativeElement;
    this.contador = this.renderer.createElement('span');
    this.renderer.addClass(this.contador, 'contador-caracteres');
    this.renderer.setStyle(this.contador, 'display', 'none');
    this.renderer.setAttribute(this.contador, 'aria-live', 'polite');
    this.renderer.insertBefore(input.parentNode, this.contador, this.renderer.nextSibling(input));

    // Cambios que no vienen del teclado (por ejemplo, al rellenar el campo desde una sugerencia)
    this.suscripcion = this.ngControl?.valueChanges?.subscribe(() => this.actualizar());
    this.actualizar();
  }

  ngOnDestroy() {
    this.suscripcion?.unsubscribe();
    if (this.contador) this.renderer.removeChild(this.contador.parentNode, this.contador);
  }

  @HostListener('input')
  actualizar() {
    if (!this.contador) return;
    const input = this.el.nativeElement;
    const max = Number(input.getAttribute('maxlength')) || 0;
    const largo = input.value.length;
    const visible = max > 0 && largo >= max * UMBRAL;

    this.renderer.setStyle(this.contador, 'display', visible ? 'block' : 'none');
    if (!visible) return;
    this.contador.textContent = `${largo} / ${max}`;
    if (largo >= max) this.renderer.addClass(this.contador, 'contador-lleno');
    else this.renderer.removeClass(this.contador, 'contador-lleno');
  }
}