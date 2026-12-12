// Estado inicial de una herramienta: los parámetros de la URL (`?n=10&p=0,25`) que llegan del servidor.
export type ToolProps = { initial: Record<string, string | undefined> }
