import { deadline, inbox } from '../../core'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  CalendarPlus,
  CheckCheck,
  Clock3,
  Mic,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  UserRound,
  Wallet,
  ArrowRightLeft,
  ShieldCheck,
  StickyNote,
  MessagesSquare,
  Camera,
} from 'lucide-react'
import {
  useStore,
  useRoute,
  dispatch,
  go,
  Header,
  Tabs,
  Card,
  Row,
  Avatar,
  Button,
  IconButton,
  Badge,
  Empty,
  Field,
  Filter,
  Select,
  Table,
  Modal,
  OrderForm,
  submit,
  str,
  notify,
  byId,
  matches,
  day,
  hour,
  dateKey,
  short,
  localInput,
  fromInput,
  scoped,
  within,
  branches,
  stock,
  stamps,
  credit,
  customerValue,
  variant,
  money,
  total,
  bolivars,
  receiptStatus,
} from '../../core'
import type { Task, Client, Branch, Channel, Message, Action } from '../../core'
import {
  AIPrice,
  SwipeActions,
  Steps,
  replaceRoute,
  back,
  useRemember,
  AdaptiveList,
  usePhone,
} from '../../core'
import { Archive, ArchiveRestore, SlidersHorizontal } from 'lucide-react'
import './crm.css'
import audioFile from './mensaje.m4a'

