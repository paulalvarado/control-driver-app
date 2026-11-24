/**
 * Pruebas de las utilidades geográficas de la app.
 */
import { describe, expect, it } from 'vitest';
import { cronometro, decodificarPolyline, distanciaM, formatearDistancia, formatearDuracion } from './geo';

describe('geo', () => {
  it('mide distancias', () => {
    expect(distanciaM({ lat: 13.6929, lng: -89.2182 }, { lat: 13.6929 + 1000 / 111_195, lng: -89.2182 })).toBeCloseTo(
      1000,
      -1,
    );
  });

  it('decodifica polylines de Google como [lng, lat]', () => {
    // Ejemplo de la documentación: (38.5, -120.2), (40.7, -120.95), (43.252, -126.453)
    expect(decodificarPolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([
      [-120.2, 38.5],
      [-120.95, 40.7],
      [-126.453, 43.252],
    ]);
    expect(decodificarPolyline(null)).toEqual([]);
  });

  it('formatea distancias, duraciones y cronómetros', () => {
    expect(formatearDistancia(850)).toBe('850 m');
    expect(formatearDistancia(12_400)).toBe('12.4 km');
    expect(formatearDuracion(45)).toBe('45 min');
    expect(formatearDuracion(185)).toBe('3 h 05 min');
    const inicio = new Date(Date.UTC(2026, 10, 23, 10, 0, 0)).toISOString();
    expect(cronometro(inicio, Date.UTC(2026, 10, 23, 11, 5, 9))).toBe('1:05:09');
    expect(cronometro(inicio, Date.UTC(2026, 10, 23, 10, 3, 4))).toBe('3:04');
  });
});
