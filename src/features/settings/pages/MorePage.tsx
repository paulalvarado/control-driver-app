/**
 * Menú "Más": instalación de la app (si corresponde), accesos a las secciones secundarias y
 * cierre de sesión.
 */
import {
  ArrowUpDown,
  BarChart3,
  Bell,
  CarFront,
  ChevronRight,
  CreditCard,
  Fuel,
  GraduationCap,
  LogOut,
  type LucideIcon,
  Map as MapIcon,
  MonitorSmartphone,
  Settings,
  Tags,
  Wallet,
} from 'lucide-react';
import { m } from 'motion/react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { InstallCard } from '@/components/shared/InstallCard';
import { Button } from '@/components/ui/Button';
import { useCerrarSesion } from '@/features/auth/api';

interface OpcionMenu {
  etiqueta: string;
  descripcion: string;
  icono: LucideIcon;
  /** Ruta de la sección; sin ruta = aún no disponible. */
  ruta?: string;
  /** Fase del roadmap en la que se habilita (docs/10-roadmap.md). */
  fase: number;
}

/** Secciones secundarias. Se irán habilitando según el roadmap (docs/10-roadmap.md). */
const OPCIONES: OpcionMenu[] = [
  {
    etiqueta: 'Tutoriales',
    descripcion: 'Recorridos guiados de cada pantalla',
    icono: GraduationCap,
    ruta: '/tutoriales',
    fase: 1,
  },
  {
    etiqueta: 'Movimientos',
    descripcion: 'Ingresos, gastos y transferencias',
    icono: ArrowUpDown,
    ruta: '/movimientos',
    fase: 2,
  },
  {
    etiqueta: 'Gasolina',
    descripcion: 'Repostajes, rendimiento y costo por km',
    icono: Fuel,
    ruta: '/gasolina',
    fase: 3,
  },
  { etiqueta: 'Viajes', descripcion: 'Tarifas, comisiones y distancias', icono: CarFront, ruta: '/viajes', fase: 3 },
  { etiqueta: 'Mapa en vivo', descripcion: 'Tu posición durante la jornada', icono: MapIcon, ruta: '/mapa', fase: 3 },
  { etiqueta: 'Deudas', descripcion: 'Pagos recurrentes hasta saldarlas', icono: CreditCard, ruta: '/deudas', fase: 4 },
  { etiqueta: 'Reportes', descripcion: 'Ganancia por día, hora y km', icono: BarChart3, ruta: '/reportes', fase: 5 },
  { etiqueta: 'Notificaciones', descripcion: 'Historial de avisos', icono: Bell, ruta: '/notificaciones', fase: 4 },
  { etiqueta: 'Cuentas', descripcion: 'Efectivo, banco y saldo de inDriver', icono: Wallet, ruta: '/cuentas', fase: 2 },
  {
    etiqueta: 'Categorías',
    descripcion: 'Del trabajo y personales',
    icono: Tags,
    ruta: '/ajustes/categorias',
    fase: 2,
  },
  {
    etiqueta: 'Ajustes',
    descripcion: 'Comisión, avisos, notificaciones y respaldos',
    icono: Settings,
    ruta: '/ajustes',
    fase: 1,
  },
];

/**
 * Página "Más" con la lista de secciones y los botones de cierre de sesión.
 */
export function MorePage() {
  const cerrarSesion = useCerrarSesion();

  return (
    <>
      <PageHeader titulo="Más" />
      <div className="mb-4 empty:hidden">
        <InstallCard />
      </div>
      <m.ul
        variants={variantesEscalonadas}
        initial="inicial"
        animate="visible"
        className="flex flex-col overflow-hidden rounded-[20px] border border-borde bg-superficie"
      >
        {OPCIONES.map((opcion) => (
          <m.li key={opcion.etiqueta} variants={variantesElemento} className="border-borde not-last:border-b">
            <FilaMenu opcion={opcion} />
          </m.li>
        ))}
      </m.ul>

      <div className="mt-8 flex flex-col gap-3">
        <Button
          variante="secundario"
          tamano="lg"
          ancho
          icono={<LogOut className="size-5" aria-hidden="true" />}
          cargando={cerrarSesion.isPending && !cerrarSesion.variables?.todas}
          onClick={() => cerrarSesion.mutate({})}
        >
          Cerrar sesión
        </Button>
        <Button
          variante="peligro"
          tamano="lg"
          ancho
          icono={<MonitorSmartphone className="size-5" aria-hidden="true" />}
          cargando={cerrarSesion.isPending && cerrarSesion.variables?.todas}
          onClick={() => cerrarSesion.mutate({ todas: true })}
        >
          Cerrar sesión en todos los dispositivos
        </Button>
      </div>
    </>
  );
}

/**
 * Fila del menú: enlace si la sección ya existe; si no, informativa con la fase en que llega.
 */
function FilaMenu({ opcion }: { opcion: OpcionMenu }) {
  const contenido = (
    <>
      <span className="flex size-10 items-center justify-center rounded-xl bg-superficie-2 text-apagado">
        <opcion.icono className="size-5" aria-hidden="true" />
      </span>
      <span className="flex-1">
        <span className="block font-medium text-[15px]">{opcion.etiqueta}</span>
        <span className="block text-apagado text-xs">{opcion.descripcion}</span>
      </span>
      {!opcion.ruta && (
        <span className="rounded-full bg-superficie-2 px-2 py-0.5 font-medium text-[11px] text-texto-suave">
          Fase {opcion.fase}
        </span>
      )}
      <ChevronRight className="size-4 text-apagado/60" aria-hidden="true" />
    </>
  );

  if (!opcion.ruta) {
    return (
      <div className="flex items-center gap-3 px-4 py-3.5 opacity-60" aria-disabled="true">
        {contenido}
      </div>
    );
  }
  return (
    <Link to={opcion.ruta} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-superficie-2">
      {contenido}
    </Link>
  );
}
