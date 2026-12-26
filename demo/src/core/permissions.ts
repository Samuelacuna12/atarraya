import type { Action, Role, ModuleId } from './types'
export const access: Record<Role, ModuleId[]> = {
  Dueño: [
    'crm',
    'ventas',
    'captacion',
    'paginas',
    'facturacion',
    'inventario',
    'contable',
    'marketing',
    'anuncios',
    'imagenes',
    'google',
    'equipo',
  ],
  Contador: ['ventas', 'facturacion', 'inventario', 'contable', 'equipo'],
  Vendedor: ['crm', 'ventas', 'inventario', 'captacion', 'paginas'],
}
export function allowed(role: Role, a: Action) {
  if (
    role === 'Dueño' ||
    a.type === 'vista' ||
    ['leer', 'preferencias', 'leerAviso', 'reloj'].includes(a.type)
  )
    return true
  if (a.type === 'extra') return access[role].includes(a.module)
  if (a.type === 'guardar')
    return role === 'Contador'
      ? ['tasks', 'payrolls'].includes(a.collection)
      : ['tasks', 'clients', 'magnets', 'pages'].includes(a.collection)
  if (a.type === 'solicitar') return role === 'Contador' && ['Cobro', 'Nómina', 'Compra'].includes(a.kind)
  if (role === 'Contador')
    return [
      'emitirFactura',
      'registrarPago',
      'notaFiscal',
      'registrarAsiento',
      'conciliar',
      'cargarBanco',
      'cerrarMes',
      'crearTarea',
    ].includes(a.type)
  return [
    'crearPedido',
    'repetirPedido',
    'editarPedido',
    'etapa',
    'abrirChat',
    'archivar',
    'registrarPago',
    'seguimiento',
    'mensaje',
    'consentimiento',
    'espera',
    'avisarEspera',
    'crearTarea',
    'responderIman',
    'visita',
    'comprarPagina',
  ].includes(a.type)
}
