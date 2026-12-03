/**
 * Mi cuenta (`/cuenta`): nombre visible, usuario, rol y cambio de contraseña.
 */
import { ChevronLeft, KeyRound, ShieldCheck, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Sheet } from '@/components/ui/Sheet';
import { avisar } from '@/components/ui/Toaster';
import { useActualizarPerfil, useSesion } from '@/features/auth/api';
import { ChangePasswordForm } from '@/features/auth/components/ChangePasswordForm';
import { nombreDe } from '@/features/auth/schemas';
import { ApiError } from '@/lib/api-client';

/**
 * Página de la cuenta del usuario de la sesión.
 */
export function AccountPage() {
  const { data: sesion } = useSesion();
  const actualizar = useActualizarPerfil();
  const [nombre, setNombre] = useState('');
  const [cambiandoContrasena, setCambiandoContrasena] = useState(false);

  useEffect(() => setNombre(sesion?.displayName ?? ''), [sesion?.displayName]);

  if (!sesion) return null;
  const sinCambios = nombre.trim() === (sesion.displayName ?? '');

  const guardarNombre = () =>
    actualizar.mutate(nombre.trim() || null, {
      onSuccess: () => avisar({ mensaje: 'Nombre actualizado' }),
      onError: (e) => avisar({ tipo: 'error', mensaje: e instanceof ApiError ? e.message : 'No se pudo guardar' }),
    });

  return (
    <>
      <Link to="/mas" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
        <ChevronLeft className="size-4" aria-hidden="true" /> Más
      </Link>
      <PageHeader titulo="Mi cuenta" />

      <div className="flex flex-col gap-6">
        <Card className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-acento/15 text-acento">
            {sesion.role === 'admin' ? (
              <ShieldCheck className="size-6" aria-hidden="true" />
            ) : (
              <UserRound className="size-6" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-[17px]">{nombreDe(sesion)}</p>
            <p className="text-apagado text-sm">
              @{sesion.username} · {sesion.role === 'admin' ? 'Administrador' : 'Conductor'}
            </p>
          </div>
        </Card>

        <section className="flex flex-col gap-3">
          <SectionTitle>Nombre</SectionTitle>
          <Card className="flex flex-col gap-3">
            <Input
              etiqueta="Cómo quieres que te llamemos"
              value={nombre}
              maxLength={60}
              onChange={(e) => setNombre(e.target.value)}
            />
            <Button onClick={guardarNombre} disabled={sinCambios} cargando={actualizar.isPending}>
              Guardar nombre
            </Button>
          </Card>
        </section>

        <section className="flex flex-col gap-3">
          <SectionTitle>Seguridad</SectionTitle>
          <Card className="flex flex-col gap-3">
            <p className="text-sm text-texto-suave">
              Para entrar usas el usuario <strong className="text-texto">{sesion.username}</strong>. Si olvidas tu
              contraseña, pide al administrador que la restablezca.
            </p>
            <Button
              variante="secundario"
              icono={<KeyRound className="size-4" aria-hidden="true" />}
              onClick={() => setCambiandoContrasena(true)}
            >
              Cambiar contraseña
            </Button>
          </Card>
        </section>
      </div>

      <Sheet abierto={cambiandoContrasena} onCerrar={() => setCambiandoContrasena(false)} titulo="Cambiar contraseña">
        <ChangePasswordForm
          alTerminar={() => {
            setCambiandoContrasena(false);
            avisar({ mensaje: 'Contraseña cambiada' });
          }}
        />
      </Sheet>
    </>
  );
}
