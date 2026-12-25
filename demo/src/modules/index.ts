import { lazy } from 'react'
import type { ComponentType } from 'react'
import {
  MessageCircle,
  ShoppingBag,
  Magnet,
  PanelsTopLeft,
  ReceiptText,
  Package,
  ChartNoAxesCombined,
  Megaphone,
  Infinity,
  Images,
  Search,
  Users,
} from 'lucide-react'
import type { ModuleId } from '../core/types'
export const directory = {
  crm: ['CRM', MessageCircle],
  ventas: ['Ventas', ShoppingBag],
  captacion: ['Captación', Magnet],
  paginas: ['Páginas de venta', PanelsTopLeft],
  facturacion: ['Facturación', ReceiptText],
  inventario: ['Inventario', Package],
  contable: ['Contable', ChartNoAxesCombined],
  marketing: ['Marketing', Megaphone],
  anuncios: ['Anuncios en Meta', Infinity],
  imagenes: ['Imágenes y videos', Images],
  google: ['Google', Search],
  equipo: ['Equipo y nómina', Users],
} as const
export const groups: [string, ModuleId[]][] = [
  ['Vender', ['crm', 'ventas', 'captacion', 'paginas']],
  ['Cobrar y controlar', ['facturacion', 'inventario', 'contable']],
  ['Atraer clientes', ['marketing', 'anuncios', 'imagenes', 'google']],
  ['Tu equipo', ['equipo']],
]
const entries = import.meta.glob<{ default: ComponentType }>('./*/index.tsx')
export const modules: Partial<Record<ModuleId, ComponentType>> = {}
for (const id of Object.keys(directory) as ModuleId[]) {
  const entry = entries['./' + id + '/index.tsx']
  if (entry) modules[id] = lazy(entry)
}
