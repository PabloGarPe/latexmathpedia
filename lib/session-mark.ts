// Marca «esta persona tenía sesión la última vez» (#526), como `next-themes` con el modo oscuro: el servidor
// no lee cookies (caché de Cloudflare), así que siempre pinta la versión sin sesión; esta marca, en
// `localStorage`, la lee un script en línea del `<head>` ANTES de pintar y pone `data-session="1"` en
// `<html>`, y el CSS enseña ya el esqueleto de la versión con sesión en vez de la cabecera pública. No es
// seguridad ni autenticación: solo una pista visual (si es falsa, el cambio a la versión pública ocurre en
// cuanto se sabe que no hay sesión). Google no tiene la marca y sigue viendo la versión pública.

export const SESSION_MARK_KEY = "mathtexpedia-had-session";

// Altura de cada zona de la portada con sesión la última vez (#526): el esqueleto la usa para medir lo mismo que
// lo que sustituye, porque cambia mucho de una persona a otra (con o sin aviso de valoración, con o sin ruta).
// Guardada por tamaño de pantalla (`d` escritorio, `m` móvil: la misma zona no mide lo mismo).
export const HOME_ZONES_KEY = "mathtexpedia-home-zones";
export type HomeZoneName = "head" | "follow";
export const HOME_ZONES_BREAKPOINT = 768;

// Se ejecuta en el `<head>`; sin dependencias ni módulos (va como texto) y a prueba de `localStorage`
// bloqueado. Además de `data-session`, deja las alturas guardadas en `--home-head-h` y `--home-follow-h`.
export const SESSION_MARK_SCRIPT = `try{var d=document.documentElement;if(localStorage.getItem(${JSON.stringify(SESSION_MARK_KEY)})==="1"){d.setAttribute("data-session","1");var z=JSON.parse(localStorage.getItem(${JSON.stringify(HOME_ZONES_KEY)})||"null");var s=z&&z[innerWidth>=${HOME_ZONES_BREAKPOINT}?"d":"m"];if(s){if(s.head>0)d.style.setProperty("--home-head-h",s.head+"px");if(s.follow>0)d.style.setProperty("--home-follow-h",s.follow+"px")}}}catch(e){}`;

// Recuerda la altura de una zona. Solo cliente; sin almacenamiento, se queda con la de por defecto.
export function saveHomeZoneHeight(zone: HomeZoneName, height: number) {
  if (!(height > 0)) return;
  try {
    const sizes = JSON.parse(localStorage.getItem(HOME_ZONES_KEY) ?? "null") ?? {};
    const bucket = window.innerWidth >= HOME_ZONES_BREAKPOINT ? "d" : "m";
    sizes[bucket] = { ...sizes[bucket], [zone]: Math.round(height) };
    localStorage.setItem(HOME_ZONES_KEY, JSON.stringify(sizes));
  } catch {
    // Sin almacenamiento: no pasa nada.
  }
}

// Guarda o quita la marca y refleja el cambio en `<html>`. Solo cliente.
export function setSessionMark(hasSession: boolean) {
  try {
    if (hasSession) localStorage.setItem(SESSION_MARK_KEY, "1");
    else localStorage.removeItem(SESSION_MARK_KEY);
  } catch {
    // Almacenamiento bloqueado: sin marca, la portada sigue funcionando como siempre.
  }
  if (typeof document === "undefined") return;
  if (hasSession) document.documentElement.setAttribute("data-session", "1");
  else document.documentElement.removeAttribute("data-session");
}
