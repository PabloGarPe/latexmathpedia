import { apiClient, getFreshAccessToken } from "@/lib/api/client";
import { API_URL } from "@/lib/env";
import type { components } from "@/lib/api/schema";
import { ApiError } from "@/lib/api/errors";
import { onlyKind, type PdfKind } from "@/lib/pdf-kind";

export type PDFDto = components["schemas"]["PDFDto"];
export type CreatePDFDto = components["schemas"]["CreatePDFDto"];
export type UpdatePDFDto = components["schemas"]["UpdatePDFDto"];
export type PdfRatingDto = components["schemas"]["PdfRatingDto"];
export type PdfRatingSummaryDto = components["schemas"]["PdfRatingSummaryDto"];
export type PdfVote = components["schemas"]["RatePdfDto"]["vote"];
export type MyPdfVoteDto = components["schemas"]["MyPdfVoteDto"];

// Máximo de ids por petición a GET /me/pdf-ratings (el back da 400 con más).
export const MY_PDF_VOTES_MAX = 100;

// Catálogo completo (solo metadatos). Es el único listado que expone el backend, tanto para
// usuarios anónimos como autenticados y admin; el contenido se pide aparte con getPdfContent.
// Sin `kind` el back da solo apuntes (#378); ejercicios resueltos y exámenes se piden con su tipo (`useAllPdfs`
// junta los tres). Para los apuntes no se manda el parámetro (la URL de siempre) y `onlyKind` filtra aquí por si
// el back aún no distingue tipos y devuelve todo.
export async function getPdfs(kind: PdfKind = "NOTES") {
  const { data, error } = await apiClient.GET("/public/pdf/no-link", {
    params: { query: kind === "NOTES" ? {} : { kind } },
  });
  if (error) throw error;
  return onlyKind(data ?? [], kind);
}

// Ficha de un PDF sea del tipo que sea (GET /public/pdf/{id}): el catálogo `getPdfs` solo trae apuntes.
export async function getPdfById(pdfId: number) {
  const { data, response } = await apiClient.GET("/public/pdf/{pdfId}", { params: { path: { pdfId } } });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudo cargar el PDF");
  return data;
}

// Hileras del feed. Todas devuelven PDFDto[] (con viewCount); limit por defecto 10, máx. 20.
export async function getRecentPdfs(limit: number) {
  const { data, response } = await apiClient.GET("/public/pdf/recent", {
    params: { query: { limit } },
  });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudo cargar la hilera de PDFs");
  return data;
}

export async function getTopPdfs(limit: number) {
  const { data, response } = await apiClient.GET("/public/pdf/top", {
    params: { query: { limit } },
  });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudo cargar la hilera de PDFs");
  return data;
}

// Hilera "Mejor valorados" (pública): solo PDFs con 3 votos o más y más 👍 que 👎; [] si ninguno cumple.
export async function getTopRatedPdfs(limit: number) {
  const { data, response } = await apiClient.GET("/public/pdf/top-rated", {
    params: { query: { limit } },
  });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudo cargar la hilera de PDFs");
  return data;
}

// Apuntes abiertos por el usuario, del último abierto al más antiguo y sin repetir (#506). Cada uno trae
// `lastViewedAt` (UTC), que no sale en ningún otro endpoint. 10 por defecto y 20 como máximo; sin `kind`, solo
// apuntes. Requiere JWT; [] si aún no ha abierto nada.
export async function getMyRecentPdfs(limit: number) {
  const { data, response } = await apiClient.GET("/pdf/recent/me", {
    params: { query: { limit } },
  });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudo cargar la hilera de PDFs");
  return data;
}

// Como getRecentPdfs pero solo de las asignaturas suscritas (requiere JWT); [] sin suscripciones.
export async function getRecentSubscribedPdfs(limit: number) {
  const { data, response } = await apiClient.GET("/pdf/recent/subscribed", {
    params: { query: { limit } },
  });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudo cargar la hilera de PDFs");
  return data;
}

// Binario del PDF (application/pdf), servido por el back desde S3 sin exponer la URL.
// El JWT (lo añade el middleware de apiClient) solo hace falta si el accessLevel del PDF no es
// PUBLIC; sin él, el back no registra la vista.
export async function getPdfContent(pdfId: number) {
  const { data, error, response } = await apiClient.GET("/public/pdf/{pdfId}/content", {
    params: { path: { pdfId } },
    parseAs: "arrayBuffer",
  });
  // Con status para distinguir el 404 (borrado) de otros fallos, y con code para el 403 de un PDF de pago.
  if (!response.ok || data === undefined) {
    const code = (error as { code?: string } | undefined)?.code;
    throw new ApiError(response.status, "No se pudo cargar el PDF", code);
  }
  return data;
}

