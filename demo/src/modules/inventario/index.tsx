import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import {
  ArrowRightLeft,
  ArrowUpRight,
  Boxes,
  PackageCheck,
  Plus,
  ScanLine,
  ShieldCheck,
  ShoppingCart,
  Wallet,
  Check,
} from 'lucide-react'
import {
  useStore,
  useRoute,
  back,
  usePhone,
  useRemember,
  AdaptiveList,
  IconButton,
  dispatch,
  Header,
  Tabs,
  Button,
  Card,
  Heading,
  Row,
  Table,
  Field,
  Filter,
  Select,
  ProductArt,
  Empty,
  Modal,
  Badge,
  branches,
  scoped,
  dormant,
  lots,
  stock,
  restock,
  sum,
  cash,
  adStatus,
  label,
  productOf,
  short,
  matches,
  money,
  bolivars,
  number,
  notify,
} from '../../core'
import type { Product, Line } from '../../core'
import { MoveForm, PurchaseForm, Count, Editor } from './Forms'
import './inventory.css'
const tabs = {
  'inventario/productos': 'Productos',
  'inventario/comprador': 'Comprador inteligente',
  'inventario/compras': 'Compras',
  'inventario/movimientos': 'Movimientos',
  'inventario/dormido': 'Dinero dormido',
}
const margin = (p: Product) => number(Math.round(((p.price - p.cost) * 100) / p.price)) + ' %'
function ProductName({ p }: { p: Product }) {
  return (
    <a className="row product-name" href={'#inventario/productos/' + p.id}>
      <ProductArt p={p} />
      <span className="grow">
        <b>{p.name}</b>
        <small>
          {p.id} · {p.variants.length} variantes
        </small>
      </span>
    </a>
  )
}
function Buyer({ buy }: { buy: (lines?: Line[]) => void }) {
  const s = useStore(),
    list = restock(s),
    [skip, set] = useState<string[]>([])
  const selected = list.filter((x) => !skip.includes(x.p.id)),
    amount = sum(selected, (x) => x.total),
    available = cash(s)
  return (
    <div className="buyer">
      <Card className="stack">
        <Heading title="Qué conviene reponer">
          <Badge>{list.length} productos</Badge>
        </Heading>
        <p className="muted">
          La sugerencia cubre la diferencia entre la existencia y la meta, descontando los pedidos en camino.
        </p>
        {list.length ? (
          list.map(({ p, n, qty, total, sku }) => (
            <div className="proposal" key={p.id}>
              <input
                type="checkbox"
                aria-label={'Incluir ' + p.name}
                checked={!skip.includes(p.id)}
                onChange={(e) => set(e.target.checked ? skip.filter((id) => id !== p.id) : [...skip, p.id])}
              />
              <ProductName p={p} />
              <div className="units">
                <small>
                  Quedan {n} · Pedir {qty}
                </small>
                <div>
                  {Array.from({ length: Math.min(n + qty, 16) }, (_, i) => (
                    <i key={i} className={i < n ? 'full' : ''} />
                  ))}
                </div>
                <small>{sku.split(':')[1]}</small>
              </div>
              <strong>{money(total)}</strong>
            </div>
          ))
        ) : (
          <Empty title="Inventario cubierto">
            <a className="link" href="#inventario/compras">
              Ver compras en camino
            </a>
          </Empty>
        )}
      </Card>
      <section className="budget stack">
        <span className="row">
          <ShoppingCart />
          Compra sugerida
        </span>
        <h2>{money(amount)}</h2>
        <span>
          {sum(selected, (l) => l.qty)} unidades ·{' '}
          {new Set(selected.map((l) => l.p.supplier)).size === 1
            ? '1 proveedor'
            : new Set(selected.map((l) => l.p.supplier)).size + ' proveedores'}
        </span>
        <div className="spread">
          <span>
            <Wallet /> Caja
          </span>
          <b>{money(available)}</b>
        </div>
        <div className="spread">
          <span>Después de pagar</span>
          <b>{money(available - amount)}</b>
        </div>
        <b>
          {available >= amount ? (
            <>
              <Check /> La caja alcanza
            </>
          ) : (
            'Faltan ' + money(amount - available)
          )}
        </b>
        {s.role === 'Dueño' && (
          <Button
            disabled={!selected.length}
            onClick={() => buy(selected.map(({ sku, qty }) => ({ sku, qty })))}
          >
            Preparar pedido <ArrowUpRight />
          </Button>
        )}
      </section>
    </div>
  )
}
function Purchases({ buy }: { buy: () => void }) {
  const s = useStore(),
    [q, set] = useState(''),
    [only, change] = useState(false)
  const list = scoped(s, s.purchases).filter(
    (p) => matches(q, p.id, p.supplier, ...p.lines.map((l) => label(s, l.sku))) && (!only || !p.received),
  )
  return (
    <Card className="stack">
      <div className="spread">
        <Filter value={q} onChange={set} placeholder="Buscar compra o proveedor" />
        <Field
          type="checkbox"
          label="Solo en camino"
          checked={only}
          onChange={(e) => change(e.target.checked)}
        />
        {s.role === 'Dueño' && (
          <Button onClick={buy}>
            <Plus />
            Nueva compra
          </Button>
        )}
      </div>
      {!list.length && (
        <Empty title="Sin compras con estos criterios">
          <a href="#inventario/comprador" className="link">
            Ver sugerencia de compra
          </a>
        </Empty>
      )}
      {list.map((p) => (
        <section className="inset stack" key={p.id}>
          <div className="spread">
            <h3>
              {p.supplier} · {p.id}
            </h3>
            <Badge className={p.received ? 'mint' : 'amber'}>
              {p.settled
                ? 'Pagada'
                : p.received
                  ? 'Recibida · Por pagar'
                  : (s.approvals.find((a) => a.kind === 'Compra' && a.ref === p.id && a.status !== 'Aprobada')
                      ?.status ?? 'En camino')}
            </Badge>
          </div>
          <small>
            {p.branch} · {short(p.at)}
          </small>
          {p.lines.map((l, i) => (
            <div className="spread" key={i}>
              <span>{label(s, l.sku)}</span>
              <strong>
                {l.qty} × {money(l.cost)}
              </strong>
            </div>
          ))}
          <div className="spread">
            <h2>{money(sum(p.lines, (l) => l.qty * l.cost))}</h2>
            {s.role === 'Dueño' &&
              s.approvals.find((a) => a.ref === p.id && a.kind === 'Compra' && a.status === 'Pendiente') && (
                <a className="btn" href="#aprobar">
                  Ver aprobación
                </a>
              )}
            {s.role === 'Dueño' &&
              !p.settled &&
              !s.approvals.some((a) => a.kind === 'Compra' && a.ref === p.id && a.status !== 'Aprobada') && (
                <Button
                  tone="primary"
                  onClick={() =>
                    dispatch(
                      { type: p.received ? 'pagarCompra' : 'recibirCompra', id: p.id },
                      p.received ? 'Pago registrado' : 'Existencia y cuenta por pagar actualizadas',
                    )
                  }
                >
                  <PackageCheck />
                  {p.received ? 'Pagar al proveedor' : 'Recibir compra'}
                </Button>
              )}
          </div>
        </section>
      ))}
    </Card>
  )
}
function Movements({ p }: { p?: Product }) {
  const s = useStore(),
    [q, set] = useState(''),
    [type, filter] = useState(''),
    phone = usePhone(),
    [max, more] = useState(30)
  const moves = scoped(s, s.moves).filter(
    (m) =>
      (!p || productOf(s, m.sku).id === p.id) &&
      matches(q, label(s, m.sku), m.reason, m.lot ?? '', m.ref ?? '') &&
      (!type || (type === 'Entradas' ? m.qty > 0 : m.qty < 0)),
  )
  return (
    <div className="stack">
      <div className="spread">
        <Filter value={q} onChange={set} placeholder="Producto, motivo, pedido o lote" />
        <Select aria-label="Sentido" value={type} onChange={(e) => filter(e.target.value)}>
          <option value="">Todos</option>
          <option>Entradas</option>
          <option>Salidas</option>
        </Select>
      </div>
      {p ? (
        moves
          .slice(0, max)
          .map((m) => (
            <Row
              key={m.id}
              title={m.reason + ' · ' + m.qty}
              description={
                m.sku.split(':')[1] + ' · ' + m.branch + ' · ' + short(m.at) + (m.lot ? ' · ' + m.lot : '')
              }
            />
          ))
      ) : phone ? (
        <AdaptiveList
          rows={moves.slice(0, max).map((m) => ({
            key: m.id,
            title: label(s, m.sku),
            description:
              m.reason + ' · ' + short(m.at) + ' · ' + m.branch + ' ' + (m.ref ?? '') + ' ' + (m.lot ?? ''),
            value: (m.qty > 0 ? '+' : '') + m.qty,
            href: '#inventario/productos/' + productOf(s, m.sku).id,
          }))}
        />
      ) : (
        <Table
          heads={['Producto', 'Motivo', 'Fecha', 'Sucursal', 'Referencia', 'Cantidad']}
          rows={moves.slice(0, max).map((m) => ({
            key: m.id,
            cells: [
              <a className="link" href={'#inventario/productos/' + productOf(s, m.sku).id}>
                {label(s, m.sku)}
              </a>,
              m.reason,
              short(m.at),
              m.branch,
              <span>
                {m.ref ?? '—'}
                <small>{m.lot}</small>
              </span>,
              <Badge className={m.qty > 0 ? 'mint' : 'amber'}>
                {m.qty > 0 ? '+' : ''}
                {m.qty}
              </Badge>,
            ],
          }))}
        />
      )}
      {moves.length > max && <Button onClick={() => more(max + 30)}>Ver más movimientos</Button>}
    </div>
  )
}
function Detail({ p, close }: { p: Product; close: () => void }) {
  const s = useStore(),
    phone = usePhone(),
    [mode, set] = useState(''),
    [, , , selected] = useRoute(),
    [sku, choose] = useState(
      p.id + ':' + (p.variants.find((v) => encodeURIComponent(v) === selected) ?? p.variants[0]),
    ),
    [rate, adjust] = useState(s.settings.rate)
  const owner = s.role === 'Dueño',
    ads = s.ads.filter((a) => a.product === p.id)
  return (
    <Modal side routed title={p.name} close={close}>
      <div className="row">
        <ProductArt p={p} size={107} variant={sku} />
        <div className="grow stack">
          <small>
            {p.id} · {p.supplier}
          </small>
          <h2>
            {money(p.price)} · {bolivars(p.price, s.settings.rate)}
          </h2>
          {s.role !== 'Vendedor' && (
            <small>
              Costo {money(p.cost)} · Margen {margin(p)}
            </small>
          )}
        </div>
      </div>
      {owner && (
        <div className="row">
          <Button onClick={() => set('edit')}>Editar producto</Button>
          <Button onClick={() => set('move')}>
            <ArrowRightLeft />
            Mover
          </Button>
          <Button onClick={() => set('buy')}>Comprar</Button>
        </div>
      )}
      <div className="choices row">
        {p.variants.map((v) => (
          <Button key={v} aria-pressed={sku === p.id + ':' + v} onClick={() => choose(p.id + ':' + v)}>
            <ProductArt p={p} variant={v} size={32} />
            {v}
          </Button>
        ))}
      </div>
      <h3>Existencia por sucursal</h3>
      {phone ? (
        <AdaptiveList
          rows={p.variants.map((v) => {
            const k = p.id + ':' + v
            return {
              key: k,
              title: v,
              description: branches
                .map(
                  (b) =>
                    b +
                    ' ' +
                    stock(s, k, b) +
                    (s.settings.lots
                      ? ' ' +
                        lots(s, k, b)
                          .map((l) => l.lot + ' × ' + l.qty)
                          .join(', ')
                      : ''),
                )
                .join(' · '),
              value: stock(s, k) + ' unid.',
              onClick: () => choose(k),
            }
          })}
        />
      ) : (
        <Table
          heads={['Variante', ...branches, 'Total']}
          rows={p.variants.map((v) => {
            const k = p.id + ':' + v
            return {
              key: k,
              cells: [
                owner ? (
                  <button
                    className="link"
                    onClick={() => {
                      choose(k)
                      set('move')
                    }}
                  >
                    {v}
                  </button>
                ) : (
                  v
                ),
                ...branches.map((b) => (
                  <span>
                    {stock(s, k, b)}
                    {s.settings.lots &&
                      lots(s, k, b).map((l) => (
                        <small key={l.lot}>
                          {l.lot} · {l.qty}
                        </small>
                      ))}
                  </span>
                )),
                <b>{stock(s, k)}</b>,
              ],
            }
          })}
        />
      )}
      <small>
        Mínimo {p.min} · Meta {p.target} · Recompra cada {p.days} días
      </small>
      <div className="inset stack">
        <h3>
          <ShieldCheck /> Precio protegido
        </h3>
        <Field
          label="Comparar otra tasa en Bs/$"
          type="number"
          step=".01"
          min=".01"
          value={rate || ''}
          onChange={(e) => adjust(+e.target.value)}
        />
        <p>
          {money(p.price)} equivalen a {bolivars(p.price, rate)}. El precio en dólares se mantiene.
        </p>
        {owner && rate !== s.settings.rate && (
          <Button onClick={() => dispatch({ type: 'ajustes', value: { rate } }, 'Tasa actualizada')}>
            Aplicar tasa a la empresa
          </Button>
        )}
      </div>
      {ads.map((a) => (
        <Row key={a.id} title={a.name} description={a.network}>
          <Badge>{adStatus(s, a)}</Badge>
        </Row>
      ))}
      {s.settings.recipes &&
        p.recipe?.map((l) => (
          <small key={l.sku}>
            Usa {l.qty} × {label(s, l.sku)}
          </small>
        ))}
      <h3>Movimientos</h3>
      <Movements p={p} />
      {mode === 'edit' && <Editor p={p} close={() => set('')} />}
      {mode === 'move' && <MoveForm initial={sku} close={() => set('')} />}
      {mode === 'buy' && (
        <PurchaseForm
          initial={[{ sku, qty: Math.max(1, p.target - stock(s, p.id)) }]}
          close={() => set('')}
        />
      )}
    </Modal>
  )
}
function Products({ sleeping }: { sleeping: boolean }) {
  const s = useStore(),
    phone = usePhone(),
    [show, setShow] = useState(false),
    [max, more] = useRemember('products.max', 10),
    [q, set] = useRemember('products.q', ''),
    [filter, choose] = useRemember('products.filter', ''),
    [sort, order] = useRemember('products.sort', 'Catálogo')
  const list = restock(s),
    canSee = s.role !== 'Vendedor'
  const items = s.products.filter(
    (p) =>
      (!sleeping || dormant(s, p)) &&
      matches(q, p.name, p.id, p.supplier, p.category, ...p.variants) &&
      (!filter ||
        (filter === 'Reponer'
          ? list.some((x) => x.p.id === p.id)
          : filter === 'Agotados'
            ? stock(s, p.id, s.scope) === 0
            : p.category === filter)),
  )
  if (sort === 'Precio') items.sort((a, b) => a.price - b.price)
  if (sort === 'Existencia') items.sort((a, b) => stock(s, a.id, s.scope) - stock(s, b.id, s.scope))
  function promote(p: Product) {
    const clients = scoped(s, s.clients)
      .filter((c) => c.consent && c.tastes && c.size && p.variants.some((v) => v.startsWith(c.size + ' ')))
      .map((c) => c.id)
    if (!clients.length) return notify('No hay clientes con permiso para esta selección.', true)
    const id = 'PR-' + s.seq,
      name = 'Rotar ' + p.name
    dispatch(
      [
        {
          type: 'guardar',
          collection: 'promos',
          value: {
            id,
            name,
            clients,
            control: clients.length > 1 ? clients.slice(-1) : [],
            due: s.now,
            text: '¿Te gustaría probar ' + p.name + '? Tenemos tu talla por ' + money(p.price) + '.',
          },
        },
        { type: 'solicitar', kind: 'Promoción', ref: id, title: name },
      ],
      'Promoción enviada a Por aprobar',
    )
  }
  const filters = (
    <div className="row">
      <Select aria-label="Filtrar productos" value={filter} onChange={(e) => choose(e.target.value)}>
        <option value="">Todos los productos</option>
        {['Reponer', 'Agotados', ...new Set(s.products.map((p) => p.category))].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </Select>
      <Select aria-label="Ordenar por" value={sort} onChange={(e) => order(e.target.value)}>
        <option>Catálogo</option>
        <option>Precio</option>
        <option>Existencia</option>
      </Select>
    </div>
  )
  return (
    <Card className="stack">
      {sleeping && (
        <div className="spread">
          <div>
            <h2>{money(sum(items, (p) => p.cost * stock(s, p.id, s.scope)))} sin rotar</h2>
            <small>Productos con existencia y sin ventas en los últimos 30 días.</small>
          </div>
        </div>
      )}
      <div className="spread">
        <Filter
          value={q}
          onChange={set}
          placeholder={phone ? 'Producto o código' : 'Producto, código o proveedor'}
        />
        {phone ? (
          <>
            <IconButton label="Filtrar y ordenar" onClick={() => setShow(true)}>
              <SlidersHorizontal />
              {filter && <i className="dot" />}
            </IconButton>
            {show && (
              <Modal title="Filtrar y ordenar" close={() => setShow(false)}>
                {filters}
                <Button tone="primary" onClick={() => setShow(false)}>
                  Ver {items.length} productos
                </Button>
              </Modal>
            )}
          </>
        ) : (
          filters
        )}
      </div>
      {phone ? (
        <>
          <AdaptiveList
            rows={items.slice(0, max).map((p) => {
              const n = stock(s, p.id, s.scope),
                low = list.some((x) => x.p.id === p.id)
              return {
                key: p.id,
                title: p.name,
                href: '#inventario/' + (sleeping ? 'dormido' : 'productos') + '/' + p.id,
                icon: <ProductArt p={p} size={50} />,
                description: n + ' unid. · ' + p.id,
                value: (
                  <>
                    {money(p.price)}
                    <small className={low || !n ? 'warn' : ''}>
                      {!n ? 'Agotado' : low ? 'Reponer' : 'Disponible'}
                    </small>
                  </>
                ),
                action:
                  sleeping && s.role === 'Dueño'
                    ? { label: 'Promover', onAction: () => promote(p) }
                    : undefined,
              }
            })}
          />
          {items.length > max && <Button onClick={() => more(max + 10)}>Ver más productos</Button>}
        </>
      ) : (
        <Table
          heads={[
            'Producto',
            'Existencia',
            'Precio',
            ...(canSee ? ['Costo', 'Margen'] : []),
            sleeping ? 'Acción' : 'Estado',
          ]}
          rows={items.map((p) => {
            const n = stock(s, p.id, s.scope),
              low = list.some((x) => x.p.id === p.id)
            return {
              key: p.id,
              cells: [
                <ProductName p={p} />,
                <b>{n} unid.</b>,
                <span>
                  <b>{money(p.price)}</b>
                  <small>{bolivars(p.price, s.settings.rate)}</small>
                </span>,
                ...(canSee ? [money(p.cost), margin(p)] : []),
                sleeping && s.role === 'Dueño' ? (
                  <Button onClick={() => promote(p)}>Proponer promoción</Button>
                ) : (
                  <Badge className={!n ? 'rose' : low ? 'amber' : 'mint'}>
                    {!n ? 'Agotado' : low ? 'Reponer' : 'Disponible'}
                  </Badge>
                ),
              ],
            }
          })}
        />
      )}
    </Card>
  )
}
export default function Inventory() {
  const s = useStore(),
    [, tab = 'productos', id] = useRoute(),
    [tool, set] = useState(''),
    [lines, prepare] = useState<Line[]>()
  const p = s.products.find((x) => x.id === id),
    owner = s.role === 'Dueño'
  const phone = usePhone()
  const list = restock(s),
    units = sum(s.products, (x) => stock(s, x.id, s.scope))
  const close = () => set('')
  function buy(initial?: Line[]) {
    prepare(initial)
    set('buy')
  }
  const actions = (
    <>
      {' '}
      <Button onClick={() => set('count')}>
        <ScanLine />
        Conteo de 5 minutos
      </Button>
      <Button onClick={() => set('move')}>
        <ArrowRightLeft />
        Mover
      </Button>
    </>
  )
  const seller = s.role === 'Vendedor'
  return (
    <div className="inventory">
      <Header
        title="Inventario"
        more={owner ? actions : undefined}
        subtitle={
          phone ? (
            <>
              {s.products.length} productos<small>{units} unidades</small>
            </>
          ) : (
            units +
            ' unidades · ' +
            s.products.length +
            ' productos · ' +
            (s.scope === 'Todas' ? branches.length + ' sucursales' : s.scope)
          )
        }
      >
        {owner && (
          <>
            <Button tone="primary" onClick={() => set('new')}>
              <Plus />
              Nuevo producto
            </Button>
          </>
        )}
      </Header>
      <Tabs
        items={Object.fromEntries(
          Object.entries(tabs).filter(
            ([k]) => !seller || ['inventario/productos', 'inventario/movimientos'].includes(k),
          ),
        )}
        active={'inventario/' + tab}
      />
      {tab === 'comprador' && !seller ? (
        <Buyer buy={buy} />
      ) : tab === 'compras' && !seller ? (
        <Purchases buy={() => buy()} />
      ) : tab === 'movimientos' ? (
        <Card>
          <Movements />
        </Card>
      ) : (
        <div className="stack">
          {!seller && tab !== 'dormido' && list.length > 0 && (
            <a href="#inventario/comprador" className="reorder">
              <span className="tile">
                <Boxes />
              </span>
              <span className="grow">
                <b>
                  {list.length} productos por reponer · {money(sum(list, (x) => x.total))}
                </b>
                <small>Revisa cantidades, variantes y caja disponible.</small>
              </span>
              <span className="link">
                Ver sugerencia <ArrowUpRight />
              </span>
            </a>
          )}
          <Products key={tab} sleeping={tab === 'dormido' && !seller} />
        </div>
      )}

      {tool === 'count' && <Count close={close} />}
      {tool === 'move' && <MoveForm close={close} />}
      {tool === 'new' && <Editor close={close} />}
      {tool === 'buy' && <PurchaseForm initial={lines} close={close} />}
      {p && <Detail key={p.id} p={p} close={() => back('inventario/productos')} />}
    </div>
  )
}
