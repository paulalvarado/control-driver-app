/**
 * Pruebas de la decisión de cómo ofrecer la instalación de la PWA.
 */
import { describe, expect, it } from 'vitest';
import { modoInstalacion } from './pwa-install';

describe('modoInstalacion', () => {
  it('no ofrece nada si ya se abrió como app instalada', () => {
    expect(modoInstalacion({ instalada: true, ios: false, hayOferta: true })).toBe('instalada');
    expect(modoInstalacion({ instalada: true, ios: true, hayOferta: false })).toBe('instalada');
  });

  it('usa el diálogo del navegador cuando hay oferta', () => {
    expect(modoInstalacion({ instalada: false, ios: false, hayOferta: true })).toBe('disponible');
  });

  it('muestra los pasos de Safari en iPhone', () => {
    expect(modoInstalacion({ instalada: false, ios: true, hayOferta: false })).toBe('ios');
  });

  it('indica el menú del navegador si no hubo oferta', () => {
    expect(modoInstalacion({ instalada: false, ios: false, hayOferta: false })).toBe('manual');
  });
});
