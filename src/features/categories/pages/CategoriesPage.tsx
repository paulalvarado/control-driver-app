/**
 * Categorías (`/ajustes/categorias`): crear, editar (nombre, ícono, color), archivar y eliminar
 * reasignando sus movimientos. Las de sistema solo se muestran.
 */
import { ChevronLeft, Lock, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { avisar } from '@/components/ui/Toaster';
import { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { COLORES, ICONOS, ICONOS_SELECCIONABLES } from '@/lib/icons';
import {
  type AmbitoCategoria,
  type Categoria,
  type TipoCategoria,
  useCategorias,
  useEliminarCategoria,
  useGuardarCategoria,
} from '../api';

const TIPOS = [
  { valor: 'expense', etiqueta: 'Gastos' },
  { valor: 'income', etiqueta: 'Ingresos' },
] as const;

/** Opciones de ámbito: del trabajo (cuenta para la ganancia) o personal. */
const AMBITOS = [
  { valor: 'work', etiqueta: 'Del trabajo' },
  { valor: 'personal', etiqueta: 'Personal' },
] as const;

/**
 * Página de categorías.
 */
export function CategoriesPage() {
  const [tipo, setTipo] = useState<TipoCategoria>('expense');
  const [editando, setEditando] = useState<Categoria | 'nueva' | null>(null);
  const categorias = useCategorias();
  const lista = (categorias.data ?? []).filter((c) => c.kind === tipo);

  return (
    <>
      <Link to="/mas" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
        <ChevronLeft className="size-4" aria-hidden="true" /> Más
      </Link>
      <PageHeader
        titulo="Categorías"
        acciones={
          <Button data-tour="categorias-nueva" icono={<Plus className="size-4" />} onClick={() => setEditando('nueva')}>
            Nueva
          </Button>
        }
      />
      <div data-tour="categorias-tipo">
        <SegmentedControl etiqueta="Tipo" opciones={TIPOS} valor={tipo} onChange={setTipo} />
      </div>

      <div className="mt-5">
        {categorias.isPending ? (
          <ListSkeleton />
        ) : categorias.isError ? (
          <ErrorState mensaje={categorias.error.message} onReintentar={() => categorias.refetch()} />
        ) : (
          <ul className="flex flex-col" data-tour="categorias-lista">
            {lista.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={c.isSystem}
                  onClick={() => setEditando(c)}
                  className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors enabled:hover:bg-superficie"
                >
                  <CategoryIcon icono={c.icon} color={c.color} />
                  <span className="flex-1">
                    <span className="block font-medium">{c.name}</span>
                    <span className="block text-apagado text-xs">
                      {c.transactionCount} {c.transactionCount === 1 ? 'movimiento' : 'movimientos'}
                    </span>
                  </span>
                  {c.scope === 'work' && (
                    <span className="rounded-full bg-acento/15 px-2 py-0.5 font-semibold text-[11px] text-acento">
                      Trabajo
                    </span>
                  )}
                  {c.isSystem && <Lock className="size-4 text-apagado" aria-label="Categoría de sistema" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <CategoriaSheet
        abierta={editando !== null}
        onCerrar={() => setEditando(null)}
        categoria={editando === 'nueva' ? null : editando}
        tipo={tipo}
        categorias={categorias.data ?? []}
      />
    </>
  );
}

/**
 * Hoja de alta/edición con selector de ícono y color, y eliminación con reasignación.
 */
function CategoriaSheet({
  abierta,
  onCerrar,
  categoria,
  tipo,
  categorias,
}: {
  abierta: boolean;
  onCerrar: () => void;
  categoria: Categoria | null;
  tipo: TipoCategoria;
  categorias: Categoria[];
}) {
  const guardar = useGuardarCategoria();
  const eliminar = useEliminarCategoria();
  const [nombre, setNombre] = useState('');
  const [icono, setIcono] = useState('tag');
  const [color, setColor] = useState(COLORES[0] ?? '#A3E635');
  const [ambito, setAmbito] = useState<AmbitoCategoria>('personal');
  const [error, setError] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [reasignarA, setReasignarA] = useState('');

  useEffect(() => {
    if (!abierta) return;
    setNombre(categoria?.name ?? '');
    setIcono(categoria?.icon ?? 'tag');
    setColor(categoria?.color ?? COLORES[0] ?? '#A3E635');
    setAmbito(categoria?.scope ?? 'personal');
    setError(null);
    setReasignarA('');
  }, [abierta, categoria]);

  const alGuardar = () => {
    if (!nombre.trim()) return setError('Ponle un nombre');
    guardar.mutate(
      {
        id: categoria?.id,
        name: nombre.trim(),
        icon: icono,
        color,
        scope: ambito,
        ...(categoria ? {} : { kind: tipo }),
      },
      {
        onSuccess: () => {
          avisar({ mensaje: categoria ? 'Categoría actualizada' : 'Categoría creada' });
          onCerrar();
        },
        onError: (e) => setError(e instanceof ApiError ? e.message : 'No se pudo guardar'),
      },
    );
  };

  const alEliminar = () => {
    if (!categoria) return;
    eliminar.mutate(
      { id: categoria.id, reasignarA: reasignarA ? Number(reasignarA) : undefined },
      {
        onSuccess: () => {
          avisar({ mensaje: 'Categoría eliminada' });
          setConfirmar(false);
          onCerrar();
        },
        onError: (e) => {
          setConfirmar(false);
          setError(e instanceof ApiError ? e.message : 'No se pudo eliminar');
        },
      },
    );
  };

  const destinos = categorias.filter((c) => c.kind === categoria?.kind && c.id !== categoria?.id && !c.isSystem);

  return (
    <>
      <Sheet
        abierto={abierta && !confirmar}
        onCerrar={onCerrar}
        titulo={categoria ? 'Editar categoría' : 'Nueva categoría'}
      >
        <div className="flex flex-col gap-4 pb-2">
          <div className="flex items-end gap-3">
            <CategoryIcon icono={icono} color={color} tamano={48} />
            <div className="flex-1">
              <Input etiqueta="Nombre" value={nombre} maxLength={40} onChange={(e) => setNombre(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <SegmentedControl etiqueta="Ámbito" opciones={AMBITOS} valor={ambito} onChange={setAmbito} />
            <p className="text-apagado text-xs">
              {ambito === 'work'
                ? 'Cuenta para tu ganancia neta y tus metas.'
                : 'No cambia tu ganancia neta ni tus metas.'}
            </p>
          </div>

          <fieldset>
            <legend className="mb-2 font-medium text-sm text-texto-suave">Ícono</legend>
            <div className="grid grid-cols-8 gap-1.5">
              {ICONOS_SELECCIONABLES.map((nombreIcono) => {
                const Icono = ICONOS[nombreIcono];
                if (!Icono) return null;
                return (
                  <button
                    key={nombreIcono}
                    type="button"
                    aria-label={nombreIcono}
                    aria-pressed={icono === nombreIcono}
                    onClick={() => setIcono(nombreIcono)}
                    className={cn(
                      'flex aspect-square items-center justify-center rounded-xl transition-colors',
                      icono === nombreIcono ? 'bg-acento text-acento-tinta' : 'bg-superficie-2 text-texto-suave',
                    )}
                  >
                    <Icono className="size-[18px]" />
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 font-medium text-sm text-texto-suave">Color</legend>
            <div className="flex flex-wrap gap-2">
              {COLORES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  aria-pressed={color === c}
                  onClick={() => setColor(c)}
                  className={cn('size-8 rounded-full border-2', color === c ? 'border-texto' : 'border-transparent')}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="rounded-xl bg-peligro/10 px-3 py-2 text-peligro-suave text-sm">
              {error}
            </p>
          )}
          <Button tamano="lg" ancho cargando={guardar.isPending} onClick={alGuardar}>
            {categoria ? 'Guardar cambios' : 'Crear categoría'}
          </Button>
          {categoria && (
            <Button variante="peligro" ancho onClick={() => setConfirmar(true)}>
              Eliminar categoría
            </Button>
          )}
        </div>
      </Sheet>

      <ConfirmSheet
        abierto={confirmar}
        onCerrar={() => setConfirmar(false)}
        onConfirmar={alEliminar}
        titulo={`¿Eliminar "${categoria?.name}"?`}
        descripcion={
          categoria?.transactionCount
            ? `Tiene ${categoria.transactionCount} movimientos. Elige a qué categoría moverlos.`
            : 'No tiene movimientos.'
        }
        etiquetaConfirmar="Eliminar"
        peligro
        cargando={eliminar.isPending}
      >
        {!!categoria?.transactionCount && (
          <Select
            etiqueta="Mover movimientos a"
            vacio="Elegir…"
            value={reasignarA}
            onChange={(e) => setReasignarA(e.target.value)}
            opciones={destinos.map((c) => ({ valor: c.id, etiqueta: c.name }))}
          />
        )}
      </ConfirmSheet>
    </>
  );
}
