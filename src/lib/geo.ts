/**
 * Utilidades geográficas de la app: distancia entre coordenadas, decodificación de polylines de
 * la API y formato de distancias y duraciones.
 */

/** Coordenada en grados. */
export interface Coordenada {
  lat: number;
  lng: number;
}

/** Distancia en metros entre dos coordenadas (Haversine). */
export function distanciaM(a: Coordenada, b: Coordenada): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_008.8 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Decodifica una polyline de Google (precisión 5) a una lista de [lng, lat] para MapLibre. */
export function decodificarPolyline(texto: string | null | undefined): [number, number][] {
  if (!texto) return [];
  const puntos: [number, number][] = [];
  let indice = 0;
  let lat = 0;
  let lng = 0;
  const leer = () => {
    let resultado = 0;
    let desplazamiento = 0;
    let byte: number;
    do {
      byte = texto.charCodeAt(indice++) - 63;
      resultado |= (byte & 0x1f) << desplazamiento;
      desplazamiento += 5;
    } while (byte >= 0x20);
    return resultado & 1 ? ~(resultado >> 1) : resultado >> 1;
  };
  while (indice < texto.length) {
    lat += leer();
    lng += leer();
    puntos.push([lng / 1e5, lat / 1e5]);
  }
  return puntos;
}

/** Grados × 10⁷ → grados. */
export const deE7 = (valor: number) => valor / 1e7;

/** Distancia legible: "850 m", "12.4 km". */
export function formatearDistancia(metros: number): string {
  if (metros < 1000) return `${Math.round(metros)} m`;
  return `${(metros / 1000).toFixed(metros < 100_000 ? 1 : 0)} km`;
}

/** Duración legible desde minutos: "45 min", "3 h 05 min". */
export function formatearDuracion(minutos: number): string {
  const m = Math.max(0, Math.round(minutos));
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
}

/** Cronómetro "1:05:09" desde un instante ISO hasta `ahora`. */
export function cronometro(desde: string, ahora = Date.now()): string {
  const total = Math.max(0, Math.floor((ahora - Date.parse(desde)) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const dosDigitos = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${dosDigitos(m)}:${dosDigitos(s)}` : `${m}:${dosDigitos(s)}`;
}
