import type {
  AttractionTrailFields,
  TrailBbox,
  TrailGeoJson,
  TrailPosition,
  TrailSummary,
} from "../types/Attraction";

export const TRAIL_FILE_MAX_SIZE_MB = 10;
export const TRAIL_FILE_ACCEPT =
  ".kmz,.kml,application/vnd.google-earth.kmz,application/vnd.google-earth.kml+xml";

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function isTrailBbox(value: unknown): value is TrailBbox {
  return (
    Array.isArray(value) && value.length === 4 && value.every(isFiniteNumber)
  );
}

export function isTrailSummary(value: unknown): value is TrailSummary {
  if (!value || typeof value !== "object") return false;
  const summary = value as TrailSummary;
  return isFiniteNumber(summary.distanceMeters) && isTrailBbox(summary.bbox);
}

export function isTrailGeoJson(value: unknown): value is TrailGeoJson {
  if (!value || typeof value !== "object") return false;
  const geoJson = value as TrailGeoJson;
  return (
    geoJson.type === "FeatureCollection" && Array.isArray(geoJson.features)
  );
}

export function hasTrailFile(attraction?: AttractionTrailFields | null) {
  return Boolean(attraction?.trailFile && attraction?.trailFileUrl);
}

/** GeoJSON é [lon, lat]; o Leaflet quer [lat, lon]. */
export function toLatLng(position: TrailPosition): [number, number] {
  return [position[1], position[0]];
}

/** bbox [oeste, sul, leste, norte] -> [[sul, oeste], [norte, leste]]. */
export function bboxToLatLngBounds(
  bbox: TrailBbox
): [[number, number], [number, number]] {
  return [
    [bbox[1], bbox[0]],
    [bbox[3], bbox[2]],
  ];
}

export function formatTrailDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} km`;
}

interface ApiErrorLike {
  response?: { status?: number; data?: { message?: unknown } };
}

export function apiErrorMessage(error: unknown): string | null {
  const message = (error as ApiErrorLike | null)?.response?.data?.message;
  return typeof message === "string" && message ? message : null;
}

export function trailErrorMessage(error: unknown): string {
  const status = (error as ApiErrorLike | null)?.response?.status;
  const message = apiErrorMessage(error);
  if (typeof message === "string" && message) return message;
  if (status === 413) {
    return `Arquivo muito grande. Tamanho máximo: ${TRAIL_FILE_MAX_SIZE_MB}MB`;
  }
  if (status === 404) {
    return "Envio de trilha ainda não disponível na API ou atração não encontrada.";
  }
  return "Erro ao enviar o arquivo da trilha";
}

export function validateTrailFile(file: File): string | null {
  if (!/\.(kmz|kml)$/i.test(file.name)) {
    return "Envie um arquivo .kmz ou .kml";
  }
  if (file.size > TRAIL_FILE_MAX_SIZE_MB * 1024 * 1024) {
    return `Arquivo muito grande. Tamanho máximo: ${TRAIL_FILE_MAX_SIZE_MB}MB`;
  }
  return null;
}
