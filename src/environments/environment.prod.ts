export const environment = {
  production: true,
  // Datos públicos del proyecto de Supabase. La clave «publishable» puede ir en la app: la protegen las reglas RLS.
  // NUNCA poner aquí la clave «secret» ni «service_role».
  supabaseUrl: 'https://acuxcxgxbficqcbjgwyw.supabase.co',
  supabaseKey: 'sb_publishable_8C0bRs0bcChdmBDWHQHxXw_PPXo0Ezt',
  // Dirección pública de la app web, para los enlaces de invitación (ej.: 'https://micuadrilla.app'). Vacía = la de la
  // ventana actual (sirve en el navegador; en la app de Android no sirve, hace falta ponerla cuando la web esté publicada).
  urlPublica: 'https://mi-cuadrilla.pages.dev',
};
