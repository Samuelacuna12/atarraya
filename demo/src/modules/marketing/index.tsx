import { useState } from 'react'
import {
  ArrowRight,
  BellRing,
  Check,
  Copy,
  Gift,
  HandCoins,
  PackageCheck,
  Plus,
  RefreshCw,
  Repeat2,
  Send,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'
import {
  AdaptiveList,
  Avatar,
  Badge,
  Button,
  Card,
  ClientPicker,
  Confirm,
  Empty,
  Field,
  Filter,
  Header,
  Heading,
  IconButton,
  Metrics,
  Modal,
  OrderForm,
  PhoneFrame,
  PieceView,
  ProductArt,
  QR,
  Row,
  Select,
  SkuOptions,
  Tabs,
  back,
  balance,
  byId,
  copyText,
  credit,
  customerValue,
  date,
  day,
  dispatch,
  getState,
  go,
  label,
  library,
  matches,
  money,
  notify,
  pieceOf,
  purchaseHistory,
  setExtra,
  stamps,
  stock,
  str,
  submit,
  sum,
  total,
  usePhone,
  useRoute,
  useStore,
  variant,
} from '../../core'
import type { Client, Promo, State } from '../../core'
import {
  affiliate,
  calendar,
  canRepeat,
  clock,
  compare,
  customers,
  extraOf,
  first,
  groups,
  learned,
  leaving,
  members,
  missing,
  outcome,
  play,
  prizeOf,
  reminderText,
  sourceOf,
  waiting,
  wallet,
} from './logic'
import type { Affiliate, Group, Prize, Refill, Turn, Wish } from './logic'
import './marketing.css'

const ago = (n: number) => (n <= 0 ? 'hoy' : n === 1 ? 'ayer' : 'hace ' + n + ' días')
const daysTo = (s: State, at: number) => Math.round((at - s.now) / day)
const publicCard = (id: string) => location.origin + location.pathname + '#marketing/publico/' + id

/** Pide y aprueba en un paso: la dueña ya vio el texto exacto que sale. */
function sendNow(list: { kind: 'Recompra' | 'Promoción'; ref: string; title: string }[], message: string) {
  const missing = list.filter((x) => !waiting(getState(), x.kind, x.ref))
  if (missing.length && !dispatch(missing.map((x) => ({ type: 'solicitar', ...x })))) return false
  return !!dispatch(
    list.map((x) => ({ type: 'aprobar', id: waiting(getState(), x.kind, x.ref)!.id })),
    message,
  )
}

function Rebuy({ open }: { open?: string }) {
  const s = useStore(),
    phone = usePhone(),
    { ready, soon } = clock(s),
    [picked, pick] = useState(''),
    [all, more] = useState(false),
    [asking, ask] = useState(false),
    turn = [...ready, ...soon].find((t) => t.order === (open ?? picked)) ?? ready[0],
    value = sum(ready, (t) => t.value),
    { best } = play(s)
  const one = (t: Turn) =>
    sendNow(
      [{ kind: 'Recompra', ref: t.order, title: 'Avisar a ' + t.client.name }],
      'Aviso enviado a ' + first(t.client),
    )
  return (
    <div className="stack">
      <section className="mkt-clock">
        <div className="mkt-lead">
          <RefreshCw />
          <h2>
            {ready.length ? ready.length + ' clientes listos para volver' : 'Todos tus avisos están al día'}
          </h2>
          <p>
            {ready.length
              ? 'Ya pasó el tiempo normal de recompra. Si todos repiten son ' + money(value) + '.'
              : 'Te avisamos cuando le toque al siguiente.'}
          </p>
          {ready.length > 0 && (
            <Button tone="primary" onClick={() => ask(true)}>
              <Send />
              Avisar a los {ready.length}
            </Button>
          )}
        </div>
        <ol className="mkt-line" aria-label="Próximas recompras">
          {[0, 7, 14, 21, 28].map((from) => {
            const list = soon.filter((t) => daysTo(s, t.due) >= from && daysTo(s, t.due) < from + 7)
            return (
              <li key={from}>
                <span style={{ height: Math.max(8, Math.min(96, list.length * 16)) }} />
                <b>{list.length}</b>
                <small>{from ? 'En ' + from + ' días' : 'Esta semana'}</small>
              </li>
            )
          })}
        </ol>
      </section>
      <div className="mkt-split">
        <Card>
          <Heading title="Les toca ahora" />
          {ready.length === 0 && <Empty title="Nadie por avisar hoy" />}
          <div className="mkt-turns">
            {(all ? ready : ready.slice(0, 7)).map((t) => (
              <div key={t.order} className={!phone && turn === t ? 'on' : ''}>
                <button
                  className="mkt-person"
                  onClick={() => (phone ? go('marketing', 'recompra', t.order) : pick(t.order))}
                >
                  <Avatar name={t.client.name} />
                  <span>
                    <b>{t.client.name}</b>
                    <small>
                      {t.products.map((p) => byId(s.products, p).name).join(', ')} · compró{' '}
                      {ago(Math.round((s.now - t.last) / day))}
                    </small>
                  </span>
                </button>
                <Button onClick={() => one(t)}>
                  {waiting(s, 'Recompra', t.order) ? 'Aprobar' : 'Avisar'}
                </Button>
              </div>
            ))}
          </div>
          {ready.length > 7 && (
            <Button tone="ghost" onClick={() => more(!all)}>
              {all ? 'Ver menos' : 'Ver los ' + ready.length}
            </Button>
          )}
        </Card>
        {turn && !phone && <Repeat turn={turn} />}
      </div>
      {best && (
        <section className="mkt-play">
          <div>
            <small>La jugada de la semana</small>
            <h2>{best.title}</h2>
            <p>{best.why}</p>
            <blockquote>{best.text}</blockquote>
          </div>
          <Button
            onClick={() => {
              sessionStorage.setItem('marketing.borrador', JSON.stringify(best))
              go('marketing', 'promociones', 'nueva')
            }}
          >
            Preparar promoción
            <ArrowRight />
          </Button>
        </section>
      )}
      <Products />
      <Refills />
      {open && turn && phone && (
        <Modal title={turn.client.name} close={() => back('marketing')} routed>
          <Repeat turn={turn} />
        </Modal>
      )}
      {open && !turn && (
        <Modal title="Recompra" close={() => back('marketing')} routed>
          <Empty title="Este aviso ya se resolvió" />
        </Modal>
      )}
      {asking && (
        <Modal title={'Avisar a ' + ready.length + ' clientes'} close={() => ask(false)}>
          <p>Cada uno recibe por WhatsApp un mensaje con su propia compra. Por ejemplo:</p>
          {ready.slice(0, 2).map((t) => (
            <p className="mkt-bubble" key={t.order}>
              <b>{t.client.name}</b>
              {reminderText(s, t)}
            </p>
          ))}
          <Button
            tone="primary"
            onClick={() => {
              if (
                sendNow(
                  ready.map((t) => ({ kind: 'Recompra', ref: t.order, title: 'Avisar a ' + t.client.name })),
                  ready.length + ' avisos enviados',
                )
              )
                ask(false)
            }}
          >
            Enviar {ready.length} avisos
          </Button>
        </Modal>
      )}
    </div>
  )
}
function Repeat({ turn }: { turn: Turn }) {
  const s = useStore(),
    o = byId(s.orders, turn.order),
    can = canRepeat(s, o.id),
    due = turn.due <= s.now
  return (
    <section className="mkt-repeat">
      <div className="spread">
        <h2>{turn.client.name}</h2>
        <a className="link" href={'#crm/bandeja/' + turn.client.id}>
          Abrir chat
        </a>
      </div>
      <p className="mkt-bubble">{reminderText(s, turn)}</p>
      <div className="mkt-order">
        {o.lines.map((l) => (
          <span key={l.sku}>
            <ProductArt p={byId(s.products, l.sku.split(':')[0])} variant={variant(l.sku)} size={64} />
            <span>
              <b>{label(s, l.sku)}</b>
              <small>
                {l.qty} × {money(byId(s.products, l.sku.split(':')[0]).price)} ·{' '}
                {stock(s, l.sku) > 0 ? stock(s, l.sku) + ' disponibles' : 'agotada'}
              </small>
            </span>
          </span>
        ))}
      </div>
      <Button
        tone="primary"
        disabled={!can}
        onClick={() => {
          if (dispatch({ type: 'repetirPedido', id: o.id }, 'Pedido repetido con el precio de hoy'))
            go('ventas', 'pedidos', getState().orders[0].id)
        }}
      >
        <Repeat2 />
        {can ? 'Repetir su pedido' : 'Sin existencia para repetir'}
      </Button>
      {due && (
        <Button
          onClick={() =>
            sendNow([{ kind: 'Recompra', ref: o.id, title: 'Avisar a ' + turn.client.name }], 'Aviso enviado')
          }
        >
          <BellRing />
          Enviar aviso
        </Button>
      )}
      <small>
        Última compra {ago(Math.round((s.now - turn.last) / day))}. {due ? 'Le tocaba el ' : 'Le toca el '}
        {date(turn.due)}.
      </small>
    </section>
  )
}
function Products() {
  const s = useStore(),
    [all, more] = useState(false),
    rows = s.products
      .map((p) => ({ p, ...learned(s, p.id) }))
      .sort(
        (a, b) =>
          Math.abs((b.days ?? b.p.days) - b.p.days) - Math.abs((a.days ?? a.p.days) - a.p.days) ||
          b.cases - a.cases,
      )
  return (
    <Card>
      <Heading title="Reloj de cada producto" />
      <div className="mkt-products">
        {(all ? rows : rows.slice(0, 4)).map(({ p, cases, days }) => (
          <div key={p.id}>
            <ProductArt p={p} size={54} />
            <span className="grow">
              <b>{p.name}</b>
              <small>
                {days
                  ? 'Tus clientes vuelven a los ' + days + ' días (' + cases + ' casos)'
                  : 'Aún aprendiendo: ' + cases + (cases === 1 ? ' recompra' : ' recompras')}
              </small>
            </span>
            <label>
              Avisar a los
              <input
                type="number"
                min={5}
                max={365}
                inputMode="numeric"
                key={p.days}
                defaultValue={p.days}
                aria-label={'Días de recompra de ' + p.name}
                onBlur={(e) => {
                  const v = Math.round(+e.target.value)
                  if (v >= 5 && v <= 365 && v !== p.days)
                    dispatch(
                      { type: 'guardar', collection: 'products', value: { ...p, days: v } },
                      p.name + ': aviso a los ' + v + ' días',
                    )
                  else e.target.value = '' + p.days
                }}
              />
              días
            </label>
            {days && Math.abs(days - p.days) > 4 ? (
              <Button
                onClick={() =>
                  dispatch(
                    { type: 'guardar', collection: 'products', value: { ...p, days } },
                    p.name + ': aviso a los ' + days + ' días',
                  )
                }
              >
                Usar {days}
              </Button>
            ) : (
              <span className="mkt-fit">{days ? <Check aria-label="Ajustado" /> : ''}</span>
            )}
          </div>
        ))}
      </div>
      <Button tone="ghost" onClick={() => more(!all)}>
        {all ? 'Ver menos' : 'Ver los ' + rows.length + ' productos'}
      </Button>
    </Card>
  )
}
function Refills() {
  const s = useStore(),
    list = extraOf<Refill[]>(s, 'reposicion', []),
    [adding, add] = useState(false),
    save = (v: Refill[], m: string) => setExtra('marketing', 'reposicion', v, m)
  return (
    <Card>
      <Heading title="Mi reposición">
        <Button onClick={() => add(true)}>
          <Plus />
          Agregar
        </Button>
      </Heading>
      <p className="muted">Clientes que pidieron recibir lo mismo cada cierto tiempo.</p>
      {list.length === 0 && (
        <Empty title="Nadie la ha activado">Ofrécela a quien siempre pide lo mismo.</Empty>
      )}
      {list.map((r) => {
        const c = byId(s.clients, r.client),
          ok = stock(s, r.sku, c.branch) >= r.qty,
          left = daysTo(s, r.next)
        return (
          <Row
            key={r.id}
            title={c.name}
            description={r.qty + ' ' + label(s, r.sku) + ' · cada ' + r.every + ' días'}
            icon={<PackageCheck />}
          >
            <Badge className={ok ? '' : 'amber'}>
              {ok ? (left <= 0 ? 'Toca hoy' : 'En ' + left + ' días') : 'Falta existencia'}
            </Badge>
            <Button
              disabled={!ok}
              onClick={() => {
                if (
                  dispatch(
                    [
                      {
                        type: 'crearPedido',
                        value: {
                          client: c.id,
                          branch: c.branch,
                          seller: c.owner,
                          lines: [{ sku: r.sku, qty: r.qty }],
                          source: 'Reposición',
                        },
                      },
                      {
                        type: 'extra',
                        module: 'marketing',
                        key: 'reposicion',
                        value: list.map((x) =>
                          x.id === r.id ? { ...x, next: Math.max(s.now, r.next) + r.every * day } : x,
                        ),
                      },
                    ],
                    'Pedido preparado',
                  )
                )
                  go('ventas', 'pedidos', getState().orders[0].id)
              }}
            >
              Preparar
            </Button>
            <IconButton
              label={'Quitar reposición de ' + c.name}
              onClick={() =>
                save(
                  list.filter((x) => x !== r),
                  'Reposición quitada',
                )
              }
            >
              <Trash2 />
            </IconButton>
          </Row>
        )
      })}
      {adding && (
        <Modal title="Nueva reposición" close={() => add(false)}>
          <form
            onSubmit={submit((d) => {
              if (
                save(
                  [
                    ...list,
                    {
                      id: 'R' + Date.now(),
                      client: str(d, 'client'),
                      sku: str(d, 'sku'),
                      qty: +str(d, 'qty'),
                      every: +str(d, 'every'),
                      next: s.now + +str(d, 'every') * day,
                    },
                  ],
                  'Reposición activada',
                )
              )
                add(false)
            })}
          >
            <ClientPicker />
            <Select label="Producto" name="sku">
              <SkuOptions />
            </Select>
            <div className="grid2">
              <Field label="Cantidad" name="qty" type="number" min={1} max={50} defaultValue={1} required />
              <Field
                label="Cada cuántos días"
                name="every"
                type="number"
                min={7}
                max={365}
                defaultValue={60}
                required
              />
            </div>
            <Button type="submit" tone="primary">
              Activar
            </Button>
          </form>
        </Modal>
      )}
    </Card>
  )
}

function Promos({ id }: { id?: string }) {
  const s = useStore(),
    draft = s.promos.filter((p) => !p.sent),
    sent = s.promos.filter((p) => p.sent).sort((a, b) => b.sent! - a.sent!)
  if (id === 'nueva' || s.promos.some((p) => p.id === id && !p.sent)) return <PromoEditor key={id} id={id!} />
  return (
    <div className="stack">
      {draft.map((p) => (
        <Card key={p.id} className="mkt-promo">
          <span className="grow">
            <h3>{p.name}</h3>
            <p>{p.text}</p>
            <small>
              {p.clients.length - p.control.length} la reciben · {p.control.length} en comparación
            </small>
          </span>
          <Badge className="amber">{waiting(s, 'Promoción', p.id) ? 'Por aprobar' : 'Borrador'}</Badge>
          <a className="btn primary" href={'#marketing/promociones/' + p.id}>
            Revisar
          </a>
        </Card>
      ))}
      {sent.map((p) => {
        const r = outcome(s, p)
        return (
          <Card key={p.id} className="stack">
            <div className="spread">
              <div>
                <h2>{p.name}</h2>
                <small>
                  Enviada el {date(p.sent!)}
                  {r.open && ' · midiendo hasta el ' + date(p.sent! + 7 * day)}
                </small>
              </div>
              <a
                className="btn"
                href="#marketing/promociones/nueva"
                onClick={() =>
                  sessionStorage.setItem(
                    'marketing.borrador',
                    JSON.stringify({ name: p.name + ' 2', text: p.text, group: 'Con permiso', category: '' }),
                  )
                }
              >
                Usar de nuevo
              </a>
            </div>
            <div className="mkt-compare">
              {[
                { t: 'Recibieron el mensaje', x: r.sent },
                { t: 'Grupo de comparación', x: r.control },
              ].map(({ t, x }) => (
                <div key={t}>
                  <span>{t}</span>
                  <strong>{Math.round(x.rate * 100)} %</strong>
                  <i style={{ width: Math.max(2, x.rate * 100) + '%' }} />
                  <small>
                    {x.buyers} de {x.people} compraron en 7 días · {money(x.money)}
                  </small>
                </div>
              ))}
            </div>
            <p className="mkt-reading">{r.reading}</p>
          </Card>
        )
      })}
      {!s.promos.length && <Empty title="Aún no hay promociones" />}
    </div>
  )
}
function PromoEditor({ id }: { id: string }) {
  const s = useStore(),
    saved = s.promos.find((p) => p.id === id),
    [seed] = useState(
      () =>
        JSON.parse((id === 'nueva' && sessionStorage.getItem('marketing.borrador')) || '{}') as {
          name?: string
          text?: string
          group?: Group
          category?: string
        },
    ),
    categories = [...new Set(s.products.map((p) => p.category))],
    [name, setName] = useState(saved?.name ?? seed.name ?? ''),
    [text, write] = useState(saved?.text ?? seed.text ?? ''),
    [group, setGroup] = useState<Group | ''>(saved ? '' : (seed.group ?? 'Con permiso')),
    [category, setCategory] = useState(seed.category || categories[0]),
    [measure, setMeasure] = useState(saved ? saved.control.length > 0 : true),
    [asset, setAsset] = useState(saved?.asset ?? ''),
    [confirm, setConfirm] = useState(false),
    ids = group ? members(s, group, category).map((c) => c.id) : (saved?.clients ?? []),
    control = measure ? (group ? compare(ids) : saved!.control.length ? saved!.control : compare(ids)) : [],
    left = s.clients.filter((c) => !c.consent && !c.archived).length,
    picture = library(s, 'marketing').find((a) => a.id === asset)
  function save(): string | undefined {
    const value: Promo = {
      id: saved?.id ?? 'PR' + (s.seq + 1),
      name: name.trim(),
      text: text.trim(),
      clients: ids,
      control,
      due: saved?.due ?? s.now + day,
      asset: asset || undefined,
    }
    if (!dispatch({ type: 'guardar', collection: 'promos', value }, 'Promoción guardada')) return
    sessionStorage.removeItem('marketing.borrador')
    return value.id
  }
  return (
    <div className="mkt-split">
      <Card className="stack">
        <h2>{saved ? 'Editar promoción' : 'Nueva promoción'}</h2>
        <Field
          label="Nombre"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Semana de vestidos"
        />
        <div>
          <b>¿A quién?</b>
          <div className="mkt-groups">
            {saved && (
              <button aria-pressed={!group} onClick={() => setGroup('')}>
                Grupo guardado <small>{saved.clients.length}</small>
              </button>
            )}
            {groups.map((g) => (
              <button key={g} aria-pressed={group === g} onClick={() => setGroup(g)}>
                {g} <small>{members(s, g, category).length}</small>
              </button>
            ))}
          </div>
        </div>
        {group === 'Compraron la categoría' && (
          <Select label="Categoría" value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        )}
        <label className="field">
          Mensaje
          <textarea rows={4} maxLength={400} value={text} onChange={(e) => write(e.target.value)} />
        </label>
        <Select label="Imagen aprobada" value={asset} onChange={(e) => setAsset(e.target.value)}>
          <option value="">Sin imagen</option>
          {library(s, 'marketing').map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
        <Field
          label="Guardar un grupo de comparación para saber si funcionó"
          type="checkbox"
          checked={measure}
          onChange={(e) => setMeasure(e.target.checked)}
        />
        <p className="mkt-count">
          <Users />
          <span>
            <b>{ids.length - control.length} la reciben</b>
            <small>
              {control.length ? control.length + ' quedan en comparación. ' : ''}
              {left ? left + ' clientes sin permiso quedan fuera.' : ''}
            </small>
          </span>
        </p>
        <div className="row">
          <Button
            tone="primary"
            disabled={!name.trim() || !text.trim() || !(ids.length - control.length)}
            onClick={() => setConfirm(true)}
          >
            <Send />
            Enviar
          </Button>
          <Button
            disabled={!name.trim() || !text.trim()}
            onClick={() => {
              const x = save()
              if (x) go('marketing', 'promociones')
            }}
          >
            Guardar borrador
          </Button>
        </div>
      </Card>
      <aside className="mkt-phone">
        <PhoneFrame>
          <div className="mkt-chat">
            <header>{s.google.name}</header>
            <div>
              {picture && <PieceView piece={pieceOf(s, picture)} format={picture.format} scale={0.4} />}
              <p>{text || 'Escribe el mensaje'}</p>
            </div>
          </div>
        </PhoneFrame>
      </aside>
      {confirm && (
        <Modal title="Enviar promoción" close={() => setConfirm(false)}>
          <p className="mkt-bubble">{text}</p>
          <p>Sale por WhatsApp a {ids.length - control.length} personas que aceptaron recibir mensajes.</p>
          <Button
            tone="primary"
            onClick={() => {
              const ref = save()
              if (ref && sendNow([{ kind: 'Promoción', ref, title: 'Enviar ' + name }], 'Promoción enviada'))
                go('marketing', 'promociones')
            }}
          >
            Enviar a {ids.length - control.length}
          </Button>
          <Button
            onClick={() => {
              const ref = save()
              if (
                ref &&
                (waiting(getState(), 'Promoción', ref) ||
                  dispatch(
                    { type: 'solicitar', kind: 'Promoción', ref, title: 'Enviar ' + name },
                    'Quedó por aprobar',
                  ))
              )
                go('marketing', 'promociones')
            }}
          >
            Dejar por aprobar
          </Button>
        </Modal>
      )}
    </div>
  )
}

function StampCard({ c, prize, children }: { c: Client; prize: Prize; children?: React.ReactNode }) {
  const s = useStore(),
    n = stamps(s, c.id),
    full = Math.min(8, n)
  return (
    <div className="mkt-stamp">
      <div className="spread">
        <b>{s.google.name}</b>
        <span>{first(c)}</span>
      </div>
      <h3>
        {full >= 8
          ? '¡Tu premio está listo!'
          : full === 7
            ? 'Una compra más y ganas'
            : 'Te faltan ' + (8 - full) + ' compras'}
      </h3>
      <div className="mkt-stamps" role="img" aria-label={full + ' de 8 sellos'}>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={i < full ? 'ok' : ''}>
            {i === 7 ? <Gift /> : i < full ? <Check /> : i + 1}
          </span>
        ))}
      </div>
      <p>Premio: {prize.name}</p>
      {children}
    </div>
  )
}
const redeem = (c: Client, prize: Prize) =>
  dispatch(
    [
      { type: 'premio', id: c.id },
      ...(prize.amount
        ? [
            {
              type: 'abonarSaldo' as const,
              client: c.id,
              amount: prize.amount,
              reason: 'Premio de fidelidad',
              branch: c.branch,
              reward: true,
            },
          ]
        : []),
    ],
    'Premio entregado a ' + c.name,
  )
