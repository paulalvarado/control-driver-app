/**
 * Contenido de los tutoriales guiados: un tutorial por pantalla, paso a paso, explicando para
 * qué sirve cada elemento y cómo se calculan las cifras.
 *
 * Cada paso resalta un elemento marcado con `data-tour="…"`. Lo que no se puede resaltar (por
 * ejemplo, un viaje en curso cuando el modo trabajo está apagado) se explica con una captura de
 * la app (`public/guia/*.webp`, se descargan solo al abrir el tutorial).
 *
 * Para que un tutorial vuelva a abrirse solo a todos (porque cambió la pantalla), se sube su
 * `version`.
 */
import type { DriveStep } from 'driver.js';
import {
  BarChart3,
  Bell,
  CalendarClock,
  CarTaxiFront,
  Fuel,
  House,
  type LucideIcon,
  Plus,
  ReceiptText,
  Settings,
  Tags,
  Target,
  Wallet,
} from 'lucide-react';
import { useUiStore } from '@/stores/ui.store';

/** Definición de un tutorial. */
export interface Tour {
  id: string;
  version: number;
  titulo: string;
  descripcion: string;
  icono: LucideIcon;
  /** Pantalla donde se ve; desde el centro de tutoriales se navega ahí antes de abrirlo. */
  ruta: string;
  /** Rutas en las que aplica (botón «?» y apertura automática). */
  coincide: (pathname: string) => boolean;
  /** Se abre solo la primera vez que se visita la pantalla. */
  automatico: boolean;
  /** Aparece en Más → Tutoriales. */
  enCentro: boolean;
  /** Preparación antes de empezar (p. ej. abrir una hoja). */
  antes?: () => void;
  /** Limpieza al terminar. */
  despues?: () => void;
  pasos: () => DriveStep[];
}

/** Capturas usadas en los pasos (ancho × alto reales para que el globo no salte al cargar). */
const IMAGENES = {
  'jornada-activa': { w: 480, h: 289, alt: 'Tarjeta de jornada en curso con tiempo, recorrido y viajes' },
  'viaje-en-curso': { w: 480, h: 271, alt: 'Viaje en curso con distancia, cronómetro y botón Terminar viaje' },
  'terminar-viaje': { w: 480, h: 892, alt: 'Hoja Terminar viaje con teclado, forma de cobro, plataforma y comisión' },
  'resumen-jornada': { w: 480, h: 437, alt: 'Resumen de jornada con el recorrido en el mapa y la ganancia estimada' },
  'mapa-en-vivo': { w: 480, h: 726, alt: 'Mapa en vivo con la posición del vehículo' },
  repostar: { w: 480, h: 677, alt: 'Hoja Repostar con monto, precio por galón y tanque lleno' },
} as const;

type Imagen = keyof typeof IMAGENES;

/** HTML de una captura. */
const img = (nombre: Imagen) => {
  const i = IMAGENES[nombre];
  return `<img class="cd-guia-img" src="/guia/${nombre}.webp" width="${i.w}" height="${i.h}" alt="${i.alt}" loading="eager">`;
};

/** Párrafos y viñetas simples (el texto es nuestro, no viene del usuario). */
const html = (texto: string, imagen?: Imagen) =>
  `${texto
    .split('\n\n')
    .map((bloque) =>
      bloque.startsWith('• ')
        ? `<ul>${bloque
            .split('\n')
            .map((l) => `<li>${l.replace(/^• /, '')}</li>`)
            .join('')}</ul>`
        : `<p>${bloque}</p>`,
    )
    .join('')}${imagen ? img(imagen) : ''}`;

/** Elemento marcado con `data-tour`. */
const sel = (tour: string) => () => document.querySelector(`[data-tour="${tour}"]`) as Element;

/** Paso sobre un elemento. Si no está en pantalla, el globo se muestra centrado. */
const en = (
  tour: string,
  titulo: string,
  texto: string,
  opciones: { imagen?: Imagen; lado?: 'top' | 'bottom' | 'left' | 'right' } = {},
): DriveStep => ({
  element: sel(tour),
  popover: { title: titulo, description: html(texto, opciones.imagen), side: opciones.lado, align: 'center' },
});

/** Paso centrado, sin resaltar nada. */
const info = (titulo: string, texto: string, imagen?: Imagen): DriveStep => ({
  popover: { title: titulo, description: html(texto, imagen) },
});

