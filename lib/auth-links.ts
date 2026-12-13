// Enlaces a entrar y registrarse que devuelven a `path` al terminar.
export const loginHref = (path: string) => `/auth/login?redirect=${encodeURIComponent(path)}`
export const registerHref = (path: string) => `/auth/register?redirect=${encodeURIComponent(path)}`