function Loyalty({ id }: { id?: string }) {
  const s = useStore(),
    prize = prizeOf(s),
    [q, search] = useState(''),
    [editing, edit] = useState(false),
    list = s.clients.map((c) => ({ c, n: stamps(s, c.id) })).sort((a, b) => b.n - a.n),
    c = s.clients.find((x) => x.id === id) ?? list[0].c,
    ready = list.filter((x) => x.n >= 8)
  return (
    <div className="mkt-split">
      <Card>
        <div className="spread">
          <Filter value={q} onChange={search} placeholder="Buscar cliente" />
          <Button onClick={() => edit(true)}>
            <Gift />
            {prize.name}
          </Button>
        </div>
        {ready.length > 0 && !q && (
          <p className="mkt-count">
            <Gift />
            <span>
              <b>{ready.length} con premio listo</b>
              <small>Entrégalo en su próxima visita.</small>
            </span>
          </p>
        )}
        <div className="mkt-scroll">
          {list
            .filter((x) => matches(q, x.c.name, x.c.phone))
            .map(({ c: x, n }) => (
              <button
                key={x.id}
                className={'mkt-person ' + (x.id === c.id ? 'on' : '')}
                onClick={() => go('marketing', 'tarjeta', x.id)}
              >
                <Avatar name={x.name} />
                <span>
                  <b>{x.name}</b>
                  <small>{n >= 8 ? 'Premio listo' : n + ' de 8'}</small>
                </span>
                <i className="mkt-dots" aria-hidden="true">
                  {Array.from({ length: 8 }, (_, i) => (
                    <u key={i} className={i < n ? 'ok' : ''} />
                  ))}
                </i>
              </button>
            ))}
        </div>
      </Card>
      <aside className="mkt-card-side">
        <StampCard c={c} prize={prize} />
        {stamps(s, c.id) >= 8 && (
          <Confirm tone="primary" label="Entregar premio" action={() => redeem(c, prize)}>
            Se descuentan 8 sellos de {c.name}
            {prize.amount ? ' y se abonan ' + money(prize.amount) + ' a su saldo.' : '.'}
          </Confirm>
        )}
        <div className="mkt-share">
          <QR text={publicCard(c.id)} size={130} />
          <div className="stack">
            <b>Su tarjeta, sin descargar nada</b>
            <Button
              onClick={async () =>
                (await copyText(publicCard(c.id)))
                  ? notify('Enlace copiado')
                  : notify('Tu navegador no permitió copiar.', true)
              }
            >
              <Copy />
              Copiar enlace
            </Button>
            <a className="btn" href={'#marketing/publico/' + c.id}>
              Ver como cliente
            </a>
          </div>
        </div>
        <Button
          tone="ghost"
          onClick={() => dispatch({ type: 'sumarSello', id: c.id }, 'Sello agregado a ' + first(c))}
        >
          <Plus />
          Agregar sello por compra anterior
        </Button>
      </aside>
      {editing && (
        <Modal title="Premio por 8 compras" close={() => edit(false)}>
          <form
            onSubmit={submit((d) => {
              if (
                setExtra(
                  'marketing',
                  'premio',
                  { name: str(d, 'name'), amount: Math.round((+str(d, 'amount') || 0) * 100) },
                  'Premio actualizado',
                )
              )
                edit(false)
            })}
          >
            <Field label="Lo que gana" name="name" required defaultValue={prize.name} maxLength={40} />
            <Field
              label="Saldo que se abona en $ (0 si es un regalo físico)"
              name="amount"
              type="number"
              min={0}
              step="0.01"
              defaultValue={prize.amount / 100}
            />
            <Button type="submit" tone="primary">
              Guardar premio
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}
function PublicCard({ id }: { id: string }) {
  const s = useStore(),
    c = s.clients.find((x) => x.id === id),
    last = c && purchaseHistory(s, c.id)[0],
    [done, finish] = useState(false)
  if (!c) return <Empty title="Esta tarjeta no está disponible" />
  return (
    <div className="mkt-public">
      <StampCard c={c} prize={prizeOf(s)}>
        {credit(s, c.id) > 0 && <p className="mkt-money">Tienes {money(credit(s, c.id))} de saldo</p>}
      </StampCard>
      {last && (
        <section>
          <h2>Tu última compra</h2>
          <div className="mkt-order">
            {last.lines.map((l) => (
              <span key={l.sku}>
                <ProductArt p={byId(s.products, l.sku.split(':')[0])} variant={variant(l.sku)} size={74} />
                <span>
                  <b>{byId(s.products, l.sku.split(':')[0]).name}</b>
                  <small>
                    {variant(l.sku)} · {money(byId(s.products, l.sku.split(':')[0]).price)}
                  </small>
                </span>
              </span>
            ))}
          </div>
          {done ? (
            <p className="mkt-ok" role="status">
              <Check />
              Pedido recibido. Te escribimos por WhatsApp.
            </p>
          ) : (
            <button
              className="btn primary"
              disabled={!canRepeat(s, last.id)}
              onClick={() => dispatch({ type: 'repetirPedido', id: last.id }) && finish(true)}
            >
              <Repeat2 />
              {canRepeat(s, last.id) ? 'Repetir mi pedido' : 'Agotado por ahora'}
            </button>
          )}
        </section>
      )}
    </div>
  )
}

function Wallet() {
  const s = useStore(),
    list = wallet(s),
    all = sum(list, (x) => x.amount),
    [adding, add] = useState(false)
  return (
    <div className="stack">
      <Metrics
        items={[
          {
            label: 'Saldo de tus clientes',
            value: money(all),
            hint: list.length === 1 ? 'Lo tiene un cliente' : 'Lo tienen ' + list.length + ' clientes',
          },
          { label: 'En Contable', value: money(-balance(s, 'Saldo a favor')), hint: 'Cuenta Saldo a favor' },
        ]}
      />
      <Card>
        <Heading title="Saldo a favor">
          <Button tone="primary" onClick={() => add(true)}>
            <HandCoins />
            Abonar
          </Button>
        </Heading>
        {list.map(({ c, amount }) => (
          <Row
            key={c.id}
            title={c.name}
            description={lastMove(s, c.id)}
            icon={<Avatar name={c.name} />}
            href={'#crm/bandeja/' + c.id}
          >
            <b>{money(amount)}</b>
          </Row>
        ))}
        {!list.length && <Empty title="Nadie tiene saldo" />}
      </Card>
      <Card>
        <Heading title="Movimientos" />
        {[...s.credits]
          .sort((a, b) => b.at - a.at)
          .slice(0, 12)
          .map((x) => (
            <Row
              key={x.id}
              title={byId(s.clients, x.client).name}
              description={x.reason + ' · ' + date(x.at)}
            >
              <b>{(x.amount > 0 ? '+' : '−') + money(Math.abs(x.amount))}</b>
            </Row>
          ))}
      </Card>
      {adding && (
        <Modal title="Abonar saldo" close={() => add(false)}>
          <form
            onSubmit={submit((d) => {
              const client = str(d, 'client')
              if (
                dispatch(
                  {
                    type: 'abonarSaldo',
                    client,
                    amount: Math.round(+str(d, 'amount') * 100),
                    reason: str(d, 'reason'),
                    branch: byId(s.clients, client).branch,
                    reward: str(d, 'kind') === 'regalo',
                  },
                  'Saldo abonado',
                )
              )
                add(false)
            })}
          >
            <ClientPicker />
            <Field label="Monto en $" name="amount" type="number" min="0.01" step="0.01" required />
            <Select label="¿De dónde sale?" name="kind">
              <option value="pago">El cliente entregó el dinero</option>
              <option value="regalo">Lo regala la tienda</option>
            </Select>
            <Field label="Motivo" name="reason" required defaultValue="Abono para próxima compra" />
            <Button type="submit" tone="primary">
              Abonar
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}
const lastMove = (s: State, id: string) => {
  const x = s.credits.filter((c) => c.client === id).sort((a, b) => b.at - a.at)[0]
  return x.reason + ' · ' + date(x.at)
}

function Affiliates() {
  const s = useStore(),
    list = extraOf<Affiliate[]>(s, 'afiliados', []),
    [adding, add] = useState(false),
    [selling, sell] = useState<Affiliate>()
  return (
    <div className="stack">
      <Card>
        <Heading title="Clientes que recomiendan">
          <Button tone="primary" onClick={() => add(true)}>
            <Plus />
            Agregar
          </Button>
        </Heading>
        <p className="muted">Cada quien tiene un código. Gana saldo solo cuando la venta se paga.</p>
        <div className="mkt-affiliates">
          {list.map((a) => {
            const c = byId(s.clients, a.client),
              x = affiliate(s, a)
            return (
              <article key={a.code}>
                <div className="spread">
                  <span className="row">
                    <Avatar name={c.name} />
                    <span>
                      <b>{c.name}</b>
                      <small>Gana {a.percent} % en saldo</small>
                    </span>
                  </span>
                  <code>{a.code}</code>
                </div>
                <dl>
                  <div>
                    <dt>Ventas que trajo</dt>
                    <dd>{x.orders.length}</dd>
                  </div>
                  <div>
                    <dt>Vendido</dt>
                    <dd>{money(x.money)}</dd>
                  </div>
                  <div>
                    <dt>Ya recibió</dt>
                    <dd>{money(x.earned)}</dd>
                  </div>
                </dl>
                <div className="row">
                  {x.due > 0 && (
                    <Button
                      tone="primary"
                      onClick={() =>
                        dispatch(
                          x.pending.map((o) => ({
                            type: 'abonarSaldo',
                            client: a.client,
                            amount: Math.round((total(s, o) * a.percent) / 100),
                            reason: 'Referido ' + o.id,
                            branch: o.branch,
                            reward: true,
                          })),
                          money(x.due) + ' de saldo para ' + first(c),
                        )
                      }
                    >
                      Abonar {money(x.due)}
                    </Button>
                  )}
                  <Button onClick={() => sell(a)}>Venta con su código</Button>
                  <Button
                    onClick={async () =>
                      (await copyText('Compra en ' + s.google.name + ' con mi código ' + a.code + '.'))
                        ? notify('Mensaje copiado')
                        : notify('Tu navegador no permitió copiar.', true)
                    }
                  >
                    <Copy />
                    Mensaje
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
        {!list.length && <Empty title="Todavía no hay referidos" />}
      </Card>
      {selling && <OrderForm close={() => sell(undefined)} source={sourceOf(selling.code)} />}
      {adding && (
        <Modal title="Nuevo código" close={() => add(false)}>
          <form
            onSubmit={submit((d) => {
              const code = str(d, 'code').toUpperCase().replace(/\s/g, ''),
                client = str(d, 'client')
              if (list.some((a) => a.code === code || a.client === client))
                return notify('Ese cliente o ese código ya existe.', true)
              if (
                setExtra(
                  'marketing',
                  'afiliados',
                  [...list, { client, code, percent: +str(d, 'percent') }],
                  'Código creado',
                )
              )
                add(false)
            })}
          >
            <ClientPicker />
            <Field label="Código" name="code" required minLength={4} maxLength={12} placeholder="AMIGA05" />
            <Field
              label="Porcentaje en saldo"
              name="percent"
              type="number"
              min={1}
              max={30}
              defaultValue={5}
              required
            />
            <Button type="submit" tone="primary">
              Crear código
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}

function Clients() {
  const s = useStore(),
    late = leaving(s),
    all = customers(s),
    [q, set] = useState(''),
    [writing, write] = useState<Client>(),
    top = all.slice(0, Math.ceil(all.length / 5)),
    share = Math.round(
      (sum(top, (x) => x.value) /
        Math.max(
          1,
          sum(all, (x) => x.value),
        )) *
        100,
    )
  return (
    <div className="stack">
      {late.length > 0 && (
        <section className="mkt-late">
          <h2>
            {late.length === 1
              ? 'Un buen cliente se está alejando'
              : late.length + ' clientes se están alejando'}
          </h2>
          <p>Pasaron casi el doble de su ritmo normal sin comprar.</p>
          <div>
            {late.slice(0, 4).map((x) => (
              <article key={x.c.id}>
                <b>{x.c.name}</b>
                <small>
                  Compraba cada {x.every} días. Van {x.since}.
                </small>
                <strong>{money(x.value)}</strong>
                <Button onClick={() => write(x.c)}>Escribirle</Button>
              </article>
            ))}
          </div>
        </section>
      )}
      <Card className="stack">
        <div className="spread">
          <div>
            <h2>Lo que vale cada cliente</h2>
            <small className="muted">
              {top.length} clientes hacen el {share} % de tus ventas
            </small>
          </div>
          <Filter value={q} onChange={set} placeholder="Buscar cliente" />
        </div>
        <AdaptiveList
          empty={<Empty title="Sin resultados" />}
          desktop={{
            heads: ['Cliente', 'Ha comprado', 'Compras', 'Promedio', 'Última', 'Vuelve cada', 'Sellos'],
            rows: all
              .filter((x) => matches(q, x.c.name))
              .map((x) => ({
                key: x.c.id,
                cells: [
                  <a className="link" href={'#crm/bandeja/' + x.c.id}>
                    {x.c.name}
                  </a>,
                  <b>{money(x.value)}</b>,
                  x.count,
                  money(x.average),
                  x.since === undefined ? 'Sin compras' : ago(x.since),
                  x.every ? x.every + ' días' : 'Aprendiendo',
                  <a className="link" href={'#marketing/tarjeta/' + x.c.id}>
                    {stamps(s, x.c.id) >= 8 ? 'Premio listo' : stamps(s, x.c.id) + ' de 8'}
                  </a>,
                ],
              })),
          }}
          rows={all
            .filter((x) => matches(q, x.c.name))
            .map((x) => ({
              key: x.c.id,
              title: x.c.name,
              description:
                x.count + ' compras · ' + (x.since === undefined ? 'sin compras' : 'última ' + ago(x.since)),
              value: money(x.value),
              href: '#marketing/tarjeta/' + x.c.id,
            }))}
        />
      </Card>
      {writing && (
        <Modal title={'Escribir a ' + writing.name} close={() => write(undefined)}>
          <form
            onSubmit={submit((d) => {
              if (
                dispatch(
                  {
                    type: 'mensaje',
                    value: {
                      client: writing.id,
                      kind: 'Respuesta',
                      channel: 'WhatsApp',
                      text: str(d, 'text'),
                    },
                  },
                  'Mensaje enviado a ' + first(writing),
                )
              )
                write(undefined)
            })}
          >
            <label className="field">
              Mensaje
              <textarea
                name="text"
                rows={4}
                required
                defaultValue={
                  'Hola, ' +
                  first(writing) +
                  '. Hace días que no te vemos. Llegaron piezas en tu talla ' +
                  (writing.size || 'de siempre') +
                  '. ¿Te mando fotos?'
                }
              />
            </label>
            <small className="muted">Te ha comprado {money(customerValue(s, writing.id))}.</small>
            <Button type="submit" tone="primary">
              <Send />
              Enviar
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}

function Calendar() {
  const s = useStore(),
    list = calendar(s),
    next = list[0]
  const prepare = (d: (typeof list)[number]) => {
    sessionStorage.setItem(
      'marketing.borrador',
      JSON.stringify({ name: d.name, text: d.text, group: 'Con permiso', category: '' }),
    )
    go('marketing', 'promociones', 'nueva')
  }
  const show = (at: number, o: Intl.DateTimeFormatOptions) =>
    new Date(at).toLocaleDateString('es-VE', { timeZone: 'UTC', ...o })
  return (
    <div className="stack">
      <section className="mkt-next">
        <strong className={next.left ? '' : 'now'}>{next.left || 'Hoy'}</strong>
        <div>
          <small>
            {next.left
              ? next.left === 1
                ? 'día para'
                : 'días para'
              : show(next.at, { day: 'numeric', month: 'long' })}
          </small>
          <h2>{next.name}</h2>
          <p>{next.sell}</p>
        </div>
        <Button onClick={() => prepare(next)}>
          Preparar promoción
          <ArrowRight />
        </Button>
      </section>
      <div className="mkt-dates">
        {list.slice(1).map((d) => (
          <article key={d.name + d.at}>
            <time>
              <b>{show(d.at, { day: 'numeric' })}</b>
              {show(d.at, { month: 'short', year: 'numeric' })}
            </time>
            <div className="grow">
              <h3>{d.name}</h3>
              <p>{d.sell}</p>
              <small className={d.prepare <= 7 ? 'warn' : ''}>
                {d.prepare <= 0 ? 'Prepárala esta semana' : 'Empieza a prepararla en ' + d.prepare + ' días'}
              </small>
            </div>
            <Button onClick={() => prepare(d)}>Preparar</Button>
          </article>
        ))}
      </div>
    </div>
  )
}

function Missing() {
  const s = useStore(),
    { sizes, wishes } = missing(s),
    all = extraOf<Wish[]>(s, 'buscados', []),
    [adding, add] = useState(false)
  return (
    <div className="two">
      <Card>
        <Heading title="Tallas que esperan" />
        {sizes.map((x) => (
          <Row
            key={x.sku}
            title={label(s, x.sku)}
            description={x.list.map((w) => byId(s.clients, w.client).name).join(', ')}
          >
            {x.back ? (
              <Button
                tone="primary"
                onClick={() =>
                  dispatch(
                    x.list.slice(0, stock(s, x.sku)).map((w) => ({ type: 'avisarEspera', id: w.id })),
                    'Avisamos que ya llegó',
                  )
                }
              >
                Avisar que llegó
              </Button>
            ) : (
              <a className="btn" href={'#inventario/comprar'}>
                Reponer
              </a>
            )}
          </Row>
        ))}
        {!sizes.length && <Empty title="Nadie espera una talla" />}
      </Card>
      <Card>
        <Heading title="Lo que piden y no vendes">
          <Button onClick={() => add(true)}>
            <Plus />
            Anotar
          </Button>
        </Heading>
        {wishes.map((l, i) => (
          <div className="mkt-wish" key={l[0].text}>
            <strong>{l.length}</strong>
            <span className="grow">
              <b>{l[0].text}</b>
              <small>{l.map((w) => first(byId(s.clients, w.client))).join(', ')}</small>
              {i === 0 && l.length > 2 && <Badge>Vale la pena probar</Badge>}
            </span>
            <IconButton
              label={'Quitar ' + l[0].text}
              onClick={() =>
                setExtra(
                  'marketing',
                  'buscados',
                  all.filter((w) => !l.includes(w)),
                  'Pedido quitado',
                )
              }
            >
              <Trash2 />
            </IconButton>
          </div>
        ))}
        {!wishes.length && <Empty title="Sin pedidos anotados" />}
      </Card>
      {adding && (
        <Modal title="Anotar lo que pidieron" close={() => add(false)}>
          <form
            onSubmit={submit((d) => {
              if (
                setExtra(
                  'marketing',
                  'buscados',
                  [{ client: str(d, 'client'), text: str(d, 'text'), at: s.now }, ...all],
                  'Anotado',
                )
              )
                add(false)
            })}
          >
            <Field label="¿Qué buscaba?" name="text" required maxLength={60} list="buscados" />
            <datalist id="buscados">
              {wishes.map((l) => (
                <option key={l[0].text} value={l[0].text} />
              ))}
            </datalist>
            <ClientPicker />
            <Button type="submit" tone="primary">
              Anotar
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default function Marketing() {
  const s = useStore(),
    route = useRoute(),
    phone = usePhone(),
    tab = route[1] ?? 'recompra',
    known = ['promociones', 'tarjeta', 'saldo', 'referidos', 'clientes', 'calendario', 'faltantes'].includes(
      tab,
    )
  if (tab === 'publico') return <PublicCard id={route[2]} />
  return (
    <div className="mkt">
      <Header
        title="Marketing"
        subtitle={phone ? clock(s).ready.length + ' por avisar' : 'Que quien ya te compró vuelva'}
      >
        <Button
          tone="primary"
          onClick={() => {
            sessionStorage.removeItem('marketing.borrador')
            go('marketing', 'promociones', 'nueva')
          }}
        >
          <Sparkles />
          Nueva promoción
        </Button>
      </Header>
      <Tabs
        active={known ? 'marketing/' + tab : 'marketing'}
        items={{
          marketing: 'Recompra',
          'marketing/promociones': 'Promociones',
          'marketing/tarjeta': 'Tarjeta',
          'marketing/saldo': 'Saldo',
          'marketing/referidos': 'Referidos',
          'marketing/clientes': 'Clientes',
          'marketing/calendario': 'Calendario',
          'marketing/faltantes': 'Lo que piden',
        }}
      />
      {tab === 'promociones' ? (
        <Promos id={route[2]} />
      ) : tab === 'tarjeta' ? (
        <Loyalty id={route[2]} />
      ) : tab === 'saldo' ? (
        <Wallet />
      ) : tab === 'referidos' ? (
        <Affiliates />
      ) : tab === 'clientes' ? (
        <Clients />
      ) : tab === 'calendario' ? (
        <Calendar />
      ) : tab === 'faltantes' ? (
        <Missing />
      ) : (
        <Rebuy open={tab === 'recompra' ? route[2] : undefined} />
      )}
    </div>
  )
}
