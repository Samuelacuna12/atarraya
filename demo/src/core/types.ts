export type Role = 'Dueño' | 'Contador' | 'Vendedor'
export const branches = ['El Viñedo', 'La Trigaleña'] as const
export type Branch = (typeof branches)[number]
export type Scope = Branch | 'Todas'
export type ModuleId =
  | 'crm'
  | 'ventas'
  | 'captacion'
  | 'paginas'
  | 'facturacion'
  | 'inventario'
  | 'contable'
  | 'marketing'
  | 'anuncios'
  | 'imagenes'
  | 'google'
  | 'equipo'
export type Channel = 'WhatsApp' | 'Instagram'
export interface Client {
  id: string
  name: string
  phone: string
  instagram: string
  branch: Branch
  owner: string
  tags: string[]
  size: string
  tastes: string
  consent: boolean
  origin: string
  interest: string
  archived?: boolean
  unread: boolean
}
export interface Message {
  id: string
  client: string
  at: number
  channel: Channel
  kind: 'Cliente' | 'Respuesta' | 'Nota' | 'Audio' | 'Comprobante'
  text: string
  reference?: string
}
export interface Task {
  id: string
  client?: string
  title: string
  due: number
  owner: string
  kind: 'Promesa' | 'Cita' | 'Reclamo' | 'Tarea'
  done: boolean
}
export interface Person {
  id: string
  name: string
  job: string
  branch: Branch
  salary: number
  goal: number
  shift: string
  bonus: number
  deduction: number
}
export interface Product {
  id: string
  name: string
  category: string
  price: number
  cost: number
  min: number
  target: number
  days: number
  supplier: string
  variants: string[]
  color: string
  recipe?: { sku: string; qty: number }[]
}
export type Line = { sku: string; qty: number }
export type Item = Line & { price: number; cost: number }
export interface Move extends Line {
  id: string
  branch: Branch
  at: number
  reason: string
  ref?: string
  lot?: string
  unitCost: number
}
export interface Purchase {
  id: string
  supplier: string
  branch: Branch
  lines: (Line & { cost: number })[]
  at: number
  received?: number
  settled?: boolean
}
export const stages = ['Contacto', 'Cotización', 'Pedido', 'Pagado', 'Anulado'] as const
export type Stage = (typeof stages)[number]
export interface Order {
  id: string
  client: string
  branch: Branch
  seller: string
  lines: Item[]
  stage: Stage
  at: number
  paidAt?: number
  ad?: string
  discount: number
  source: string
  note: string
  followUp?: number
}
export const methods = ['Efectivo', 'Pago Móvil', 'Zelle', 'Binance', 'Bs', 'Saldo a favor'] as const
export type Method = (typeof methods)[number]
export interface Payment {
  id: string
  order: string
  method: Method
  amount: number
  rate: number
  change: number
  reference: string
  at: number
  void?: boolean
}
export interface Invoice {
  id: string
  order: string
  rate: number
  at: number
  amount: number
  void?: boolean
  notes: { kind: 'Crédito' | 'Débito'; amount: number; reason: string; at: number }[]
}
export const accounts = [
  'Caja',
  'Por cobrar',
  'Inventario',
  'Por pagar',
  'Ventas por entregar',
  'Comisiones por pagar',
  'Saldo a favor',
  'Capital',
  'Ventas',
  'Costo de venta',
  'Publicidad',
  'Sueldos',
  'Comisiones',
  'Gastos',
] as const
export type Account = (typeof accounts)[number]
export interface Entry {
  id: string
  at: number
  branch: Branch
  debit: Account
  credit: Account
  amount: number
  memo: string
  ref?: string
  reversal?: string
  matched?: boolean
}
export interface Commission {
  order: string
  person: string
  amount: number
  payroll?: string
}
export interface Payroll {
  id: string
  period: string
  people: string[]
  paidAt?: number
  slips?: {
    person: string
    base: number
    bonus: number
    deductions: number
    commission: number
    total: number
  }[]
}
export const skills = [
  'Vendedor',
  'Seguimiento',
  'Recuperador',
  'Asesor',
  'Negociador',
  'Posventa',
  'Referidos',
  'Mayorista',
  'Supervisor',
  'Entrenador',
] as const
export type Skill = (typeof skills)[number]
export interface Credit {
  id: string
  client: string
  amount: number
  reason: string
  at: number
  order?: string
}
export interface Agent {
  name: string
  active: Skill[]
  paused: boolean
  limit: number
}
export interface Magnet {
  id: string
  name: string
  kind: 'Test' | 'Diagnóstico' | 'Cotizador'
  questions: string[]
  live: boolean
  origin: string
  options?: string[][]
  product?: string
  intro?: string
  /** Textos de resultado del diagnóstico, de menor a mayor. */
  results?: string[]
  /** Respuesta que recibe una salida amable en lugar de pasar a ventas. */
  gentle?: { answer: string; text: string }
}
export const sectionKinds = [
  'Portada',
  'Beneficios',
  'Precio',
  'Texto',
  'Opiniones',
  'Preguntas',
  'Entrega',
] as const
export type SectionKind = (typeof sectionKinds)[number]
export interface Section {
  id: string
  kind: SectionKind
  title: string
  text: string
}
export interface Page {
  id: string
  name: string
  product: string
  profile: string
  blocks: string[]
  live: boolean
  visits: number
  asset?: string
  sections?: Section[]
  theme?: 'Claro' | 'Noche' | 'Arena'
}
export interface Ad {
  id: string
  name: string
  product: string
  network: 'Meta' | 'Google'
  audience: string
  cap: number
  spend: number
  approved: boolean
  paused: boolean
  asset?: string
  copy: string
  angle?: string
  profile?: string
  /** Campañas que se comparan entre sí. */
  test?: string
}
export interface Asset {
  id: string
  name: string
  product: string
  format: string
  copy: string
  approved: boolean
  photo?: string
  profile: string
  look?: 'Editorial' | 'Vitrina' | 'Cartel'
  variant?: string
  detail?: string
  /** Pieza de la que nació esta versión. */
  base?: string
}
export interface Promo {
  id: string
  name: string
  clients: string[]
  control: string[]
  text: string
  due: number
  asset?: string
  sent?: number
}
export interface Review {
  id: string
  author: string
  stars: number
  text: string
  reply: string
  published: boolean
}
export interface Approval {
  id: string
  title: string
  kind: 'Compra' | 'Nómina' | 'Pieza' | 'Anuncio' | 'Reseña' | 'Promoción' | 'Cobro' | 'Recompra'
  ref: string
  status: 'Pendiente' | 'Aprobada' | 'Rechazada' | 'Cancelada'
}
export interface Settings {
  rate: number
  tax: number
  commission: number
  benefits: number
  severance: number
  lots: boolean
  recipes: boolean
}
export const alertKinds = [
  'Mensaje',
  'Promesa',
  'Pago recibido',
  'Pago por confirmar',
  'Existencia baja',
  'Anuncio frenado',
  'Por aprobar',
  'Recompra',
  'Reseña',
  'Meta',
  'Cierre del día',
] as const
export type AlertKind = (typeof alertKinds)[number]
export interface BusinessAlert {
  id: string
  kind: AlertKind
  at: number
  title: string
  path: string
  branch?: Branch
  read: Role[]
}
export interface Preferences {
  muted: AlertKind[]
  restStart: string
  restEnd: string
  summary: boolean
  system: boolean
}
export interface State {
  alerts: BusinessAlert[]
  preferences: Record<Role, Preferences>
  now: number
  seq: number
  role: Role
  scope: Scope
  settings: Settings
  clients: Client[]
  messages: Message[]
  tasks: Task[]
  people: Person[]
  products: Product[]
  moves: Move[]
  purchases: Purchase[]
  orders: Order[]
  payments: Payment[]
  invoices: Invoice[]
  entries: Entry[]
  commissions: Commission[]
  payrolls: Payroll[]
  stamps: { client: string; order?: string; qty: number }[]
  reminders: { client: string; order: string; product: string; due: number; sent?: boolean }[]
  waitlist: { id: string; client: string; sku: string; notified: boolean }[]
  agent: Agent
  magnets: Magnet[]
  leads: { magnet: string; client: string; answers: string[]; at: number; origin: string }[]
  pages: Page[]
  ads: Ad[]
  assets: Asset[]
  promos: Promo[]
  reviews: Review[]
  google: {
    name: string
    hours: string
    address: string
    phone: string
    photos: string[]
    web: string
    queries: string[]
  }
  approvals: Approval[]
  closed: string[]
  bank: { id: string; at: number; amount: number; entry?: string; memo: string }[]
  events: {
    id: string
    at: number
    title: string
    module: ModuleId
    ref?: string
    read: boolean
    branch?: Branch
  }[]
  credits: Credit[]
  adjustments: { person: string; order: string; amount: number; payroll?: string }[]
  extras: Record<string, unknown>
}
export type DraftOrder = Pick<Order, 'client' | 'branch' | 'seller'> & {
  lines: Line[]
  stage?: 'Contacto' | 'Cotización' | 'Pedido'
  ad?: string
  discount?: number
  source?: string
  note?: string
}
export type Collections = Pick<
  State,
  | 'clients'
  | 'products'
  | 'tasks'
  | 'people'
  | 'magnets'
  | 'pages'
  | 'assets'
  | 'ads'
  | 'promos'
  | 'reviews'
  | 'payrolls'