// Primeras páginas del PDF, sin sesión (404 si no tiene vista previa).
export async function getPdfPreview(pdfId: number) {
  const { data, response } = await apiClient.GET("/public/pdf/{pdfId}/preview", {
    params: { path: { pdfId } },
    parseAs: "arrayBuffer",
  });
  if (!response.ok || data === undefined) throw new ApiError(response.status, "No se pudo cargar la vista previa");
  return data as ArrayBuffer;
}

// Valoración del PDF y mi voto (requiere JWT). Si todavía no se ha pedido el binario con
// getPdfContent llega con cannotVoteReason NOT_VIEWED: es esa petición la que registra la vista.
export async function getPdfRating(pdfId: number) {
  const { data, response } = await apiClient.GET("/pdf/{pdfId}/rating", {
    params: { path: { pdfId } },
  });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudo cargar la valoración");
  return data;
}

// Mis votos en un lote de PDFs: solo vienen los votados (máximo MY_PDF_VOTES_MAX ids).
export async function getMyPdfVotes(pdfIds: number[]) {
  const { data, response } = await apiClient.GET("/me/pdf-ratings", {
    params: { query: { pdfIds: pdfIds.slice(0, MY_PDF_VOTES_MAX) } },
    querySerializer: { array: { style: "form", explode: false } },
  });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudieron cargar tus valoraciones");
  return data;
}

// Vota o cambia el voto (idempotente). Devuelve la valoración ya recalculada. Un 403 (autor o PDF
// no abierto) llega con el cuerpo vacío: el motivo está en cannotVoteReason de getPdfRating.
export async function ratePdf(pdfId: number, vote: PdfVote) {
  const { data, response } = await apiClient.PUT("/pdf/{pdfId}/rating", {
    params: { path: { pdfId } },
    body: { vote },
  });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudo guardar la valoración");
  return data;
}

// Retira mi voto (204, también si no había). No devuelve la valoración recalculada.
export async function removePdfRating(pdfId: number) {
  const { response } = await apiClient.DELETE("/pdf/{pdfId}/rating", {
    params: { path: { pdfId } },
  });
  if (!response.ok) throw new ApiError(response.status, "No se pudo retirar la valoración");
}

// create/update son multipart/form-data: parte "data" (JSON) + parte "file" (PDF). La parte
// "data" va como Blob application/json porque Spring (@RequestPart) la deserializa según su
// Content-Type.
function toPdfFormData(data: CreatePDFDto | UpdatePDFDto, file?: File) {
  const formData = new FormData();
  formData.append("data", new Blob([JSON.stringify(data)], { type: "application/json" }));
  if (file) formData.append("file", file);
  return formData;
}

// Callback con la fracción enviada (0..1) de la subida.
export type UploadProgress = (fraction: number) => void;

// fetch no informa del progreso de una subida, así que create/update usan XMLHttpRequest. Es
// la excepción a apiClient y por eso vive aquí, en la capa lib/api, con el mismo Bearer.
async function sendPdfForm(
  method: "POST" | "PUT",
  path: string,
  formData: FormData,
  failureMessage: string,
  onProgress?: UploadProgress,
) {
  const token = await getFreshAccessToken();
  return new Promise<PDFDto | undefined>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, `${API_URL}${path}`);
    xhr.setRequestHeader("Accept", "application/json");
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new ApiError(xhr.status, failureMessage));
        return;
      }
      onProgress?.(1);
      try {
        resolve(xhr.responseText ? (JSON.parse(xhr.responseText) as PDFDto) : undefined);
      } catch {
        resolve(undefined);
      }
    };
    // Sin respuesta (red caída, CORS): status 0, lo que ningún caso de pdfMutationErrorMessage cubre.
    xhr.onerror = () => reject(new ApiError(0, failureMessage));
    xhr.send(formData);
  });
}

export function createPdf(data: CreatePDFDto, file: File, onProgress?: UploadProgress) {
  return sendPdfForm("POST", "/pdf/create", toPdfFormData(data, file), "No se pudo crear el PDF", onProgress);
}

export function updatePdf(pdfId: number, data: UpdatePDFDto, file?: File, onProgress?: UploadProgress) {
  return sendPdfForm(
    "PUT",
    `/pdf/update/${pdfId}`,
    toPdfFormData(data, file),
    "No se pudo actualizar el PDF",
    onProgress,
  );
}

export async function deletePdf(pdfId: number) {
  const { response } = await apiClient.DELETE("/pdf/delete/{pdfId}", {
    params: { path: { pdfId } },
  });
  if (!response.ok) throw new ApiError(response.status, "No se pudo eliminar el PDF");
}

// El back responde a los errores de create/update con el cuerpo vacío, así que solo el
// status distingue los casos (ver descripciones de 400/404/409 en api-docs.json).
export function pdfMutationErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback;
  switch (error.status) {
    case 400:
      return "Datos no válidos: revisa los autores (repetidos o email con varios usuarios) y el fichero.";
    case 404:
      return "Algún email de autor no corresponde a ningún usuario, o la asignatura/tema ya no existe.";
    case 409:
      return "Ya existe un PDF con ese nombre.";
    default:
      return fallback;
  }
}
