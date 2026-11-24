/**
 * Mapa con MapLibre GL y teselas de OpenFreeMap (estilo oscuro, sin clave).
 *
 * - `ruta`: recorrido que se DIBUJA animado (la línea crece de inicio a fin) al aparecer.
 * - `posicion`: marcador que se DESLIZA entre la posición anterior y la nueva (interpolación con
 *   `animate()` de Motion) y gira según el rumbo, para que no "salte" en el mapa en vivo.
 * - `calor`: puntos para un mapa de calor (inicios de viaje).
 *
 * Se exporta por defecto para cargarlo con `React.lazy` (MapLibre pesa; no va en el arranque).
 */
import 'maplibre-gl/dist/maplibre-gl.css';
import { type GeoJSONSource, LngLatBounds, Map as MapaLibre, Marker, setWorkerUrl } from 'maplibre-gl';
// El worker de MapLibre se empaqueta aparte con Vite (?worker&url): MapLibre arma su URL de forma
// dinámica y Vite no la detecta sola.
import urlWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { animate, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

setWorkerUrl(urlWorker);

/** Estilo del mapa (configurable por variable de entorno). */
const ESTILO = import.meta.env.VITE_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/dark';
/** Centro por defecto: San Salvador. */
const CENTRO: [number, number] = [-89.2182, 13.6929];

export interface MapaBaseProps {
  ruta?: [number, number][];
  posicion?: { lng: number; lat: number; rumbo?: number | null } | null;
  calor?: [number, number][];
  /** Seguir la posición con la cámara. */
  seguir?: boolean;
  className?: string;
  etiqueta: string;
}

/** Crea el elemento HTML del marcador (punto lima con halo y flecha de rumbo). */
function crearMarcador() {
  const el = document.createElement('div');
  el.className = 'marcador-vehiculo';
  el.innerHTML =
    '<span class="marcador-halo"></span><span class="marcador-punto"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 3l6 16-6-4-6 4z" fill="#0b0d12"/></svg></span>';
  return el;
}

/**
 * Mapa interactivo.
 */
export default function MapaBase({ ruta, posicion, calor, seguir = false, className, etiqueta }: MapaBaseProps) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaLibre | null>(null);
  const marcador = useRef<Marker | null>(null);
  const ultimaPosicion = useRef<{ lng: number; lat: number } | null>(null);
  const listo = useRef(false);
  /** Tareas que esperan a que el estilo del mapa termine de cargar. */
  const enEspera = useRef<(() => void)[]>([]);
  /** Ejecuta la tarea ahora si el mapa está listo, o cuando cargue. */
  const cuandoEsteListo = useCallback((tarea: () => void) => {
    if (listo.current) tarea();
    else enEspera.current.push(tarea);
  }, []);
  const reducir = useReducedMotion();

  // Crear el mapa una sola vez.
  useEffect(() => {
    if (!contenedor.current) return;
    const instancia = new MapaLibre({
      container: contenedor.current,
      style: ESTILO,
      center: CENTRO,
      zoom: 12,
      attributionControl: { compact: true },
    });
    mapa.current = instancia;
    instancia.on('load', () => {
      listo.current = true;
      instancia.addSource('ruta', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      instancia.addLayer({
        id: 'ruta',
        type: 'line',
        source: 'ruta',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#a3e635', 'line-width': 5, 'line-opacity': 0.9 },
      });
      instancia.addSource('calor', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      instancia.addLayer({
        id: 'calor',
        type: 'heatmap',
        source: 'calor',
        paint: {
          'heatmap-radius': 22,
          'heatmap-intensity': 1.1,
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0,
            'rgba(57,135,229,0)',
            0.3,
            '#3987e5',
            0.6,
            '#facc15',
            1,
            '#fb923c',
          ],
        },
      });
      for (const tarea of enEspera.current.splice(0)) tarea();
    });
    return () => {
      listo.current = false;
      instancia.remove();
      mapa.current = null;
      marcador.current = null;
    };
  }, []);

  // Recorrido: se dibuja creciendo y la cámara lo encuadra.
  useEffect(() => {
    const instancia = mapa.current;
    if (!instancia || !ruta) return;
    let detener: (() => void) | undefined;
    const dibujar = () => {
      const fuente = instancia.getSource('ruta') as GeoJSONSource | undefined;
      if (!fuente || ruta.length === 0) return;
      const pintar = (hasta: number) =>
        fuente.setData({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: ruta.slice(0, Math.max(2, hasta)) },
        });
      const limites = ruta.reduce(
        (b, c) => b.extend(c),
        new LngLatBounds(ruta[0] as [number, number], ruta[0] as [number, number]),
      );
      if (!seguir) instancia.fitBounds(limites, { padding: 48, duration: reducir ? 0 : 600, maxZoom: 16 });
      if (reducir || ruta.length < 3) {
        pintar(ruta.length);
        return;
      }
      const control = animate(0, ruta.length, {
        duration: Math.min(1.6, 0.4 + ruta.length / 300),
        ease: [0.22, 1, 0.36, 1],
        onUpdate: (v) => pintar(Math.round(v)),
      });
      detener = () => control.stop();
    };
    cuandoEsteListo(dibujar);
    return () => detener?.();
  }, [ruta, seguir, reducir, cuandoEsteListo]);

  // Mapa de calor.
  useEffect(() => {
    const instancia = mapa.current;
    if (!instancia || !calor) return;
    const pintar = () => {
      const fuente = instancia.getSource('calor') as GeoJSONSource | undefined;
      fuente?.setData({
        type: 'FeatureCollection',
        features: calor.map((c) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: c } })),
      });
      if (calor.length > 0) {
        const limites = calor.reduce(
          (b, c) => b.extend(c),
          new LngLatBounds(calor[0] as [number, number], calor[0] as [number, number]),
        );
        instancia.fitBounds(limites, { padding: 40, duration: 0, maxZoom: 14 });
      }
    };
    cuandoEsteListo(pintar);
  }, [calor, cuandoEsteListo]);

  // Marcador en vivo con interpolación.
  useEffect(() => {
    const instancia = mapa.current;
    if (!instancia || !posicion) return;
    if (!marcador.current) {
      marcador.current = new Marker({ element: crearMarcador(), rotationAlignment: 'map' })
        .setLngLat([posicion.lng, posicion.lat])
        .addTo(instancia);
      instancia.jumpTo({ center: [posicion.lng, posicion.lat], zoom: Math.max(instancia.getZoom(), 15) });
    }
    const actual = marcador.current as Marker;
    if (posicion.rumbo !== null && posicion.rumbo !== undefined) actual.setRotation(posicion.rumbo);
    const desde = ultimaPosicion.current ?? posicion;
    ultimaPosicion.current = { lng: posicion.lng, lat: posicion.lat };
    if (reducir) {
      actual.setLngLat([posicion.lng, posicion.lat]);
      if (seguir) instancia.setCenter([posicion.lng, posicion.lat]);
      return;
    }
    const control = animate(0, 1, {
      duration: 1.2,
      ease: 'linear',
      onUpdate: (t) => {
        const punto: [number, number] = [
          desde.lng + (posicion.lng - desde.lng) * t,
          desde.lat + (posicion.lat - desde.lat) * t,
        ];
        actual.setLngLat(punto);
        if (seguir) instancia.setCenter(punto);
      },
    });
    return () => control.stop();
  }, [posicion, seguir, reducir]);

  return (
    <div ref={contenedor} role="img" aria-label={etiqueta} className={cn('size-full overflow-hidden', className)} />
  );
}