>
type Save = {
  [K in keyof Collections]: { type: 'guardar'; collection: K; value: Collections[K][number] }
}[keyof Collections]
export type Action =
  | { type: 'archivar'; id: string; archived: boolean }
  | { type: 'reloj' }
  | { type: 'preferencias'; value: Partial<Preferences> }
  | { type: 'leerAviso'; id: string }
  | Save
  | { type: 'vista'; role?: Role; scope?: Scope }
  | { type: 'ajustes'; value: Partial<Settings> }
  | { type: 'crearPedido'; value: DraftOrder }
  | { type: 'editarPedido'; id: string; value: DraftOrder }
  | { type: 'etapa'; id: string; stage: 'Contacto' | 'Cotización' | 'Pedido' }
  | {
      type:
        | 'emitirFactura'
        | 'anularPedido'
        | 'abrirChat'
        | 'seguimiento'
        | 'recibirCompra'
        | 'pagarCompra'
        | 'avisarEspera'
        | 'leer'
        | 'sumarSello'
        | 'premio'
      id: string
    }
  | { type: 'registrarPago'; id: string; parts: { method: Method; amount: number; reference?: string }[] }
  | { type: 'notaFiscal'; id: string; kind: 'Crédito' | 'Débito'; amount: number; reason: string }
  | { type: 'moverInventario'; branch: Branch; reason: string; to?: Branch; lot?: string; lines: Line[] }
  | { type: 'producir'; sku: string; qty: number; branch: Branch; lot?: string }
  | { type: 'comprar'; approval?: boolean; branch: Branch; lines: Line[]; supplier: string }
  | { type: 'registrarAsiento'; value: Pick<Entry, 'debit' | 'credit' | 'amount' | 'memo' | 'branch'> }
  | { type: 'conciliar'; id: string; entry: string }
  | { type: 'cargarBanco'; lines: { at: number; amount: number; memo: string }[] }
  | { type: 'cerrarMes'; period: string }
  | { type: 'mensaje'; value: Omit<Message, 'at' | 'id'> }
  | { type: 'consentimiento'; id: string; allow: boolean }
  | { type: 'crearTarea'; value: Omit<Task, 'id' | 'done'> }
  | { type: 'agente'; value: Agent }
  | { type: 'abonarSaldo'; client: string; amount: number; reason: string; branch: Branch; reward?: boolean }
  | { type: 'repetirPedido'; id: string }
  | { type: 'espera'; client: string; sku: string }
  | {
      type: 'responderIman'
      id: string
      name: string
      phone: string
      answers: string[]
      consent: boolean
      origin?: string
    }
  | { type: 'visita'; id: string }
  | { type: 'comprarPagina'; id: string; client: string; branch: Branch; sku: string; qty: number }
  | { type: 'perfilGoogle'; value: Partial<State['google']> }
  | { type: 'invertir'; id: string; amount: number }
  | { type: 'solicitar'; kind: Approval['kind']; ref: string; title: string }
  | { type: 'aprobar' | 'rechazar'; id: string }
  | { type: 'extra'; module: ModuleId; key: string; value: unknown }
