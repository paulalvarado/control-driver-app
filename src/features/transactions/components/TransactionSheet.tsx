/**
 * Hoja de alta y edición de movimientos (botón "+" o tocar un movimiento).
 *
 * Paso 1 · Monto: tipo (gasto / ingreso / transferencia) y monto con teclado numérico propio.
 * Paso 2 · Detalles: categoría (cuadrícula de íconos), cuenta, destino, fecha y descripción.
 *
 * Registrar un gasto común toma 3 toques: monto → Continuar → categoría → Guardar.
 */

import { ChevronLeft, Delete, Trash2 } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { resorte } from '@/components/motion/variants';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { avisar } from '@/components/ui/Toaster';
import { useCuentas } from '@/features/accounts/api';
import { useCategorias } from '@/features/categories/api';
import { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { hoyIso } from '@/lib/dates';
import { formatearDinero, textoACentavos } from '@/lib/money';
import { useUiStore } from '@/stores/ui.store';
import {
  sugerirCategoria,
  type TipoMovimiento,
  useEliminarMovimiento,
  useGuardarMovimiento,
  useRestaurarMovimiento,
} from '../api';
import { aplicarTecla, centavosATexto, formatearMontoEnEdicion, TECLAS, type Tecla } from '../lib/amount-input';

const TIPOS = [
  { valor: 'expense', etiqueta: 'Gasto' },
  { valor: 'income', etiqueta: 'Ingreso' },
  { valor: 'transfer', etiqueta: 'Transferencia' },
] as const;

/** Mensaje del aviso al guardar, según el tipo. */
const MENSAJE_GUARDADO: Record<TipoMovimiento, string> = {
  expense: 'Gasto registrado',
  income: 'Ingreso registrado',
  transfer: 'Transferencia registrada',
};

/** Cantidad de categorías visibles antes de "Ver todas". */
const CATEGORIAS_VISIBLES = 11;

/** Nombre accesible de cada tecla. */
function etiquetaTecla(tecla: Tecla) {
  if (tecla === 'borrar') return 'Borrar';
  if (tecla === '.') return 'Punto decimal';
  return tecla;
}

/**
 * Hoja controlada por el store de UI (`altaRapidaAbierta`, `movimientoEnEdicion`).
 */
export function TransactionSheet() {
  const navigate = useNavigate();
  const {
    altaRapidaAbierta,
    tipoAltaRapida,
    precargaAltaRapida: precarga,
    movimientoEnEdicion,
    ultimaCuentaId,
    cerrarAltaRapida,
    recordarCuenta,
  } = useUiStore();
  const cuentas = useCuentas();
  const categorias = useCategorias();
  const guardar = useGuardarMovimiento();
  const eliminar = useEliminarMovimiento();
  const restaurar = useRestaurarMovimiento();

  const [paso, setPaso] = useState<'monto' | 'detalles'>('monto');
  const [tipo, setTipo] = useState<TipoMovimiento>('expense');
  const [monto, setMonto] = useState('');
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [cuentaId, setCuentaId] = useState<number | null>(null);
  const [destinoId, setDestinoId] = useState<number | null>(null);
  const [fecha, setFecha] = useState(hoyIso());
  const [descripcion, setDescripcion] = useState('');
  const [verTodas, setVerTodas] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editando = movimientoEnEdicion;
  const esPagoDeDeuda = editando?.source === 'debt_payment';

  // Al abrir: carga el movimiento a editar o deja el formulario en blanco.
  useEffect(() => {
    if (!altaRapidaAbierta) return;
    setError(null);
    setVerTodas(false);
    if (editando) {
      setPaso('detalles');
      setTipo(editando.type);
      setMonto(centavosATexto(editando.amountCents));
      setCategoriaId(editando.categoryId);
      setCuentaId(editando.accountId);
      setDestinoId(editando.toAccountId);
      setFecha(editando.date);
      setDescripcion(editando.description ?? '');
    } else {
      setPaso('monto');
      setTipo(tipoAltaRapida);
      setMonto('');
      setCategoriaId(null);
      setCuentaId(null);
      setDestinoId(precarga?.toAccountId ?? null);
      setFecha(hoyIso());
      setDescripcion(precarga?.description ?? '');
    }
  }, [altaRapidaAbierta, editando, tipoAltaRapida, precarga]);

  const listaCuentas = cuentas.data ?? [];
  // Cuenta por defecto: la última usada en este dispositivo, o la primera.
  const cuentaElegida =
    cuentaId ?? (listaCuentas.some((c) => c.id === ultimaCuentaId) ? ultimaCuentaId : (listaCuentas[0]?.id ?? null));

  const categoriasDelTipo = useMemo(
    // Primero las del trabajo (las que cuentan para la ganancia), luego las personales.
    () =>
      (categorias.data ?? [])
        .filter((c) => c.kind === tipo && !c.isSystem && !c.archived)
        .sort((a, b) => Number(b.scope === 'work') - Number(a.scope === 'work')),
    [categorias.data, tipo],
  );
  const categoriasVisibles = verTodas ? categoriasDelTipo : categoriasDelTipo.slice(0, CATEGORIAS_VISIBLES);
  const centavos = textoACentavos(monto) ?? 0;

  /** Cambia el tipo y limpia la categoría si ya no corresponde. */
  const cambiarTipo = (nuevo: TipoMovimiento) => {
    setTipo(nuevo);
    setCategoriaId(null);
  };

  /** Si no hay categoría elegida, sugiere una según la descripción. */
  const alSalirDeDescripcion = async () => {
    if (categoriaId || tipo === 'transfer' || descripcion.trim().length < 2) return;
    try {
      const sugerida = await sugerirCategoria(descripcion.trim(), tipo);
      if (sugerida) setCategoriaId(sugerida);
    } catch {
      // La sugerencia es opcional: si falla, no se interrumpe el registro.
    }
  };

  /** Valida y guarda; al terminar cierra la hoja y muestra un aviso. */
  const alGuardar = () => {
    setError(null);
    if (centavos <= 0) return setError('Escribe un monto mayor a 0');
    if (!cuentaElegida) return setError('Primero crea una cuenta');
    if (tipo !== 'transfer' && !categoriaId) return setError('Elige una categoría');
    if (tipo === 'transfer' && (!destinoId || destinoId === cuentaElegida)) {
      return setError('Elige una cuenta destino distinta');
    }

    guardar.mutate(
      {
        id: editando?.id,
        type: tipo,
        amountCents: centavos,
        accountId: cuentaElegida,
        toAccountId: tipo === 'transfer' ? destinoId : null,
        categoryId: tipo === 'transfer' ? null : categoriaId,
        date: fecha,
        description: descripcion.trim() || null,
      },
      {
        onSuccess: () => {
          recordarCuenta(cuentaElegida);
          cerrarAltaRapida();
          avisar({ mensaje: editando ? 'Movimiento actualizado' : MENSAJE_GUARDADO[tipo] });
          navigator.vibrate?.(10);
        },
        onError: (e) => setError(e instanceof ApiError ? e.message : 'No se pudo guardar'),
      },
    );
  };

  /** Elimina y ofrece deshacer desde el aviso. */
  const alEliminar = () => {
    if (!editando) return;
    const id = editando.id;
    eliminar.mutate(id, {
      onSuccess: () => {
        cerrarAltaRapida();
        avisar({
          mensaje: 'Movimiento eliminado',
          accion: { etiqueta: 'Deshacer', alPulsar: () => restaurar.mutate(id) },
        });
      },
      onError: (e) => setError(e instanceof ApiError ? e.message : 'No se pudo eliminar'),
    });
  };

  const titulo = editando ? 'Editar movimiento' : 'Nuevo movimiento';

  return (
    <Sheet
      abierto={altaRapidaAbierta}
      onCerrar={cerrarAltaRapida}
      titulo={titulo}
      accionTitulo={
        editando && !esPagoDeDeuda ? (
          <button
            type="button"
            aria-label="Eliminar movimiento"
            onClick={alEliminar}
            className="flex size-10 items-center justify-center rounded-xl text-peligro-suave hover:bg-peligro/10"
          >
            <Trash2 className="size-5" />
          </button>
        ) : null
      }
    >
      {esPagoDeDeuda ? (
        <div className="flex flex-col gap-4 pb-4">
          <p className="text-sm text-texto-suave">
            Este movimiento es el pago de una deuda. Para cambiarlo o anularlo hazlo desde la deuda, así su saldo queda
            correcto.
          </p>
          <Button
            tamano="lg"
            ancho
            onClick={() => {
              cerrarAltaRapida();
              navigate('/deudas');
            }}
          >
            Ir a deudas
          </Button>
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {paso === 'monto' ? (
            <m.div
              key="monto"
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-5 pb-2"
            >
              <SegmentedControl etiqueta="Tipo de movimiento" opciones={TIPOS} valor={tipo} onChange={cambiarTipo} />
              <output
                aria-live="polite"
                className={cn(
                  'cifras block text-center font-bold text-[48px] leading-none tracking-tight',
                  !monto && 'text-apagado',
                )}
              >
                {formatearMontoEnEdicion(monto)}
              </output>
              <div className="grid grid-cols-3 gap-2">
                {TECLAS.map((tecla) => (
                  <m.button
                    key={tecla}
                    type="button"
                    aria-label={etiquetaTecla(tecla)}
                    whileTap={{ scale: 0.9 }}
                    transition={resorte.presion}
                    onClick={() => setMonto((actual) => aplicarTecla(actual, tecla))}
                    className="cifras flex h-13 items-center justify-center rounded-full bg-superficie-2 font-semibold text-xl"
                  >
                    {tecla === 'borrar' ? <Delete className="size-5" aria-hidden="true" /> : tecla}
                  </m.button>
                ))}
              </div>
              <Button tamano="lg" ancho disabled={centavos <= 0} onClick={() => setPaso('detalles')}>
                Continuar
              </Button>
            </m.div>
          ) : (
            <m.div
              key="detalles"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-4 pb-2"
            >
              {/* Resumen del monto: tocar vuelve al paso 1 */}
              <button
                type="button"
                onClick={() => setPaso('monto')}
                className="flex items-center gap-2 self-start rounded-xl py-1 pr-3 text-left"
              >
                <ChevronLeft className="size-5 text-apagado" aria-hidden="true" />
                <span className="cifras font-bold text-2xl">{formatearDinero(centavos)}</span>
                <span className="text-apagado text-sm">· {TIPOS.find((t) => t.valor === tipo)?.etiqueta}</span>
              </button>

              {listaCuentas.length === 0 && !cuentas.isPending ? (
                <div className="flex flex-col gap-3 rounded-2xl bg-superficie-2 p-4">
                  <p className="text-sm text-texto-suave">Para registrar movimientos primero crea una cuenta.</p>
                  <Button
                    onClick={() => {
                      cerrarAltaRapida();
                      navigate('/cuentas');
                    }}
                  >
                    Crear cuenta
                  </Button>
                </div>
              ) : null}

              {tipo !== 'transfer' && (
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 font-medium text-sm text-texto-suave">Categoría</legend>
                  <div className="grid grid-cols-4 gap-2">
                    {categoriasVisibles.map((c) => {
                      const activa = c.id === categoriaId;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={activa}
                          onClick={() => setCategoriaId(c.id)}
                          className={cn(
                            'flex flex-col items-center gap-1.5 rounded-2xl border p-2 transition-colors',
                            activa ? 'border-acento bg-acento/10' : 'border-transparent hover:bg-superficie-2',
                          )}
                        >
                          <span className="relative">
                            <CategoryIcon icono={c.icon} color={c.color} tamano={38} />
                            {c.scope === 'work' && (
                              <span
                                className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-superficie bg-acento"
                                aria-hidden="true"
                              />
                            )}
                          </span>
                          <span className="line-clamp-1 text-[11px] text-texto-suave">
                            {c.name}
                            {c.scope === 'work' && <span className="sr-only"> (trabajo)</span>}
                          </span>
                        </button>
                      );
                    })}
                    {!verTodas && categoriasDelTipo.length > CATEGORIAS_VISIBLES && (
                      <button
                        type="button"
                        onClick={() => setVerTodas(true)}
                        className="flex flex-col items-center justify-center gap-1.5 rounded-2xl p-2 text-[11px] text-acento"
                      >
                        Ver todas
                      </button>
                    )}
                  </div>
                  <p className="flex items-center gap-1.5 text-apagado text-xs">
                    <span className="size-2 rounded-full bg-acento" aria-hidden="true" /> Del trabajo: cuenta para tu
                    ganancia neta
                  </p>
                </fieldset>
              )}

              <div className={cn('grid gap-3', tipo === 'transfer' && 'grid-cols-2')}>
                <Select
                  etiqueta={tipo === 'transfer' ? 'Desde' : 'Cuenta'}
                  value={cuentaElegida ?? ''}
                  onChange={(e) => setCuentaId(Number(e.target.value))}
                  opciones={listaCuentas.map((c) => ({ valor: c.id, etiqueta: c.name }))}
                />
                {tipo === 'transfer' && (
                  <Select
                    etiqueta="Hacia"
                    value={destinoId ?? ''}
                    vacio="Elegir…"
                    onChange={(e) => setDestinoId(Number(e.target.value) || null)}
                    opciones={listaCuentas
                      .filter((c) => c.id !== cuentaElegida)
                      .map((c) => ({ valor: c.id, etiqueta: c.name }))}
                  />
                )}
              </div>

              <div className="grid grid-cols-[1fr_1.4fr] gap-3">
                <Input
                  etiqueta="Fecha"
                  type="date"
                  value={fecha}
                  max="2100-12-31"
                  onChange={(e) => setFecha(e.target.value)}
                />
                <Input
                  etiqueta="Descripción"
                  placeholder={tipo === 'expense' ? 'Ej. Supermercado' : 'Opcional'}
                  maxLength={120}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  onBlur={alSalirDeDescripcion}
                />
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-peligro/10 px-3 py-2 text-peligro-suave text-sm">
                  {error}
                </p>
              )}

              <Button tamano="lg" ancho cargando={guardar.isPending} onClick={alGuardar}>
                {editando ? 'Guardar cambios' : 'Guardar'}
              </Button>
            </m.div>
          )}
        </AnimatePresence>
      )}
    </Sheet>
  );
}