export const TOURS: Tour[] = [
  // -------------------------------------------------------------------------------------------
  {
    id: 'inicio',
    version: 1,
    titulo: 'Bienvenida e Inicio',
    descripcion: 'Qué es Control Driver, la ganancia neta, las metas y la barra de navegación.',
    icono: House,
    ruta: '/',
    coincide: (p) => p === '/',
    automatico: true,
    enCentro: true,
    pasos: () => [
      info(
        '¡Bienvenido a Control Driver! 🚗',
        'Esta app te dice, cada día, si manejar con inDriver te está dejando dinero de verdad.\n\nVamos a recorrer la pantalla de inicio paso a paso. Puedes cerrar el tutorial cuando quieras con la X y repetirlo con el botón <strong>?</strong> de arriba o desde <strong>Más → Tutoriales</strong>.',
      ),
      info(
        'La idea clave: ganancia neta',
        'Todo en la app se mide en <strong>ganancia neta</strong>, es decir, lo que de verdad te queda del trabajo:\n\n• <strong>Suma</strong>: viajes de inDriver, viajes particulares, propinas y bonos.\n• <strong>Resta</strong>: gasolina, comisión de inDriver, mantenimiento, lavado, parqueo y repuestos.\n• <strong>No cuenta</strong>: la comida y otros gastos personales, ni las recargas de saldo de inDriver (son pasar dinero de una cuenta a otra).',
      ),
      en(
        'inicio-trabajo',
        'Modo trabajo',
        'Desde aquí vas a la pantalla de <strong>Jornada</strong>. Cuando sales a manejar, enciendes el <strong>modo trabajo</strong>: el GPS registra tus kilómetros y puedes iniciar y terminar viajes con un toque.\n\nMientras está encendido, esta tarjeta se pone verde y muestra los km y viajes de la jornada. El GPS <strong>solo</strong> funciona con el modo trabajo encendido.',
      ),
      en(
        'inicio-anillos',
        'Tus metas en tres anillos',
        'Los anillos muestran cuánto llevas de tu meta de ganancia neta:\n\n• <strong>Anillo exterior (verde lima)</strong>: hoy.\n• <strong>Anillo del medio (azul)</strong>: esta semana (lunes a domingo).\n• <strong>Anillo interior (verde)</strong>: este mes.\n\nEn el centro ves <strong>cuánto te falta para la meta de hoy</strong>. Cuando la cumples, celebra con confeti y una vibración. Debajo está lo ganado y la meta de cada periodo, y tu <strong>racha</strong> de días seguidos cumpliendo la meta.',
      ),
      info(
        '¿Cómo se calcula la meta de hoy?',
        'Defines una sola meta: la del <strong>mes</strong>. La app la reparte entre tus días de trabajo y la ajusta sola:\n\n• Meta de hoy = lo que falta del mes ÷ días de trabajo que quedan (incluido hoy).\n• Si vas adelantado, la meta de hoy <strong>baja</strong>; si vas atrasado, <strong>sube</strong>.\n• No cambia durante el día: se calcula con lo ganado hasta ayer.\n\nLa configuras en la pestaña <strong>Metas</strong> (te lo explicamos ahí).',
      ),
      en(
        'inicio-ganancia',
        'Ganancia neta de hoy',
        'La tarjeta verde resume tu día:\n\n• <strong>Ingresos del trabajo</strong>: lo que cobraste en viajes, propinas y bonos.\n• <strong>Gastos del trabajo</strong>: gasolina, comisiones, mantenimiento…\n• <strong>Ganancia neta</strong> = ingresos − gastos del trabajo.\n\nSi hoy tuviste gastos personales (comida, por ejemplo) aparecen abajo aparte, porque no cambian tu ganancia.',
      ),
      en(
        'inicio-saldos',
        'Efectivo y saldo de inDriver',
        '• <strong>Efectivo</strong>: el dinero que tienes en la mano según lo registrado.\n• <strong>Saldo inDriver</strong>: lo que tienes cargado en la billetera de inDriver, de donde la plataforma descuenta su comisión. Se pone amarillo cuando está en $0 o menos.\n\nToca cualquiera de los dos para ver la cuenta y sus movimientos.',
      ),
      en(
        'inicio-recarga',
        'Recargar saldo de inDriver',
        'Cuando recargas saldo en inDriver, regístralo aquí. Se anota como una <strong>transferencia</strong> de tu efectivo a la billetera de inDriver: el dinero no se pierde, solo cambia de lugar, por eso <strong>no resta</strong> de tu ganancia.\n\nLo que sí resta es la <strong>comisión</strong> que inDriver te cobra de ese saldo en cada viaje.',
      ),
      en(
        'inicio-tanque',
        'Tanque y deudas',
        '• <strong>Tanque</strong>: nivel estimado de gasolina y cuánto te cuesta cada kilómetro. Se calcula con tus repostajes y los km del GPS.\n• <strong>Apartar hoy</strong>: cuánto separar hoy para pagar a tiempo la próxima cuota de tus deudas (la cuota repartida entre los días de trabajo que faltan hasta el pago).\n\nEsta fila aparece cuando registras tu vehículo o una deuda.',
      ),
      en(
        'inicio-mes',
        'Resumen del mes',
        'Tu ganancia neta acumulada del mes, la barra de avance contra la meta mensual y el desglose: ingresos, gastos del trabajo y gastos personales.',
      ),
      en(
        'inicio-movimientos',
        'Últimos movimientos',
        'Los últimos ingresos, gastos y transferencias. Toca uno para corregirlo o borrarlo. Los que vienen de un viaje o un repostaje se corrigen desde su pantalla (Viajes o Gasolina) para que todo cuadre.',
      ),
      en(
        'inicio-campana',
        'Avisos',
        'Aquí están todas las notificaciones: cuánto te falta para la meta, meta cumplida, cuotas por vencer, saldo de inDriver bajo, tanque bajo y resúmenes. El punto naranja indica avisos sin leer.',
        { lado: 'bottom' },
      ),
      en(
        'nav-jornada',
        'Pestaña Jornada',
        'El <strong>modo trabajo</strong>: encender el GPS, iniciar y terminar viajes, ver tus jornadas anteriores y el mapa en vivo.',
        { lado: 'top' },
      ),
      en(
        'nav-registrar',
        'Botón + (registrar)',
        'El atajo para anotar en segundos: <strong>gasto</strong>, <strong>gasolina</strong>, <strong>recarga de inDriver</strong>, <strong>viaje a mano</strong> o <strong>ingreso</strong>. La primera vez que lo abras te explicamos cada opción.',
        { lado: 'top' },
      ),
      en(
        'nav-metas',
        'Pestaña Metas',
        'Donde defines la meta del mes, tus días de trabajo y ves los anillos en detalle.',
        { lado: 'top' },
      ),
      en(
        'nav-mas',
        'Pestaña Más',
        'Movimientos, Gasolina, Viajes, Mapa en vivo, Deudas, Reportes, Cuentas, Categorías, Ajustes y el centro de <strong>Tutoriales</strong>, donde puedes repetir cualquier explicación.',
        { lado: 'top' },
      ),
      info(
        '¿Por dónde empiezo?',
        'Te recomendamos este orden:\n\n• 1. <strong>Metas</strong>: pon tu meta de ganancia del mes y tus días de trabajo.\n• 2. <strong>Más → Gasolina</strong>: registra tu vehículo (capacidad del tanque y rendimiento).\n• 3. <strong>Más → Cuentas</strong>: pon cuánto tienes en efectivo y en inDriver.\n• 4. <strong>Jornada</strong>: enciende el modo trabajo cuando salgas a manejar.\n\nCada pantalla tiene su propio tutorial la primera vez que entras.',
      ),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'acciones',
    version: 1,
    titulo: 'Botón + (registrar)',
    descripcion: 'Las cinco formas rápidas de anotar: gasto, gasolina, recarga, viaje a mano e ingreso.',
    icono: Plus,
    ruta: '/',
    coincide: () => false,
    automatico: false,
    enCentro: true,
    antes: () => useUiStore.getState().setAccionesAbiertas(true),
    pasos: () => [
      info(
        'Registrar en segundos',
        'Este menú se abre con el botón <strong>+</strong> del centro de la barra. Cada opción abre un formulario corto. Te explicamos cuándo usar cada una.',
      ),
      en(
        'accion-gasto',
        'Gasto',
        'Para cualquier gasto que no sea gasolina: comida, mantenimiento, lavado, parqueo, repuestos, teléfono…\n\nAl elegir la categoría verás un <strong>punto verde</strong> en las que son <strong>del trabajo</strong> (restan de tu ganancia). Las demás son personales (no la cambian).',
        { lado: 'top' },
      ),
      en(
        'accion-gasolina',
        'Gasolina',
        'Cada vez que repostas: monto pagado, precio por galón (se recuerda el último) y si llenaste el tanque. Con eso la app calcula los galones, tu rendimiento real y el costo por km.',
        { lado: 'top' },
      ),
      en(
        'accion-recarga',
        'Recarga inDriver',
        'Cuando cargas saldo a tu billetera de inDriver. Se registra como transferencia de tu efectivo (u otra cuenta) a la billetera: no resta de tu ganancia.',
        { lado: 'top' },
      ),
      en(
        'accion-viaje-manual',
        'Viaje a mano',
        'Si hiciste un viaje sin encender el modo trabajo (o se te olvidó iniciarlo), regístralo aquí con su tarifa, forma de cobro y comisión. Puedes poner los km si los sabes.',
        { lado: 'top' },
      ),
      en(
        'accion-ingreso',
        'Ingreso',
        'Otros ingresos: propinas, bonos de la plataforma u otros. Si eliges una categoría del trabajo suma a tu ganancia; si es personal, no.',
        { lado: 'top' },
      ),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'jornada',
    version: 1,
    titulo: 'Jornada y modo trabajo',
    descripcion: 'Encender el GPS, iniciar y terminar viajes, comisiones, sin señal y resumen de la jornada.',
    icono: CarTaxiFront,
    ruta: '/jornada',
    coincide: (p) => p === '/jornada',
    automatico: true,
    enCentro: true,
    pasos: () => [
      info(
        'El modo trabajo',
        'Esta es la pantalla que usarás al manejar. Mientras el <strong>modo trabajo</strong> está encendido:\n\n• El GPS registra tus kilómetros, aunque tengas inDriver o Waze abiertos o la pantalla apagada.\n• Inicias y terminas cada viaje con un toque.\n• Ves el tiempo, los km y lo que llevas cobrado en la jornada.\n\nCon el modo trabajo apagado, <strong>no se registra tu ubicación</strong>.',
      ),
      en(
        'jornada-encender',
        'Encender el modo trabajo',
        'Tócalo al salir a trabajar. La primera vez Android te pedirá permiso de <strong>ubicación</strong> y de <strong>notificaciones</strong>: acepta ambos. Verás una notificación fija «Modo trabajo encendido» mientras esté activo; es obligatoria en Android para usar el GPS en segundo plano.',
      ),
      info(
        'Con el modo trabajo encendido',
        'Aparece la tarjeta de la jornada:\n\n• <strong>Tiempo</strong>: cuánto llevas trabajando.\n• <strong>Recorrido</strong>: km totales de la jornada.\n• <strong>Viajes</strong> y <strong>tarifas</strong> cobradas.\n• <strong>GPS activo</strong>: si dice «Sin permiso», tócalo para abrir los ajustes.\n• <strong>Por enviar</strong>: puntos guardados sin señal; se envían solos al volver la conexión.',
        'jornada-activa',
      ),
      info(
        'Iniciar un viaje',
        'Cuando aceptas un viaje en inDriver, elige la plataforma (<strong>inDriver</strong> o <strong>Particular</strong>) y toca el botón grande <strong>Iniciar viaje</strong>.\n\nDesde ese momento la distancia se cuenta como <strong>con pasajero</strong>. Verás el cronómetro y los km del viaje en una tarjeta verde.',
        'viaje-en-curso',
      ),
      info(
        'Terminar el viaje',
        'Al dejar al pasajero toca <strong>Terminar viaje</strong> y anota:\n\n• La <strong>tarifa</strong> cobrada con el teclado.\n• <strong>Efectivo</strong> o <strong>Transferencia</strong> (decide en qué cuenta entra el dinero).\n• La <strong>comisión de inDriver</strong>: se sugiere con el % de Ajustes (10 % por defecto) y la puedes cambiar.\n\nAl guardar se registra el ingreso y la comisión (que se descuenta de tu billetera de inDriver).',
        'terminar-viaje',
      ),
      info(
        'Si el viaje no se hizo',
        'Si el pasajero canceló o no llegó, toca <strong>Cancelar</strong> en la tarjeta del viaje: no se registra cobro. Si apagas el modo trabajo con un viaje abierto, también se cancela.',
      ),
      info(
        'Sin señal no pasa nada',
        'Todo lo del modo trabajo se guarda primero en el teléfono y se envía al servidor en cuanto hay conexión. Si estás en una zona sin señal, sigue trabajando normal: el contador <strong>«por enviar»</strong> bajará solo al recuperar internet.',
      ),
      info(
        'Para que el GPS no se detenga',
        'Algunos teléfonos (Samsung, Xiaomi…) cierran apps en segundo plano para ahorrar batería. Ve a <strong>Ajustes de Android → Apps → Control Driver → Batería → Sin restricciones</strong>. La app te lo recuerda la primera vez que enciendes el modo trabajo.',
      ),
      info(
        'Apagar y ver el resumen',
        'Al terminar el día toca <strong>Apagar modo trabajo</strong>. Verás el resumen con el recorrido dibujado en el mapa:\n\n• Km <strong>con pasajero</strong> y km <strong>en vacío</strong> (buscando viajes).\n• Tarifas, comisiones y <strong>gasolina estimada</strong> (km × costo por km).\n• <strong>Ganancia estimada</strong> y <strong>por hora</strong>.\n\nLa gasolina estimada es informativa: a tu ganancia neta se resta lo que pagas al repostar.',
        'resumen-jornada',
      ),
      en(
        'jornada-mapa',
        'Mapa en vivo',
        'Abre el mapa con tu posición en tiempo real mientras el modo trabajo está encendido. Es útil desde la computadora: abre la app en el navegador y verás el vehículo moverse.',
        { imagen: 'mapa-en-vivo', lado: 'bottom' },
      ),
      en(
        'jornada-manual',
        'Viaje a mano',
        'Si hiciste un viaje sin el modo trabajo, regístralo aquí con la tarifa, la fecha y los km si los sabes. Cuenta igual para tu ganancia y tus metas.',
      ),
      en(
        'jornada-historial',
        'Jornadas anteriores',
        'Cada jornada con su duración, km, viajes y ganancia estimada. Tócala para ver su resumen y el mapa. Con <strong>Viajes</strong> ves la lista del mes y puedes corregir la tarifa o borrar un viaje.',
      ),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'metas',
    version: 1,
    titulo: 'Metas',
    descripcion: 'Meta del mes, meta sugerida, días de trabajo y cómo se reparte la meta diaria.',
    icono: Target,
    ruta: '/metas',
    coincide: (p) => p === '/metas',
    automatico: true,
    enCentro: true,
    pasos: () => [
      info(
        'Tus metas',
        'Aquí defines cuánto quieres <strong>ganar en limpio</strong> en el mes. Las metas de la semana y del día salen solas de esa cifra y de tus días de trabajo.',
      ),
      en(
        'metas-anillos',
        'Avance de tus metas',
        'Hoy, semana y mes, igual que en el inicio. Al cumplir la meta del día: confeti, vibración y suma un día a tu <strong>racha</strong> (los días libres no la cortan).',
      ),
      en(
        'metas-base',
        'Meta base y días que quedan',
        'La <strong>meta base</strong> es la meta del mes repartida en partes iguales entre tus días de trabajo. La meta de <strong>hoy</strong> puede ser distinta porque se ajusta según cómo vas: lo que falta del mes ÷ días de trabajo que quedan.',
      ),
      en(
        'metas-formulario',
        'Meta del mes',
        'Escribe la <strong>ganancia neta</strong> que quieres lograr este mes y toca <strong>Guardar meta</strong>. Se mantiene para los meses siguientes hasta que la cambies.\n\nSi aparece la <strong>meta sugerida</strong>, tócala para usarla: suma tus cuotas de deudas del mes más tu promedio de gastos personales de los últimos meses (lo mínimo que el trabajo debe cubrir).',
      ),
      en(
        'metas-dias',
        'Días de trabajo',
        'Marca los días que sueles trabajar. La meta del mes solo se reparte entre estos días: en tus días libres la meta es $0 y lo que ganes es extra.',
      ),
      en(
        'metas-explicacion',
        'Resumen del cálculo',
        'Si alguna vez tienes dudas de cómo se calcula algo, aquí está explicado.',
      ),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'gasolina',
    version: 1,
    titulo: 'Gasolina y vehículo',
    descripcion: 'Registrar el vehículo y los repostajes, rendimiento real, costo por km y nivel del tanque.',
    icono: Fuel,
    ruta: '/gasolina',
    coincide: (p) => p === '/gasolina',
    automatico: true,
    enCentro: true,
    pasos: () => [
      info(
        'Control de gasolina',
        'Aquí llevas lo que gastas en combustible y la app calcula cuánto te cuesta cada kilómetro. Primero registras tu vehículo y luego cada repostaje.',
      ),
      en(
        'gasolina-vehiculo',
        'Tu vehículo',
        'Pon el nombre, el tipo de combustible, la <strong>capacidad del tanque en galones</strong> y un <strong>rendimiento estimado</strong> (km por galón). Ese rendimiento es solo el punto de partida: la app lo reemplaza por el real cuando tiene datos.',
      ),
      en(
        'gasolina-tanque',
        'Nivel del tanque (estimado)',
        'Se calcula así: desde la última vez que <strong>llenaste el tanque</strong> (o desde que ajustaste el nivel a mano) se suman los repostajes y se resta lo consumido según los km del GPS. También verás la <strong>autonomía</strong> aproximada en km.\n\nSi baja del 25 % (configurable) recibes un aviso.',
      ),
      en(
        'gasolina-ajustar',
        'Ajustar nivel',
        'Si la aguja de tu carro no coincide con la estimación, toca aquí y elige lo que marca (reserva, ¼, ½, ¾ o lleno). La estimación sigue a partir de ese punto.',
      ),
      en(
        'gasolina-indicadores',
        'Rendimiento, costo por km y precio',
        '• <strong>Rendimiento</strong>: km por galón; dice «estimado» hasta que se mide el real.\n• <strong>Costo por km</strong>: precio del combustible ÷ rendimiento. Se usa para estimar la gasolina de cada viaje y jornada.\n• <strong>Precio promedio</strong>: de tus últimos repostajes.',
      ),
      en(
        'gasolina-repostar',
        'Registrar repostaje',
        'Cada vez que echas gasolina: monto pagado, precio por galón y con qué cuenta pagaste. El repostaje se registra como gasto del trabajo en <strong>Gasolina</strong> y resta de tu ganancia de ese día.',
        { imagen: 'repostar' },
      ),
      info(
        'La clave: «Tanque lleno»',
        'Activa <strong>Tanque lleno</strong> cuando llenes hasta el tope. Entre dos llenados completos la app sabe exactamente cuánta gasolina usaste y cuántos km hiciste (con el GPS o el odómetro): así obtiene tu <strong>rendimiento real</strong>.\n\nCuantos más tanques llenos registres, más exacto será el costo por km.',
      ),
      en(
        'gasolina-lista',
        'Historial',
        'Tus repostajes con galones, precio y monto. El ícono de papelera borra uno (también se anula su gasto). Arriba aparecerá el <strong>rendimiento medido</strong> de cada ciclo entre tanques llenos.',
      ),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'movimientos',
    version: 1,
    titulo: 'Movimientos',
    descripcion: 'Buscar, filtrar, corregir y borrar ingresos, gastos y transferencias.',
    icono: ReceiptText,
    ruta: '/movimientos',
    coincide: (p) => p === '/movimientos',
    automatico: true,
    enCentro: true,
    pasos: () => [
      info('Todos tus movimientos', 'Cada ingreso, gasto y transferencia, agrupados por día con el total de cada día.'),
      en('movimientos-buscar', 'Buscar', 'Escribe parte de la descripción o de una nota para encontrar un movimiento.'),
      en('movimientos-filtro', 'Filtrar por tipo', 'Muestra solo ingresos, solo gastos, solo transferencias o todo.'),
      en(
        'movimientos-lista',
        'Corregir o borrar',
        'Toca un movimiento para cambiar el monto, la categoría, la cuenta o la fecha, o para borrarlo (tendrás unos segundos para <strong>deshacer</strong>).\n\nLos movimientos que vienen de un <strong>viaje</strong>, un <strong>repostaje</strong> o el <strong>pago de una deuda</strong> se corrigen desde su pantalla, para que todo siga cuadrando.',
      ),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'cuentas',
    version: 1,
    titulo: 'Cuentas y billetera de inDriver',
    descripcion: 'Efectivo, banco, billetera de inDriver y cómo el ajuste de saldo registra la comisión.',
    icono: Wallet,
    ruta: '/cuentas',
    coincide: (p) => p === '/cuentas',
    automatico: true,
    enCentro: true,
    pasos: () => [
      info(
        'Dónde está tu dinero',
        'Las cuentas son los lugares donde tienes dinero. La app trae dos listas para usar:\n\n• <strong>Efectivo</strong>: lo que cobras en la mano.\n• <strong>Billetera inDriver</strong>: el saldo que recargas en la app de inDriver.\n\nPuedes agregar tu cuenta de banco o billeteras digitales. El saldo de cada cuenta se calcula con sus movimientos.',
      ),
      en(
        'cuentas-nueva',
        'Nueva cuenta',
        'Agrega una cuenta con su <strong>saldo inicial</strong> (lo que tiene hoy). Si cobras viajes por transferencia, crea tu cuenta de banco: esos cobros entrarán ahí.',
      ),
      en(
        'cuentas-lista',
        'Tus cuentas',
        'Toca una cuenta para ver sus movimientos y opciones.\n\nUn truco importante con la <strong>Billetera inDriver</strong>: entra y usa <strong>Ajustar saldo</strong> con el saldo que te muestra inDriver. Si es menor que el de la app, la diferencia se registra sola como <strong>Comisión inDriver</strong> (gasto del trabajo). Así no tienes que anotar la comisión de cada viaje si no quieres.',
      ),
    ],
  },
  {
    id: 'cuenta',
    version: 1,
    titulo: 'Detalle de una cuenta',
    descripcion: 'Ajustar saldo, retirar o depositar efectivo y los movimientos de la cuenta.',
    icono: Wallet,
    ruta: '/cuentas',
    coincide: (p) => /^\/cuentas\/\d+$/.test(p),
    automatico: true,
    enCentro: false,
    pasos: () => [
      info('Detalle de la cuenta', 'Aquí ves el saldo y los movimientos de esta cuenta, y puedes corregir su saldo.'),
      en(
        'cuenta-ajustar',
        'Ajustar saldo',
        'Escribe el saldo real que tiene la cuenta y la app registra la diferencia.\n\n• En la <strong>Billetera inDriver</strong>, si el saldo real es menor, la diferencia es la <strong>comisión</strong> que cobró inDriver y se registra como gasto del trabajo.\n• En las demás cuentas se registra como «Ajuste de saldo», que <strong>no</strong> afecta tu ganancia.',
      ),
      info(
        'Efectivo',
        'En las cuentas de efectivo también puedes <strong>Contar efectivo</strong> (billete por billete) y registrar <strong>retiros</strong> o <strong>depósitos</strong> del banco, con su comisión si la hay.',
      ),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'categorias',
    version: 1,
    titulo: 'Categorías: trabajo o personal',
    descripcion: 'Qué categorías cuentan para tu ganancia y cómo crear o cambiar las tuyas.',
    icono: Tags,
    ruta: '/ajustes/categorias',
    coincide: (p) => p === '/ajustes/categorias',
    automatico: true,
    enCentro: true,
    pasos: () => [
      info(
        'Trabajo o personal',
        'Cada categoría es <strong>del trabajo</strong> o <strong>personal</strong>. Esto decide qué cuenta para tu ganancia neta y tus metas:\n\n• <strong>Del trabajo</strong>: suman (viajes, propinas) o restan (gasolina, comisión, mantenimiento…).\n• <strong>Personal</strong>: no cambian tu ganancia (comida, salud, hogar…).',
      ),
      en('categorias-tipo', 'Gastos o ingresos', 'Cambia entre las categorías de gastos y las de ingresos.'),
      en(
        'categorias-lista',
        'Tus categorías',
        'Las marcadas con <strong>Trabajo</strong> cuentan para tu ganancia. Toca una para cambiar nombre, ícono, color o si es del trabajo o personal. Por ejemplo, si quieres que el almuerzo de la jornada reste de tu ganancia, márcala como del trabajo.\n\nLas que tienen candado son del sistema y no se pueden cambiar.',
      ),
      en('categorias-nueva', 'Nueva categoría', 'Crea las que necesites, eligiendo si son del trabajo o personales.'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'deudas',
    version: 1,
    titulo: 'Deudas',
    descripcion: 'Registrar deudas con fecha de pago recurrente, apartado diario y pagos hasta saldarlas.',
    icono: CalendarClock,
    ruta: '/deudas',
    coincide: (p) => p === '/deudas',
    automatico: true,
    enCentro: true,
    pasos: () => [
      info(
        'Tus deudas hasta saldarlas',
        'Registra cada deuda con su cuota y su fecha de pago (semanal, cada 2 semanas, quincenal o mensual). La app te dice cuándo toca pagar, cuánto falta y cuándo terminarás.\n\nAdemás calcula el <strong>apartado diario</strong>: cuánto separar cada día de trabajo para tener la cuota lista a tiempo. Lo ves en el inicio.',
      ),
      en(
        'deudas-nueva',
        'Nueva deuda',
        'Crea una deuda nueva o una que ya venías pagando (pones el saldo que falta y las cuotas ya pagadas).',
      ),
      en(
        'deudas-tipo',
        'Debo o me deben',
        'Separa lo que <strong>debes</strong> de lo que <strong>te deben</strong> (por ejemplo, un préstamo que hiciste a alguien).',
      ),
      en(
        'deudas-lista',
        'Tus deudas',
        'Cada una muestra el saldo pendiente, el avance pagado y la próxima fecha de pago. Tócala para registrar pagos, ver la proyección de cuándo terminas y simular «¿y si pago más?». Al saldarla, ¡celebración!\n\nTe avisamos 3 días antes y el mismo día del vencimiento (configurable en Ajustes).',
      ),
    ],
  },
  {
    id: 'deuda-nueva',
    version: 1,
    titulo: 'Formulario de deuda',
    descripcion: 'Cómo llenar una deuda nueva o una que ya venías pagando.',
    icono: CalendarClock,
    ruta: '/deudas/nueva',
    coincide: (p) => p === '/deudas/nueva',
    automatico: true,
    enCentro: false,
    pasos: () => [
      info(
        'Llenar una deuda',
        '• <strong>Monto original</strong> y <strong>fecha de inicio</strong>: cuándo y por cuánto la contrajiste.\n• Si ya la venías pagando, pon el <strong>saldo pendiente hoy</strong> y las <strong>cuotas ya pagadas</strong>.\n• <strong>Cuota</strong>, <strong>frecuencia</strong> y <strong>día de pago</strong>: con esto la app calcula las fechas y el apartado diario.\n• <strong>Tasa</strong> (opcional): para proyectar intereses.\n\nLo pagado a una deuda es un gasto <strong>personal</strong>: no resta de tu ganancia del trabajo, pero la meta sugerida lo incluye para que el trabajo lo cubra.',
      ),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'reportes',
    version: 1,
    titulo: 'Reportes',
    descripcion: 'Ganancia por día, por hora y por km, mejor día, gastos, recargas vs comisiones y CSV.',
    icono: BarChart3,
    ruta: '/reportes',
    coincide: (p) => p === '/reportes',
    automatico: true,
    enCentro: true,
    pasos: () => [
      info('Tus números del mes', 'Aquí ves cómo te fue y dónde se va el dinero, mes por mes.'),
      en('reportes-mes', 'Cambiar de mes', 'Usa las flechas para ver meses anteriores.'),
      en(
        'reportes-total',
        'Ganancia neta del mes',
        'Lo que te quedó del trabajo en el mes, cuántos días de trabajo cumpliste la meta y tus gastos personales.',
      ),
      en(
        'reportes-dia',
        'Por día',
        'Cada barra es la ganancia neta de un día; la línea blanca, la meta de ese día. <strong>Verde</strong>: meta cumplida; <strong>azul</strong>: no cumplida; <strong>naranja</strong> hacia abajo: día con pérdida (por ejemplo, el día que llenaste el tanque). Toca una barra para ver el detalle o usa «Tabla».',
      ),
      en(
        'reportes-rendimiento',
        'Rendimiento',
        '• <strong>Por hora</strong> y <strong>por km</strong>: cuánto ganas en limpio por cada hora con el modo trabajo encendido y por cada km recorrido.\n• <strong>Km en vacío</strong>: el porcentaje de km sin pasajero. Bajarlo es una de las mejores formas de ganar más.',
      ),
      en(
        'reportes-semana',
        'Mejor día de la semana',
        'Tu ganancia promedio por día de la semana; la barra verde es tu mejor día. Útil para decidir qué días trabajar más.',
      ),
      en(
        'reportes-categorias',
        'Gastos por categoría',
        'En qué gastas, separado en gastos <strong>del trabajo</strong> y <strong>personales</strong>.',
      ),
      en(
        'reportes-billetera',
        'Recargas, comisiones y gasolina',
        '• <strong>Recargas inDriver</strong>: dinero que pasaste a la billetera.\n• <strong>Comisiones</strong>: lo que realmente te cobró inDriver (el costo).\n• <strong>Gasolina</strong>: lo pagado y los galones del mes.\n• <strong>Tarifa promedio</strong> por viaje.',
      ),
      en(
        'reportes-calor',
        'Dónde empiezan tus viajes',
        'Mapa de calor con los puntos donde iniciaste viajes con el modo trabajo: las zonas más brillantes son donde más te piden.',
      ),
      en('reportes-csv', 'Exportar', 'Descarga los movimientos del mes en CSV para abrirlos en Excel o Google Sheets.'),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'ajustes',
    version: 1,
    titulo: 'Ajustes y notificaciones',
    descripcion: 'Comisión sugerida, activar notificaciones, qué avisos recibir y cuándo, y respaldos.',
    icono: Settings,
    ruta: '/ajustes',
    coincide: (p) => p === '/ajustes',
    automatico: true,
    enCentro: true,
    pasos: () => [
      en(
        'ajustes-trabajo',
        'Comisión sugerida',
        'El porcentaje que se propone como comisión de inDriver al terminar cada viaje. Ajústalo al que te cobra la plataforma.',
      ),
      en(
        'ajustes-push',
        'Notificaciones en este teléfono',
        'Toca <strong>Activar aquí</strong> para recibir avisos aunque la app esté cerrada, y <strong>Enviar prueba</strong> para comprobarlo. Abajo aparecen los dispositivos que reciben avisos.',
      ),
      en(
        'ajustes-avisos',
        'Qué avisos recibir',
        'Enciende o apaga cada tipo: meta del día, meta cumplida, cuotas, saldo de inDriver bajo, tanque bajo y resúmenes semanal y mensual. Todos quedan también en el centro de avisos (la campana).',
      ),
      en(
        'ajustes-cuando',
        'Cuándo avisar',
        '• <strong>Recordatorio de la meta</strong>: a esta hora te decimos cuánto te falta si aún no la cumples.\n• <strong>Saldo inDriver mínimo</strong> y <strong>tanque bajo</strong>: por debajo de estos valores te avisamos.\n• <strong>Silencio de noche</strong>: en ese horario los avisos se guardan pero no suenan.',
      ),
      en(
        'ajustes-datos',
        'Metas y categorías',
        'Accesos rápidos a la meta del mes, tus días de trabajo y las categorías del trabajo y personales.',
      ),
      en(
        'ajustes-respaldos',
        'Respaldos',
        'Cada noche se guarda una copia de tus datos. Puedes crear una al momento y descargarla para tener una copia fuera del servidor.',
      ),
    ],
  },

  // -------------------------------------------------------------------------------------------
  {
    id: 'notificaciones',
    version: 1,
    titulo: 'Centro de avisos',
    descripcion: 'El historial de notificaciones y qué hacer con cada aviso.',
    icono: Bell,
    ruta: '/notificaciones',
    coincide: (p) => p === '/notificaciones',
    automatico: true,
    enCentro: true,
    pasos: () => [
      info(
        'Tus avisos',
        'Aquí quedan todos los avisos, aunque no te haya llegado la notificación al teléfono. Los que no has leído aparecen resaltados.',
      ),
      en(
        'notificaciones-lista',
        'Abrir un aviso',
        'Toca un aviso para marcarlo como leído e ir a su pantalla: la deuda que vence, Gasolina para el tanque bajo, Metas…',
      ),
    ],
  },
];
