// This file can be replaced during build by using the `fileReplacements` array.
// `ng build` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
  // Datos públicos del proyecto de Supabase. La clave «publishable» puede ir en la app: la protegen las reglas RLS.
  // NUNCA poner aquí la clave «secret» ni «service_role».
  supabaseUrl: 'https://acuxcxgxbficqcbjgwyw.supabase.co',
  supabaseKey: 'sb_publishable_8C0bRs0bcChdmBDWHQHxXw_PPXo0Ezt',
  // Dirección pública de la app web, para los enlaces de invitación (ej.: 'https://micuadrilla.app'). Vacía = la de la
  // ventana actual (sirve en el navegador; en la app de Android no sirve, hace falta ponerla cuando la web esté publicada).
  urlPublica: '',
};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/plugins/zone-error';  // Included with Angular CLI.