const kinds = ['Cita', 'Promesa', 'Reclamo', 'Tarea'] as const
const tabs = { 'crm/bandeja': 'Bandeja', 'crm/clientes': 'Clientes', 'crm/agenda': 'Agenda' }
function TaskEditor({ task, c, close }: { task?: Task; c: Client; close: () => void }) {
  const s = useStore()
  return (
    <Modal title={task ? 'Editar actividad' : 'Agendar actividad'} close={close}>
      <form
        onSubmit={submit((d) => {
          const value = {
            client: str(d, 'client'),
            kind: str(d, 'kind') as Task['kind'],
            title: str(d, 'title'),
            due: fromInput(str(d, 'due')),
            owner: str(d, 'owner'),
          }
          if (
            dispatch(
              task
                ? { type: 'guardar', collection: 'tasks', value: { ...task, ...value } }
                : { type: 'crearTarea', value },
              'Actividad guardada',
            )
          )
            close()
        })}
      >
        <Select label="Tipo" name="kind" defaultValue={task?.kind}>
          {kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </Select>
        <Field
          label="Detalle"
          required
          name="title"
          defaultValue={task?.title}
          placeholder="Reservar la camisa de lino"
        />
        <Select label="Cliente" name="client" defaultValue={task?.client ?? c.id}>
          {s.clients.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </Select>
        <Select label="Responsable" name="owner" defaultValue={task?.owner ?? c.owner}>
          {s.people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Field
          label="Vencimiento en Valencia"
          name="due"
          type="datetime-local"
          required
          defaultValue={localInput(task?.due ?? s.now + day)}
        />
        <Button type="submit" tone="primary">
          Guardar actividad
        </Button>
      </form>
    </Modal>
  )
}
function EditClient({ c, close, routed }: { c?: Client; routed?: boolean; close: () => void }) {
  const s = useStore()
  function save(d: FormData) {
    const id = c?.id ?? 'C-' + s.seq,
      owner = str(d, 'owner'),
      branch = str(d, 'branch') as Branch,
      phone = str(d, 'phone'),
      instagram = str(d, 'ig')
    if (phone && !/^\+?[\d ()-]{7,22}$/.test(phone))
      return notify('Revisa el teléfono. Usa entre 7 y 22 caracteres.', true)
    const client: Client = {
      id,
      name: str(d, 'name'),
      owner,
      branch,
      phone,
      instagram,
      interest: str(d, 'product'),
      archived: c?.archived,
      unread: c?.unread ?? false,
      origin: c?.origin ?? (phone ? 'WhatsApp' : 'Instagram'),
      consent: d.has('allow'),
      size: str(d, 'size'),
      tastes: str(d, 'tastes'),
      tags: [
        ...new Set(
          str(d, 'tags')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        ),
      ],
    }
    const actions: Action[] = [{ type: 'guardar', collection: 'clients', value: client }]
    if (c && c.owner !== owner)
      actions.push({
        type: 'mensaje',
        value: {
          kind: 'Nota',
          client: id,
          channel: 'WhatsApp',
          text: 'Traspaso a ' + byId(s.people, owner).name + '. ' + str(d, 'transfer'),
        },
      })
    if (!within(s.scope, branch)) actions.push({ type: 'vista', scope: branch })
    if (dispatch(actions, 'Ficha guardada')) {
      if (!routed) close()
      ;(routed ? replaceRoute : go)('crm', 'bandeja', id)
    }
  }
  return (
    <Modal title={c ? 'Editar memoria' : 'Nuevo cliente'} close={close} wide routed={routed}>
      <form onSubmit={submit(save)}>
        <Steps phoneOnly labels={['Contacto', 'Preferencias', 'Responsable']}>
          <>
            <Field label="Nombre" name="name" required maxLength={75} defaultValue={c?.name} />
            <div className="grid2">
              <Field label="WhatsApp" type="tel" name="phone" defaultValue={c?.phone} />
              <Field label="Instagram" name="ig" defaultValue={c?.instagram} />
            </div>
            <small>Los dos canales comparten la misma historia. Completa al menos uno.</small>
          </>
          <>
            <div className="grid2">
              <Field label="Talla" name="size" defaultValue={c?.size} />
              <Field label="Gustos" name="tastes" defaultValue={c?.tastes} />
              <Select
                name="branch"
                label="Sucursal"
                defaultValue={c?.branch ?? (s.scope === 'Todas' ? branches[0] : s.scope)}
              >
                {branches.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </Select>
              <Select label="Producto de interés" name="product" defaultValue={c?.interest}>
                {s.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <Field label="Etiquetas separadas por comas" name="tags" defaultValue={c?.tags.join(', ')} />
          </>
          <>
            <Select label="Asignar o traspasar a" name="owner" defaultValue={c?.owner ?? 'U2'}>
              {s.people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            {c && <Field label="Nota de traspaso" name="transfer" />}
            <Field
              label="Acepta mensajes y promociones"
              name="allow"
              type="checkbox"
              defaultChecked={c?.consent}
            />
            <Button tone="primary" type="submit">
              Guardar ficha
            </Button>
          </>
        </Steps>
      </form>
    </Modal>
  )
}
function Agenda({ client, edit }: { client?: string; edit: (t: Task) => void }) {
  const s = useStore(),
    [, , ref] = useRoute(),
    [filter, set] = useState('Abiertas'),
    [q, write] = useState('')
  const tasks = s.tasks
    .filter(
      (t) =>
        (!client || client === t.client) &&
        (!t.client || within(s.scope, byId(s.clients, t.client).branch)) &&
        matches(q, t.title, t.client ? byId(s.clients, t.client).name : '') &&
        (filter === 'Resueltas' ? t.done : !t.done && (filter === 'Abiertas' || t.kind === filter)),
    )
    .sort((a, b) => Number(b.id === ref) - Number(a.id === ref) || a.due - b.due)
  return (
    <>
      <div className="spread">
        <h3>Agenda</h3>
        {!client && <Filter value={q} onChange={write} placeholder="Buscar actividad" />}
        <Select value={filter} aria-label="Filtrar actividades" onChange={(e) => set(e.target.value)}>
          {['Abiertas', ...kinds, 'Resueltas'].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </Select>
      </div>
      {!tasks.length && <small>No hay actividades con este filtro.</small>}
      {tasks.map((t) => (
        <div key={t.id} className={t.id === ref ? 'crm-task chosen' : 'crm-task'}>
          <span className="row">
            <Badge className={t.due < s.now && !t.done ? 'rose' : 'amber'}>{t.kind}</Badge>
            <small>{deadline(s, t)}</small>
          </span>
          <strong>{t.title}</strong>
          <small>
            {short(t.due)} · {byId(s.people, t.owner).name}
          </small>
          {!client && t.client && (
            <a className="link" href={'#crm/bandeja/' + t.client}>
              {byId(s.clients, t.client!).name}
            </a>
          )}
          <div className="row">
            <Button tone="ghost" onClick={() => edit(t)}>
              Editar
            </Button>
            <Button
              tone="ghost"
              onClick={() =>
                dispatch(
                  { type: 'guardar', collection: 'tasks', value: { ...t, done: !t.done } },
                  t.done ? 'Actividad reabierta' : 'Actividad resuelta',
                )
              }
            >
              {t.done ? 'Reabrir' : 'Resolver'}
            </Button>
          </div>
        </div>
      ))}
    </>
  )
}
function Memory({ c, open, edit }: { c: Client; open: () => void; edit: (t: Task) => void }) {
  const s = useStore(),
    history = s.orders.filter((o) => o.client === c.id)
  return (
    <div className="memory stack">
      <div className="spread">
        <h3>Memoria del cliente</h3>
        <Button tone="ghost" onClick={open}>
          Editar
        </Button>
      </div>
      <div className="row">
        {c.tags.map((t) => (
          <Badge key={t}>{t}</Badge>
        ))}
      </div>
      <div>
        <b>{c.name}</b>
        <small>{c.phone}</small>
        <small>{c.instagram}</small>
      </div>
      <div className="stack">
        <small>Atiende · {byId(s.people, c.owner).name}</small>
        <strong>
          Talla {c.size || 'sin registrar'} · {c.tastes || 'Sin preferencias'}
        </strong>
        <Button onClick={open}>
          <ArrowRightLeft />
          Traspasar o etiquetar
        </Button>
        <Field
          type="checkbox"
          label="Permiso de contacto"
          checked={c.consent}
          onChange={(e) =>
            dispatch(
              { type: 'consentimiento', id: c.id, allow: e.target.checked },
              e.target.checked ? 'Permiso registrado' : 'Se retiró de los envíos pendientes',
            )
          }
        />
      </div>
      <Agenda client={c.id} edit={edit} />
      <div>
        <h3>Historial · {stamps(s, c.id)} sellos</h3>
        <small>
          Compras {money(customerValue(s, c.id))} · Saldo {money(credit(s, c.id))}
        </small>
        {history.map((o) => (
          <Row
            key={o.id}
            href={'#ventas/pedidos/' + o.id}
            title={o.id + ' · ' + money(total(s, o))}
            description={o.stage + ' · ' + short(o.at)}
          />
        ))}
        {!history.length && <small>Sin pedidos registrados.</small>}
      </div>
    </div>
  )
}
type Tool = 'client' | 'edit' | 'task' | 'order' | 'charge' | 'memory' | 'receipt' | 'audio'
function Conversation({ c, open }: { c: Client; open: (t: Tool) => void }) {
  const s = useStore(),
    messages = s.messages.filter((m) => m.client === c.id)
  const [channel, choose] = useState<Channel>(
      c.phone && c.instagram ? (messages[0]?.channel ?? 'WhatsApp') : c.phone ? 'WhatsApp' : 'Instagram',
    ),
    [text, write] = useState(''),
    [note, toggle] = useState(false)
  const thread = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight
  }, [messages.length])
  const p = byId(s.products, c.interest),
    skus = p.variants.map((v) => p.id + ':' + v).filter((k) => !c.size || variant(k).startsWith(c.size + ' '))
  const n = skus.reduce((v, k) => v + stock(s, k, s.scope), 0)
  const reply =
    '¡Hola, ' +
    c.name.split(' ')[0] +
    '! ' +
    p.name +
    (c.size ? ' en talla ' + c.size : '') +
    ' cuesta ' +
    money(p.price) +
    ' (' +
    bolivars(p.price, s.settings.rate) +
    '). ' +
    (n ? 'Tenemos ' + n + ' unidades disponibles. ¿Te aparto una?' : 'Se agotó. ¿Te aviso cuando llegue?')
  function send() {
    if (
      dispatch(
        {
          type: 'mensaje',
          value: { kind: note ? 'Nota' : 'Respuesta', client: c.id, channel, text: text.trim() },
        },
        note ? 'Nota interna guardada' : 'Mensaje enviado',
      )
    ) {
      write('')
      toggle(false)
    }
  }
  return (
    <section className="conversation">
      <div className="chat-bar">
        <button onClick={() => back('crm/bandeja')} className="back" aria-label="Volver a la bandeja">
          <ArrowLeft />
        </button>
        <Avatar name={c.name} />
        <span className="grow">
          <strong>{c.name}</strong>
          <small>{c.branch}</small>
        </span>
        <Select
          aria-label="Canal de respuesta"
          value={channel}
          onChange={(e) => choose(e.target.value as Channel)}
        >
          {c.phone && <option>WhatsApp</option>}
          {c.instagram && <option>Instagram</option>}
        </Select>
        <IconButton label="Memoria del cliente" onClick={() => open('memory')}>
          <UserRound />
        </IconButton>
      </div>
      <div className="quick row">
        <Button tone="ghost" onClick={() => open('order')}>
          <ShoppingBag />
          Pedido
        </Button>
        <Button tone="ghost" onClick={() => open('charge')}>
          <Wallet />
          Cobrar
        </Button>
        <Button tone="ghost" onClick={() => open('task')}>
          <CalendarPlus />
          Agendar
        </Button>
        <Button tone="ghost" onClick={() => open('receipt')}>
          <ShieldCheck />
          Verificar
        </Button>
      </div>
      <div tabIndex={0} className="thread" ref={thread} role="log" aria-label="Conversación">
        {[...messages].reverse().map((m) => (
          <div key={m.id} className={'bubble ' + m.kind}>
            <small>
              {m.kind === 'Nota'
                ? 'Nota interna'
                : m.kind === 'Audio'
                  ? 'Resumen del audio'
                  : m.channel + ' · ' + m.kind}{' '}
              · {dateKey(m.at) === dateKey(s.now) ? hour(m.at) : short(m.at)}
            </small>
            {m.kind === 'Audio' && <audio src={audioFile} controls preload="none" aria-label="Audio" />}
            {m.text}
            {m.reference && (
              <p>
                <b>{m.reference}</b> · {receiptStatus(s, m.reference, c.id)}
              </p>
            )}
          </div>
        ))}
        {!messages.length && (
          <Empty title="Empieza la conversación">Escribe un mensaje o agrega una nota interna.</Empty>
        )}
      </div>
      <div className="compose stack">
        {c.consent ? (
          <button
            className="copilot"
            onClick={() => {
              toggle(false)
              write(reply)
            }}
          >
            <Sparkles />
            <span>
              <b>Copiloto · Usar respuesta</b>
              <small>
                {p.name} · {money(p.price)} · {n} disponibles {c.size && 'en ' + c.size}
              </small>
            </span>
          </button>
        ) : (
          <small>Sin permiso para enviar mensajes. Puedes dejar notas internas.</small>
        )}
        {c.consent && <AIPrice />}
        <form className="row" onSubmit={submit(send)}>
          <IconButton aria-pressed={note} label="Nota interna" onClick={() => toggle(!note)}>
            <StickyNote />
          </IconButton>
          <IconButton label="Audio con resumen" onClick={() => open('audio')}>
            <Mic />
          </IconButton>
          <input
            className="grow"
            aria-label="Mensaje"
            placeholder={note ? 'Nota interna' : 'Escribe un mensaje'}
            value={text}
            onChange={(e) => write(e.target.value)}
            required
          />
          <Button type="submit" tone="primary" aria-label={note ? 'Guardar nota' : 'Enviar mensaje'}>
            <Send />
          </Button>
        </form>
      </div>
    </section>
  )
}
function Special({ c, tool, close }: { c: Client; tool: Tool; close: () => void }) {
  const s = useStore(),
    [ref, set] = useState(''),
    audio = tool === 'audio',
    [summary, change] = useState(
      'Confirma que pasará por ' + c.branch + ' a probarse la talla ' + c.size + '.',
    )
  function add(kind: Message['kind'], text: string) {
    if (
      dispatch(
        {
          type: 'mensaje',
          value: {
            client: c.id,
            channel: c.phone ? 'WhatsApp' : 'Instagram',
            text,
            kind,
            reference: audio ? undefined : ref.trim(),
          },
        },
        'Registrado en la conversación',
      )
    )
      close()
  }
  return (
    <Modal title={audio ? 'Audio con resumen' : 'Verificar comprobante'} close={close}>
      {audio ? (
        <>
          <p>
            Audio · «Hola, voy a pasar por la tienda a probarme la talla que vimos. Gracias por guardármela».
          </p>
          <audio src={audioFile} controls aria-label="Reproducir audio" />
          <AIPrice />
          <label className="field">
            Resumen editable
            <textarea rows={3} value={summary} onChange={(e) => change(e.target.value)} />
          </label>
          <Button tone="primary" onClick={() => add('Audio', summary)}>
            Guardar audio y resumen
          </Button>
        </>
      ) : (
        <>
          <Field label="Referencia del comprobante" value={ref} onChange={(e) => set(e.target.value)} />
          <Button
            onClick={() =>
              set(
                s.payments.find((x) => !x.void && x.reference && byId(s.orders, x.order).client !== c.id)
                  ?.reference ?? '',
              )
            }
          >
            Probar referencia duplicada
          </Button>
          {ref && (
            <>
              <p role="status">{receiptStatus(s, ref, c.id)}</p>
              <Button onClick={() => add('Comprobante', 'Comprobante recibido')}>Registrar revisión</Button>
            </>
          )}
        </>
      )}
    </Modal>
  )
}
export default function CRM() {
  const s = useStore(),
    [, tab = 'bandeja', id] = useRoute(),
    phone = usePhone(),
    [filterOpen, filtersOpen] = useState(false),
    [q, set] = useRemember('crm.q.' + s.role, ''),
    [filter, choose] = useRemember('crm.filter.' + s.role, 'Todos'),
    [tool, open] = useState<Tool>(),
    [task, select] = useState<Task>()
  const clients = scoped(s, s.clients),
    list = inbox(s, tab, q, filter),
    recent = (c: Client) => s.messages.find((m) => m.client === c.id)
  const c = clients.find((c) => c.id === id) ?? list[0] ?? clients[0] ?? s.clients[0]
  useEffect(() => {
    if (id === c.id && c.unread && tab === 'bandeja') dispatch({ type: 'abrirChat', id })
  }, [id, c.id, tab])
  const close = () => {
    if (tab === 'nuevo') back('crm')
    open(undefined)
    select(undefined)
  }
  const edit = (t: Task) => {
    select(t)
    open('task')
  }
  const memory = <Memory c={c} open={() => open('edit')} edit={edit} />
  const selectFilter = (
    <Select aria-label="Filtrar conversaciones" value={filter} onChange={(e) => choose(e.target.value)}>
      {['Todos', 'Sin leer', 'WhatsApp', 'Instagram', 'Archivados'].map((k) => (
        <option key={k}>{k}</option>
      ))}
    </Select>
  )
  const filters = (
    <>
      <Filter value={q} onChange={set} placeholder="Buscar cliente o etiqueta" />
      {phone ? (
        <>
          <IconButton label={'Filtrar · ' + filter} onClick={() => filtersOpen(true)}>
            <SlidersHorizontal />
            {filter !== 'Todos' && <i className="dot" />}
          </IconButton>
          {filterOpen && (
            <Modal title="Conversaciones" close={() => filtersOpen(false)}>
              {selectFilter}
              <Button tone="primary" onClick={() => filtersOpen(false)}>
                Ver resultados
              </Button>
            </Modal>
          )}
        </>
      ) : (
        selectFilter
      )}
    </>
  )
  return (
    <div className="crm">
      <Header
        title="CRM"
        subtitle={
          phone ? clients.filter((c) => c.unread && !c.archived).length + ' sin leer' : 'WhatsApp e Instagram'
        }
      >
        <Button tone="primary" onClick={() => open(tab === 'agenda' ? 'task' : 'client')}>
          <Plus />
          {tab === 'agenda' ? 'Nueva actividad' : 'Nuevo cliente'}
        </Button>
      </Header>
      <Tabs items={tabs} active={'crm/' + (tab === 'nuevo' ? 'bandeja' : tab)} />
      {tab === 'agenda' ? (
        <Card className="stack">
          <Agenda edit={edit} />
        </Card>
      ) : tab === 'clientes' ? (
        <Card>
          <div className="row">{filters}</div>
          {phone ? (
            <AdaptiveList
              rows={list.map((x) => ({
                key: x.id,
                title: x.name,
                description: x.phone || x.instagram,
                value: x.size,
                href: '#crm/bandeja/' + x.id,
                icon: <Avatar name={x.name} />,
              }))}
            />
          ) : (
            <Table
              heads={['Cliente', 'Contacto', 'Responsable', 'Talla', 'Permiso']}
              rows={list.map((x) => ({
                key: x.id,
                cells: [
                  <a className="link" href={'#crm/bandeja/' + x.id}>
                    {x.name}
                  </a>,
                  <div>
                    {x.phone}
                    <small>{x.instagram}</small>
                  </div>,
                  byId(s.people, x.owner).name,
                  x.size,
                  <Badge>{x.consent ? 'Sí' : 'No'}</Badge>,
                ],
              }))}
            />
          )}
        </Card>
      ) : (
        <div className={'inbox ' + (id && id === c.id ? 'selected' : '')}>
          <div className="threads">
            <div className="stack">{filters}</div>
            {list.map((x) => {
              const last = recent(x)
              return (
                <SwipeActions
                  key={x.id}
                  label={x.archived ? 'Desarchivar' : 'Archivar'}
                  icon={x.archived ? <ArchiveRestore /> : <Archive />}
                  onAction={() =>
                    dispatch(
                      { type: 'archivar', id: x.id, archived: !x.archived },
                      x.archived ? 'Chat restaurado' : 'Chat archivado',
                    )
                  }
                >
                  <a
                    href={'#crm/bandeja/' + x.id}
                    aria-current={x.id === c.id && (!phone || id === c.id) ? 'page' : undefined}
                    onClick={() => {
                      if (x.unread) {
                        if (filter === 'Sin leer') choose('Todos')
                        dispatch({ type: 'abrirChat', id: x.id })
                      }
                    }}
                  >
                    <Avatar name={x.name} />
                    <div className="grow">
                      <div className="spread">
                        <b>{x.name}</b>
                        {x.unread && <i className="dot" />}
                      </div>
                      <small>{last?.text ?? 'Nueva conversación'}</small>
                      <span className="row">
                        {last?.channel === 'Instagram' ? <Camera /> : <MessagesSquare />}
                        {last?.channel ?? x.origin} · {last && hour(last.at)}
                        {x.unread ? <Clock3 /> : <CheckCheck />}
                      </span>
                    </div>
                  </a>
                </SwipeActions>
              )
            })}
            {!list.length && <Empty />}
          </div>
          {list.length > 0 || id === c.id ? (
            <>
              <Conversation key={c.id} c={c} open={open} />
              <div className="side-memory">{memory}</div>
            </>
          ) : (
            <Empty title="Sin conversaciones" />
          )}
        </div>
      )}
      {(tool === 'edit' || tool === 'client' || tab === 'nuevo') && (
        <EditClient routed={tab === 'nuevo'} c={tool === 'edit' ? c : undefined} close={close} />
      )}
      {tool === 'task' && <TaskEditor c={c} task={task} close={close} />}
      {(tool === 'charge' || tool === 'order') && (
        <OrderForm customer={c.id} source="CRM" charge={tool === 'charge'} close={close} />
      )}
      {tool === 'memory' && (
        <Modal title="Ficha" close={close}>
          {memory}
        </Modal>
      )}
      {(tool === 'receipt' || tool === 'audio') && <Special c={c} tool={tool} close={close} />}
    </div>
  )
}
