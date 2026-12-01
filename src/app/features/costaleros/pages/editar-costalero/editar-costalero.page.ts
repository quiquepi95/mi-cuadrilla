import { Component, OnInit, inject, signal } from '@angular/core';
import { ContadorCaracteresDirective } from '../../../../shared/directives/contador-caracteres.directive';

import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { FormsModule } from '@angular/forms';
import { VolverFijoComponent } from '../../../../shared/components/volver-fijo/volver-fijo.component';
import { PersonasService, Persona } from '../../../../core/services/personas.service';
import { CostalerosRepository } from '../../../../core/services/costaleros.repository';
import { MENSAJE_ERROR_GUARDAR } from '../../../../core/services/pasos.repository';

@Component({
  selector: 'app-editar-costalero',
  standalone: true,
  imports: [RouterModule, IonicModule, FormsModule, VolverFijoComponent, ContadorCaracteresDirective],
  templateUrl: './editar-costalero.page.html',
  styleUrls: ['./editar-costalero.page.scss'],
})
export class EditarCostaleroPage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private personas = inject(PersonasService);
  private costalerosRepo = inject(CostalerosRepository);


  persona?: Persona;

  // Campos editables (copia para no mutar hasta guardar)
  nombre    = '';
  apellidos = '';
  telefono  = '';
  alias     = '';
  pasosExternos: number | null = 0;

  // Validación
  submitted          = false;
  telefonoConflicto?: Persona;  // otra persona con el mismo teléfono

  // Origen de la navegación para volver
  origen = '/costaleros';

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id') || '';
    this.origen = this.route.snapshot.queryParamMap.get('origen') || '/costaleros';
    this.persona = this.personas.buscarPorId(id);

    if (this.persona) {
      this.nombre    = this.persona.nombre;
      this.apellidos = this.persona.apellidos;
      this.telefono  = this.persona.telefono;
      this.alias     = this.persona.alias ?? '';
      this.pasosExternos = this.persona.pasos_externos ?? 0;
    }
  }

  onTelefonoBlur() {
    if (!this.telefono || !this.persona) return;
    const tel = this.telefono.trim();
    if (tel === this.persona.telefono) {
      // Sin cambio, no hay conflicto
      this.telefonoConflicto = undefined;
      return;
    }
    const existente = this.personas.buscarPorTelefono(tel);
    this.telefonoConflicto = existente && existente.id !== this.persona.id ? existente : undefined;
  }

  get nombreInvalido():    boolean { return this.submitted && !this.nombre.trim(); }
  get apellidosInvalido(): boolean { return this.submitted && !this.apellidos.trim(); }
  get telefonoInvalido():  boolean { return !!this.telefonoConflicto; }

  guardando = signal(false);
  errorGuardar = signal('');

  async guardar() {
    this.submitted = true;
    if (!this.nombre.trim() || !this.apellidos.trim() || this.telefonoConflicto || this.guardando()) return;
    this.guardando.set(true);
    this.errorGuardar.set('');

    try {
      await this.costalerosRepo.actualizarPersona(this.persona!.id, {
        nombre:    this.nombre.trim(),
        apellidos: this.apellidos.trim(),
        telefono:  this.telefono.trim(),
        alias:     this.alias.trim() || undefined,
        pasos_externos: Math.max(0, Math.min(20, Math.round(Number(this.pasosExternos) || 0))),
      });
    } catch {
      this.errorGuardar.set(MENSAJE_ERROR_GUARDAR);
      this.guardando.set(false);
      return;
    }

    this.guardando.set(false);
    this.router.navigateByUrl(this.origen);
  }
}