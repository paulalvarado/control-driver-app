/// <reference types="node" />
/**
 * Pruebas de los tutoriales guiados: que cada paso apunte a un elemento marcado en alguna
 * pantalla (si alguien cambia la interfaz y borra una marca, falla aquí), que los ids sean
 * válidos para la API y que todas las imágenes existan.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TOURS } from './tours';

const SRC = join(__dirname, '..', '..');

/** Todo el código de las pantallas (sin el propio tutorial). */
function codigoFuente(dir: string): string {
  return readdirSync(dir)
    .map((nombre) => {
      const ruta = join(dir, nombre);
      if (statSync(ruta).isDirectory()) return codigoFuente(ruta);
      return /\.tsx$/.test(nombre) ? readFileSync(ruta, 'utf8') : '';
    })
    .join('\n');
}

describe('tutoriales guiados', () => {
  const fuenteTours = readFileSync(join(__dirname, 'tours.ts'), 'utf8');
  const codigo = codigoFuente(SRC);

  it('cada paso resalta un elemento que existe en alguna pantalla', () => {
    const marcas = [...fuenteTours.matchAll(/\ben\(\s*'([a-z0-9-]+)'/g)].map((m) => m[1] as string);
    expect(marcas.length).toBeGreaterThan(40);
    // Marcas dinámicas: barra inferior (nav-*) y acciones rápidas (accion-*).
    const dinamicas = (marca: string) =>
      (marca.startsWith('nav-') && codigo.includes('data-tour={`nav-')) ||
      (marca.startsWith('accion-') && codigo.includes(`id: '${marca.replace('accion-', '')}'`));
    const faltan = marcas.filter((m) => !codigo.includes(`data-tour="${m}"`) && !dinamicas(m));
    expect(faltan).toEqual([]);
  });

  it('tiene ids únicos, válidos para la API, y pasos en todos los tutoriales', () => {
    const ids = TOURS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of TOURS) {
      expect(`${t.id}@${t.version}`).toMatch(/^[a-z0-9-]{1,40}@\d{1,3}$/);
      expect(t.pasos().length).toBeGreaterThan(0);
    }
  });

  it('todas las capturas existen en public/guia', () => {
    for (const nombre of [
      'jornada-activa',
      'viaje-en-curso',
      'terminar-viaje',
      'resumen-jornada',
      'mapa-en-vivo',
      'repostar',
    ]) {
      expect(existsSync(join(SRC, '..', 'public', 'guia', `${nombre}.webp`))).toBe(true);
    }
  });
});
