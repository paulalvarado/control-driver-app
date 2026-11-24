/**
 * Movimientos: historial agrupado por día, con búsqueda por texto y filtro por tipo.
 */
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { TipoMovimiento } from '../api';
import { TransactionList } from '../components/TransactionList';

const FILTROS_TIPO = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'expense', etiqueta: 'Gastos' },
  { valor: 'income', etiqueta: 'Ingresos' },
  { valor: 'transfer', etiqueta: 'Transf.' },
] as const;

/** Espera tras la última tecla antes de buscar (evita una petición por letra). */
const ESPERA_BUSQUEDA_MS = 300;

/**
 * Página de movimientos.
 */
export function TransactionsPage() {
  const [tipo, setTipo] = useState<'todos' | TipoMovimiento>('todos');
  const [texto, setTexto] = useState('');
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setBusqueda(texto.trim()), ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(t);
  }, [texto]);

  const hayFiltros = tipo !== 'todos' || busqueda !== '';

  return (
    <>
      <PageHeader titulo="Movimientos" subtitulo="Ingresos, gastos y transferencias" />
      <div className="mb-5 flex flex-col gap-3">
        <label className="relative block" data-tour="movimientos-buscar">
          <span className="sr-only">Buscar movimientos</span>
          <Search className="-translate-y-1/2 absolute top-1/2 left-4 size-4 text-apagado" aria-hidden="true" />
          <input
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscar por descripción o nota"
            className="h-12 w-full rounded-xl border border-borde-fuerte bg-superficie pr-4 pl-11 text-[15px] outline-none placeholder:text-apagado/70 focus:border-acento/70"
          />
        </label>
        <div data-tour="movimientos-filtro">
          <SegmentedControl etiqueta="Filtrar por tipo" opciones={FILTROS_TIPO} valor={tipo} onChange={setTipo} />
        </div>
      </div>
      <div data-tour="movimientos-lista">
        <TransactionList
          filtros={{ type: tipo === 'todos' ? undefined : tipo, q: busqueda || undefined }}
          textoVacio={hayFiltros ? 'No hay movimientos con esos filtros' : 'Aún no hay movimientos'}
        />
      </div>
    </>
  );
}
