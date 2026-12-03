/**
 * Conductores (`/conductores`, solo administrador): invitar con un código de un solo uso,
 * activar o desactivar cuentas y restablecer contraseñas.
 *
 * El administrador gestiona las cuentas, pero no ve los movimientos, viajes ni la ubicación de
 * los conductores (D-034): aquí solo aparecen datos de la cuenta.
 */
import { Check, ChevronLeft, Copy, KeyRound, Send, Share2, ShieldCheck, UserPlus, Users, X } from 'lucide-react';
import { m } from 'motion/react';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { Switch } from '@/components/ui/Switch';
import { avisar } from '@/components/ui/Toaster';
import { useSesion } from '@/features/auth/api';
import { nombreDe } from '@/features/auth/schemas';
import { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { haceCuanto } from '@/lib/dates';
import {
  type EstadoInvitacion,
  type InvitacionCreada,
  type UsuarioAdmin,
  useCambiarEstadoUsuario,
  useCrearInvitacion,
  useInvitaciones,
  useRestablecerContrasena,
  useRevocarInvitacion,
  useUsuarios,
} from '../api';

/** Vigencia de una invitación nueva. */
const VIGENCIAS = [
  { valor: '1', etiqueta: '1 día' },
  { valor: '7', etiqueta: '7 días' },
  { valor: '30', etiqueta: '30 días' },
] as const;

/** Texto y color de cada estado de invitación. */
const ESTADOS: Record<EstadoInvitacion, { texto: string; clase: string }> = {
  pending: { texto: 'Pendiente', clase: 'bg-acento/15 text-acento' },
  used: { texto: 'Usada', clase: 'bg-superficie-2 text-texto-suave' },
  revoked: { texto: 'Revocada', clase: 'bg-superficie-2 text-apagado' },
  expired: { texto: 'Vencida', clase: 'bg-superficie-2 text-apagado' },
};

/** Mensaje de error de una mutación para el aviso. */
const mensajeDe = (e: unknown) => (e instanceof ApiError ? e.message : 'Algo salió mal');

/** Enlace de registro con el código ya escrito. */
const enlaceRegistro = (codigo: string) => `${window.location.origin}/registro?codigo=${codigo}`;

/** Copia texto al portapapeles; devuelve false si el navegador no lo permite. */
async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

/**
 * Página de conductores. Si quien entra no es administrador, vuelve a "Más".
 */
export function DriversPage() {
  const { data: sesion } = useSesion();
  const [invitando, setInvitando] = useState(false);

  if (sesion && sesion.role !== 'admin') return <Navigate to="/mas" replace />;

  return (
    <>
      <Link to="/mas" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
        <ChevronLeft className="size-4" aria-hidden="true" /> Más
      </Link>
      <PageHeader
        titulo="Conductores"
        acciones={
          <Button icono={<UserPlus className="size-4" />} onClick={() => setInvitando(true)}>
            Invitar
          </Button>
        }
      />
      <div className="flex flex-col gap-8">
        <SeccionUsuarios idPropio={sesion?.id} />
        <SeccionInvitaciones />
      </div>
      <HojaInvitar abierto={invitando} onCerrar={() => setInvitando(false)} />
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Usuarios
// ---------------------------------------------------------------------------------------------

/** Lista de cuentas con su estado y acciones. */
function SeccionUsuarios({ idPropio }: { idPropio?: number }) {
  const usuarios = useUsuarios();
  const cambiarEstado = useCambiarEstadoUsuario();
  const restablecer = useRestablecerContrasena();
  const [porRestablecer, setPorRestablecer] = useState<UsuarioAdmin | null>(null);
  const [temporal, setTemporal] = useState<{ usuario: UsuarioAdmin; contrasena: string } | null>(null);

  const alCambiarEstado = (u: UsuarioAdmin, active: boolean) =>
    cambiarEstado.mutate(
      { id: u.id, active },
      {
        onSuccess: () =>
          avisar({ mensaje: active ? `${nombreDe(u)} puede entrar de nuevo` : `${nombreDe(u)} desactivado` }),
        onError: (e) => avisar({ tipo: 'error', mensaje: mensajeDe(e) }),
      },
    );

  const confirmarRestablecer = () => {
    if (!porRestablecer) return;
    const usuario = porRestablecer;
    restablecer.mutate(usuario.id, {
      onSuccess: ({ temporaryPassword }) => {
        setPorRestablecer(null);
        setTemporal({ usuario, contrasena: temporaryPassword });
      },
      onError: (e) => avisar({ tipo: 'error', mensaje: mensajeDe(e) }),
    });
  };

  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>Cuentas</SectionTitle>
      {usuarios.isPending ? (
        <ListSkeleton filas={3} />
      ) : usuarios.isError ? (
        <ErrorState mensaje="No se pudieron cargar las cuentas" onReintentar={() => usuarios.refetch()} />
      ) : (
        <m.ul
          variants={variantesEscalonadas}
          initial="inicial"
          animate="visible"
          className="flex flex-col overflow-hidden rounded-[20px] border border-borde bg-superficie"
        >
          {usuarios.data.map((u) => {
            const propio = u.id === idPropio;
            return (
              <m.li
                key={u.id}
                variants={variantesElemento}
                className="flex flex-col gap-3 p-4 not-last:border-borde not-last:border-b"
              >
                <div className="flex items-center gap-3">
                  <div className={cn('min-w-0 flex-1', !u.active && 'opacity-50')}>
                    <p className="flex items-center gap-1.5 truncate font-semibold text-[15px]">
                      {nombreDe(u)}
                      {u.role === 'admin' && <ShieldCheck className="size-4 text-acento" aria-label="Administrador" />}
                    </p>
                    <p className="truncate text-apagado text-xs">
                      @{u.username} · {u.lastLoginAt ? `entró ${haceCuanto(u.lastLoginAt)}` : 'nunca ha entrado'}
                      {u.mustChangePassword && ' · contraseña temporal'}
                    </p>
                  </div>
                  {!propio && (
                    <Switch
                      activo={u.active}
                      etiqueta={u.active ? `Desactivar a ${nombreDe(u)}` : `Activar a ${nombreDe(u)}`}
                      deshabilitado={cambiarEstado.isPending}
                      onCambiar={(activo) => alCambiarEstado(u, activo)}
                    />
                  )}
                </div>
                {!propio && u.active && (
                  <Button
                    variante="secundario"
                    icono={<KeyRound className="size-4" aria-hidden="true" />}
                    onClick={() => setPorRestablecer(u)}
                  >
                    Restablecer contraseña
                  </Button>
                )}
              </m.li>
            );
          })}
        </m.ul>
      )}
      <p className="text-apagado text-xs">
        Desactivar una cuenta cierra sus sesiones al instante y le impide entrar; sus datos se conservan.
      </p>

      <ConfirmSheet
        abierto={Boolean(porRestablecer)}
        onCerrar={() => setPorRestablecer(null)}
        onConfirmar={confirmarRestablecer}
        cargando={restablecer.isPending}
        titulo="Restablecer contraseña"
        etiquetaConfirmar="Restablecer"
        descripcion={
          porRestablecer && (
            <>
              Se creará una contraseña temporal para <strong>{nombreDe(porRestablecer)}</strong> y se cerrarán sus
              sesiones. Al entrar con ella tendrá que crear una nueva.
            </>
          )
        }
      />

      <Sheet abierto={Boolean(temporal)} onCerrar={() => setTemporal(null)} titulo="Contraseña temporal">
        {temporal && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-texto-suave">
              Compártela con <strong>{nombreDe(temporal.usuario)}</strong> (usuario{' '}
              <strong>{temporal.usuario.username}</strong>). Solo se muestra esta vez.
            </p>
            <BloqueCopiable texto={temporal.contrasena} />
            <Button tamano="lg" ancho onClick={() => setTemporal(null)}>
              Listo
            </Button>
          </div>
        )}
      </Sheet>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------
// Invitaciones
// ---------------------------------------------------------------------------------------------

/** Historial de invitaciones con la opción de revocar las pendientes. */
function SeccionInvitaciones() {
  const invitaciones = useInvitaciones();
  const revocar = useRevocarInvitacion();

  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>Invitaciones</SectionTitle>
      {invitaciones.isPending ? (
        <ListSkeleton filas={2} />
      ) : invitaciones.isError ? (
        <ErrorState mensaje="No se pudieron cargar las invitaciones" onReintentar={() => invitaciones.refetch()} />
      ) : invitaciones.data.length === 0 ? (
        <EmptyState
          icono={Users}
          titulo="Aún no has invitado a nadie"
          descripcion="Cada invitación es un código de un solo uso para que un conductor cree su cuenta."
        />
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-[20px] border border-borde bg-superficie">
          {invitaciones.data.map((i) => (
            <li key={i.id} className="flex items-center gap-3 p-4 not-last:border-borde not-last:border-b">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-[15px]">{i.note || 'Sin nota'}</p>
                <p className="truncate text-apagado text-xs">
                  {i.status === 'used' && i.usedByUsername
                    ? `Usada por @${i.usedByUsername}`
                    : i.status === 'pending'
                      ? `Vence ${new Date(i.expiresAt).toLocaleDateString('es-SV', { day: 'numeric', month: 'short' })}`
                      : `Creada ${haceCuanto(i.createdAt)}`}
                </p>
              </div>
              <span className={cn('rounded-full px-2.5 py-1 font-medium text-xs', ESTADOS[i.status].clase)}>
                {ESTADOS[i.status].texto}
              </span>
              {i.status === 'pending' && (
                <button
                  type="button"
                  aria-label="Revocar invitación"
                  disabled={revocar.isPending}
                  onClick={() =>
                    revocar.mutate(i.id, {
                      onSuccess: () => avisar({ mensaje: 'Invitación revocada' }),
                      onError: (e) => avisar({ tipo: 'error', mensaje: mensajeDe(e) }),
                    })
                  }
                  className="flex size-9 items-center justify-center rounded-lg text-apagado hover:text-peligro-suave"
                >
                  <X className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Hoja para crear una invitación y compartir su código. */
function HojaInvitar({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const crear = useCrearInvitacion();
  const [nota, setNota] = useState('');
  const [vigencia, setVigencia] = useState<(typeof VIGENCIAS)[number]['valor']>('7');
  const [creada, setCreada] = useState<InvitacionCreada | null>(null);

  const cerrar = () => {
    onCerrar();
    // Se limpia al terminar de cerrar, para que no parpadee el formulario.
    setTimeout(() => {
      setCreada(null);
      setNota('');
      crear.reset();
    }, 300);
  };

  const alCrear = () =>
    crear.mutate(
      { note: nota.trim() || null, expiresInDays: Number(vigencia) },
      { onSuccess: setCreada, onError: (e) => avisar({ tipo: 'error', mensaje: mensajeDe(e) }) },
    );

  const mensaje = creada
    ? `Te invito a Control Driver. Crea tu cuenta aquí: ${enlaceRegistro(creada.code)} (código ${creada.code})`
    : '';

  const compartir = async () => {
    if (!creada) return;
    if (navigator.share) {
      await navigator.share({ title: 'Control Driver', text: mensaje }).catch(() => undefined);
    } else if (await copiar(mensaje)) {
      avisar({ mensaje: 'Invitación copiada' });
    }
  };

  return (
    <Sheet abierto={abierto} onCerrar={cerrar} titulo={creada ? 'Invitación lista' : 'Invitar conductor'}>
      {creada ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-texto-suave">
            Comparte el código o el enlace. Sirve una sola vez
            {creada.note ? (
              <>
                {' '}
                y es para <strong>{creada.note}</strong>
              </>
            ) : null}
            ; vence el {new Date(creada.expiresAt).toLocaleDateString('es-SV', { day: 'numeric', month: 'long' })}.
          </p>
          <BloqueCopiable texto={creada.code} grande />
          <div className="grid grid-cols-2 gap-3">
            <Button variante="secundario" icono={<Share2 className="size-4" />} onClick={() => void compartir()}>
              Compartir
            </Button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-borde-fuerte bg-superficie-2 px-4 font-medium text-sm"
            >
              <Send className="size-4" aria-hidden="true" /> WhatsApp
            </a>
          </div>
          <p className="text-apagado text-xs">El código no se vuelve a mostrar. Si se pierde, crea otra invitación.</p>
          <Button tamano="lg" ancho onClick={cerrar}>
            Listo
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <Input
            etiqueta="¿Para quién es? (opcional)"
            placeholder="Ej.: Carlos"
            value={nota}
            maxLength={60}
            onChange={(e) => setNota(e.target.value)}
          />
          <div className="flex flex-col gap-1.5">
            <span className="font-medium text-sm text-texto-suave">Vence en</span>
            <SegmentedControl etiqueta="Vigencia" opciones={VIGENCIAS} valor={vigencia} onChange={setVigencia} />
          </div>
          <Button
            tamano="lg"
            ancho
            cargando={crear.isPending}
            icono={<UserPlus className="size-5" aria-hidden="true" />}
            onClick={alCrear}
          >
            Crear invitación
          </Button>
        </div>
      )}
    </Sheet>
  );
}

/** Texto en tipografía monoespaciada con botón de copiar. */
function BloqueCopiable({ texto, grande = false }: { texto: string; grande?: boolean }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <Card className="flex items-center justify-between gap-3 bg-fondo">
      <span
        className={cn(
          'select-all font-mono font-semibold tracking-widest',
          grande ? 'text-[26px] text-acento' : 'text-[17px]',
        )}
      >
        {texto}
      </span>
      <button
        type="button"
        aria-label="Copiar"
        onClick={async () => {
          if (await copiar(texto)) {
            setCopiado(true);
            setTimeout(() => setCopiado(false), 1500);
          } else {
            avisar({ tipo: 'error', mensaje: 'No se pudo copiar: selecciónalo y cópialo a mano' });
          }
        }}
        className="flex size-10 shrink-0 items-center justify-center rounded-lg text-apagado hover:text-texto"
      >
        {copiado ? <Check className="size-5 text-acento" /> : <Copy className="size-5" />}
      </button>
    </Card>
  );
}
