import { useState } from 'react'
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  Check,
  CircleAlert,
  GripVertical,
  HeartHandshake,
  Pencil,
  PiggyBank,
  Plus,
  Shuffle,
  Trophy,
  X,
} from 'lucide-react'
import {
  AIPrice,
  Avatar,
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Filter,
  Header,
  Heading,
  IconButton,
  Meter,
  Modal,
  PrintDocument,
  Row,
  Segment,
  Select,
  Tabs,
  back,
  bolivars,
  branches,
  byId,
  cents,
  date,
  day,
  dispatch,
  exportCSV,
  extra,
  fromInput,
  go,
  localInput,
  matches,
  money,
  payrollLines,
  payrollTotal,
  setExtra,
  short,
  str,
  submit,
  sum,
  usePhone,
  useRemember,
  useRoute,
  useStore,
} from '../../core'
import type { Action, Branch, Payroll, Person, State, Task } from '../../core'
import {
  active,
  audit,
  capacity,
  cover,
  current,
  daysText,
  gaps,
  goal,
  hire,
  hours,
  laneOf,
  lanes,
  live,
  load,
  monthProgress,
  reads,
  savings,
  schedule,
  score,
  sells,
  settle,
  span,
  tips,
  weekdays,
} from './logic'
import type { Guide, Lane, Shift, Tip } from './logic'
import './equipo.css'

const monthName = (key: string) =>
  date(Date.parse(key + '-15T12:00:00-04:00'), { month: 'long', year: 'numeric' })
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
type Praise = { person: string; text: string; at: number }

function Ring({ value, size = 64 }: { value: number | null; size?: number }) {
  return (
    <span
      className="eq-ring"
      style={{ width: size, height: size, ['--n' as string]: (value ?? 0) + '%', fontSize: size * 0.32 }}
      role="img"
      aria-label={value === null ? 'Sin puntaje' : 'Puntaje ' + value + ' de 100'}
    >
      <b>{value ?? '–'}</b>
    </span>
  )
}

const tipIcon = { mover: Shuffle, apoyar: HeartHandshake, turno: CalendarClock, reconocer: Award }
function accept(s: State, t: Tip) {
  if (t.kind === 'mover')
    return dispatch(
      t.tasks.map((x) => ({ type: 'guardar', collection: 'tasks', value: { ...x, owner: t.to.id } })),
      t.tasks.length + (t.tasks.length > 1 ? ' tareas para ' : ' tarea para ') + t.to.name,
    )
  if (t.kind === 'turno') return setExtra('equipo', 'horarios', t.value, 'Turno actualizado')
  if (t.kind === 'reconocer')
    return dispatch(
      [
        {
          type: 'extra',
          module: 'equipo',
          key: 'reconocimientos',
          value: [
            { person: t.person.id, text: t.text, at: s.now },
            ...extra<Praise[]>(s, 'equipo', 'reconocimientos', []),
          ],
        },
        {
          type: 'extra',
          module: 'equipo',
          key: 'descartadas',
          value: [...extra<string[]>(s, 'equipo', 'descartadas', []), t.key],
        },
      ],
      'Reconocimiento para ' + t.person.name,
    )
  return dispatch(
    {
      type: 'crearTarea',
      value: {
        title: 'Acompañar a ' + t.person.name.split(' ')[0] + ' en sus cotizaciones',
        owner: t.helper.id,
        kind: 'Tarea',
        due: s.now + day,
      },
    },
    'Apoyo agendado para mañana',
  )
}
function Boss({ praise }: { praise: () => void }) {
  const s = useStore(),
    list = tips(s),
    sellers = s.people.filter((p) => sells(p) && p.goal),
    amount = sum(sellers, (p) => goal(s, p).amount),
    target = sum(sellers, (p) => p.goal),
    honors = extra<Praise[]>(s, 'equipo', 'reconocimientos', [])
  return (
    <div className="two">
      <section className="eq-boss">
        <div className="eq-boss-title">
          <img src="../img/marino-chat.webp" alt="" />
          <div>
            <h2>{list.length ? list.length + ' ideas para tu equipo' : 'Tu equipo está en equilibrio'}</h2>
            <p>El jefe de equipo reparte y sugiere. Tú decides, y nunca sanciona a nadie.</p>
          </div>
        </div>
        {list.map((t) => {
          const Icon = tipIcon[t.kind]
          return (
            <article className="eq-tip" key={t.key}>
              <span className="tile">
                <Icon />
              </span>
              <div className="grow">
                <h3>{t.title}</h3>
                <p>{t.why}</p>
                {t.kind === 'mover' && t.tasks.length > 1 && (
                  <details>
                    <summary>Ver las tareas</summary>
                    <ul>
                      {t.tasks.map((x) => (
                        <li key={x.id}>{x.title}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
              <Button tone="primary" onClick={() => accept(s, t)}>
                {t.action}
              </Button>
              <IconButton
                label="Descartar idea"
                onClick={() =>
                  setExtra(
                    'equipo',
                    'descartadas',
                    [...extra<string[]>(s, 'equipo', 'descartadas', []), t.key],
                    'Idea descartada',
                  )
                }
              >
                <X />
              </IconButton>
            </article>
          )
        })}
        {!list.length && (
          <div className="eq-calm">
            <Check />
            Nadie tiene más de {capacity} pendientes y todos los horarios están cubiertos.
          </div>
        )}
        <AIPrice />
      </section>
      <div className="stack">
        <Card>
          <Heading title="Carga de hoy">
            <a className="link" href="#equipo/tareas">
              Ver tareas
            </a>
          </Heading>
          {[...s.people]
            .map((p) => ({ p, l: load(s, p.id) }))
            .sort((a, b) => b.l.total - a.l.total)
            .map(({ p, l }) => (
              <a className="eq-load" key={p.id} href={'#equipo/personas/' + p.id}>
                <span>{p.name}</span>
                <span className="eq-dots" aria-label={l.total + ' pendientes'}>
                  {Array.from({ length: Math.max(capacity, l.total) }, (_, i) => (
                    <i key={i} className={i < l.total ? (i >= capacity ? 'over' : 'full') : ''} />
                  ))}
                </span>
                <b className={l.total > capacity ? 'warn' : ''}>{l.total}</b>
              </a>
            ))}
          <small className="eq-note">
            Suma tareas abiertas y chats sin responder. Más de {capacity} es sobrecarga.
          </small>
        </Card>
        <Card>
          <Heading title={'Meta de ' + date(s.now, { month: 'long' })} />
          <div className="spread">
            <strong className="eq-total">{money(amount)}</strong>
            <span className="muted">de {money(target)}</span>
          </div>
          <Meter value={amount} max={target} label="Meta del equipo" />
          {sellers.map((p) => {
            const g = goal(s, p)
            return (
              <div className="eq-goal" key={p.id}>
                <div className="spread">
                  <b>{p.name}</b>
                  <span>{g.percent} %</span>
                </div>
                <Meter value={g.amount} max={p.goal} label={'Meta de ' + p.name} />
                <small>
                  {g.missing
                    ? 'Faltan ' + money(g.missing) + ', unos ' + money(g.daily) + ' por día'
                    : 'Meta alcanzada'}
                </small>
              </div>
            )
          })}
        </Card>
        <Card>
          <Heading title="Reconocimientos">
            <Button onClick={praise}>
              <Plus />
              Reconocer
            </Button>
          </Heading>
          {honors.slice(0, 4).map((h, i) => (
            <Row
              key={h.person + h.at + i}
              icon={
                <span className="tile eq-medal">
                  <Trophy />
                </span>
              }
              title={byId(s.people, h.person).name}
              description={h.text + ' · ' + date(h.at)}
            />
          ))}
        </Card>
      </div>
    </div>
  )
}
function PraiseForm({ close, person }: { close: () => void; person?: string }) {
  const s = useStore()
  return (
    <Modal title="Reconocer a alguien" close={close}>
      <form
        onSubmit={submit((d) => {
          const value = [
            { person: str(d, 'person'), text: str(d, 'text'), at: s.now },
            ...extra<Praise[]>(s, 'equipo', 'reconocimientos', []),
          ]
          if (setExtra('equipo', 'reconocimientos', value, 'Reconocimiento publicado')) close()
        })}
      >
        <Select label="Persona" name="person" defaultValue={person ?? s.people[2].id}>
          {s.people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Field
          label="¿Qué hizo bien?"
          name="text"
          required
          maxLength={90}
          placeholder="Resolvió un cambio difícil"
        />
        <Button type="submit" tone="primary">
          Publicar
        </Button>
      </form>
    </Modal>
  )
}

function PersonForm({ person, close }: { person?: Person; close: () => void }) {
  const s = useStore()
  return (
    <Modal title={person ? 'Editar ficha' : 'Nueva persona'} close={close}>
      <form
        onSubmit={submit((d) => {
          const value: Person = {
            id: person?.id ?? 'U' + s.seq + s.people.length,
            name: str(d, 'name'),
            job: str(d, 'job'),
            branch: str(d, 'branch') as Branch,
            salary: cents(str(d, 'salary')),
            goal: cents(str(d, 'goal') || 0),
            shift: person?.shift ?? str(d, 'shift'),
            bonus: person?.bonus ?? 0,
            deduction: person?.deduction ?? 0,
          }
          const open = current(s),
            actions: Action[] = [{ type: 'guardar', collection: 'people', value }]
          if (!person && open)
            actions.push({
              type: 'guardar',
              collection: 'payrolls',
              value: { ...open, people: [...open.people, value.id] },
            })
          if (dispatch(actions, person ? 'Ficha actualizada' : value.name + ' ya está en el equipo')) {
            close()
            if (!person) go('equipo', 'personas', value.id)
          }
        })}
      >
        <Field label="Nombre" name="name" required defaultValue={person?.name} autoComplete="off" />
        <div className="grid2">
          <Field label="Cargo" name="job" required list="cargos" defaultValue={person?.job} />
          <datalist id="cargos">
            {[
              'Vendedora',
              'Vendedor',
              'Encargada',
              'Encargado',
              'Contador',
              'Contadora',
              'Diseñadora',
              'Diseñador',
            ].map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
          <Select label="Sucursal" name="branch" defaultValue={person?.branch}>
            {branches.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </Select>
          <Field
            label="Salario mensual en USD"
            name="salary"
            type="number"
            min="0"
            step=".01"
            required
            defaultValue={person ? person.salary / 100 : ''}
          />
          <Field
            label="Meta de venta al mes"
            name="goal"
            type="number"
            min="0"
            step=".01"
            defaultValue={person ? person.goal / 100 : ''}
          />
        </div>
        {!person && (
          <Select label="Turno" name="shift">
            <option>09:00 – 17:00</option>
            <option>11:00 – 19:00</option>
          </Select>
        )}
        <Button type="submit" tone="primary">
          Guardar
        </Button>
      </form>
    </Modal>
  )
}
function People({ add }: { add: () => void }) {
  const s = useStore(),
    [q, set] = useState(''),
    [branch, choose] = useState('Todas')
  const list = s.people.filter(
    (p) => matches(q, p.name, p.job) && (branch === 'Todas' || p.branch === branch),
  )
  return (
    <div className="stack">
      <div className="row eq-find">
        <Filter value={q} onChange={set} placeholder="Nombre o cargo" />
        <Select aria-label="Sucursal" value={branch} onChange={(e) => choose(e.target.value)}>
          <option>Todas</option>
          {branches.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </Select>
      </div>
      <div className="eq-people">
        {list.map((p) => {
          const l = load(s, p.id),
            r = score(s, p),
            today = schedule(s, p)[(new Date(s.now - 4 * 3600000).getUTCDay() + 6) % 7]
          return (
            <a key={p.id} className="eq-person" href={'#equipo/personas/' + p.id}>
              <div className="spread">
                <Avatar name={p.name} />
                <Ring value={r.value} size={54} />
              </div>
              <h3>{p.name}</h3>
              <span className="muted">
                {p.job} · {p.branch}
              </span>
              <div className="eq-person-foot">
                <span>
                  <small>Hoy</small>
                  {span(today)}
                </span>
                <span>
                  <small>Pendientes</small>
                  <b className={l.total > capacity ? 'warn' : ''}>{l.total}</b>
                </span>
                {sells(p) && (
                  <span>
                    <small>Este mes</small>
                    {money(goal(s, p).amount)}
                  </span>
                )}
              </div>
            </a>
          )
        })}
        {s.role === 'Dueño' && (
          <button className="eq-person eq-add" onClick={add}>
            <Plus />
            Sumar a alguien
          </button>
        )}
      </div>
      {!list.length && <Empty />}
    </div>
  )
}
function Progress({ p }: { p: Person }) {
  const s = useStore(),
    r = score(s, p),
    g = goal(s, p),
    l = load(s, p.id),
    m = monthProgress(s),
    commission = sum(s.commissions, (c) => (c.person === p.id && !c.payroll ? c.amount : 0)),
    honors = extra<Praise[]>(s, 'equipo', 'reconocimientos', []).filter((x) => x.person === p.id)
  return (
    <div className="stack">
      <section className="eq-hero">
        <Ring value={r.value} size={116} />
        <div className="grow">
          <h2>
            {r.value === null
              ? 'Aún no hay datos para medir'
              : r.value >= 85
                ? 'Va muy bien'
                : r.value >= 65
                  ? 'Va bien, con espacio para crecer'
                  : 'Necesita apoyo'}
          </h2>
          <p>
            {/dueñ/i.test(p.job)
              ? 'Quien dirige no lleva puntaje, salvo por sus propias tareas.'
              : 'El puntaje de ' + p.job.toLowerCase() + ' mide solo lo que depende de su cargo.'}
          </p>
        </div>
      </section>
      <Card>
        <Heading title="Cómo se calcula" />
        {r.parts.map((x) => (
          <a className="eq-part" key={x.label} href={x.href}>
            <span>
              <b>{x.label}</b>
              <small>{x.why}</small>
            </span>
            <Meter value={x.value} label={x.label} />
            <span className="eq-part-n">
              <b>{x.value}</b>
              <small>Pesa {Math.round((x.weight * 100) / r.weight)} %</small>
            </span>
          </a>
        ))}
        {!r.parts.length && <p className="muted">Asigna una tarea o una meta para empezar.</p>}
      </Card>
      {sells(p) && p.goal > 0 && (
        <Card className="stack">
          <div className="spread">
            <h2>Meta del mes</h2>
            <span className="muted">
              Día {m.day} de {m.days}
            </span>
          </div>
          <div className="spread">
            <strong className="eq-total">{money(g.amount)}</strong>
            <span>de {money(p.goal)}</span>
          </div>
          <Meter value={g.amount} max={p.goal} label="Meta" />
          <p className="muted">
            {g.missing
              ? 'Con ' +
                money(g.daily) +
                ' por día llega a la meta. A este ritmo cerraría en ' +
                money(g.projected) +
                '.'
              : 'Meta alcanzada. Todo lo que venga suma.'}
          </p>
          <div className="spread eq-earned">
            <span>Comisión ganada y por cobrar</span>
            <b>{money(commission)}</b>
          </div>
        </Card>
      )}
      <Card>
        <Heading title={l.tasks.length ? l.tasks.length + ' tareas abiertas' : 'Sin tareas abiertas'} />
        {l.tasks.slice(0, 6).map((t) => (
          <Row
            key={t.id}
            title={t.title}
            description={
              <span className={t.due < s.now ? 'warn' : ''}>
                {(t.due < s.now ? 'Venció ' : '') + short(t.due)}
              </span>
            }
          >
            <Button
              onClick={() =>
                dispatch(
                  { type: 'guardar', collection: 'tasks', value: { ...t, done: true } },
                  'Tarea cumplida',
                )
              }
            >
              <Check />
              Hecha
            </Button>
          </Row>
        ))}
      </Card>
      {honors.length > 0 && (
        <Card>
          <Heading title="Reconocimientos" />
          {honors.map((h, i) => (
            <Row
              key={i}
              icon={
                <span className="tile eq-medal">
                  <Trophy />
                </span>
              }
              title={h.text}
              description={date(h.at)}
            />
          ))}
        </Card>
      )}
    </div>
  )
}
function PersonSheet({ p }: { p: Person }) {
  const s = useStore(),
    [editing, edit] = useState(false),
    [praising, praise] = useState(false)
  return (
    <Modal title={p.name} side routed close={() => back('equipo/personas')}>
      <div className="row">
        <Badge>{p.job}</Badge>
        <Badge className="gray">{p.branch}</Badge>
        {s.role === 'Dueño' && <Badge className="gray">{money(p.salary)} al mes</Badge>}
      </div>
      {s.role === 'Dueño' && (
        <div className="row">
          <Button onClick={() => edit(true)}>
            <Pencil />
            Editar ficha
          </Button>
          <Button onClick={() => praise(true)}>
            <Award />
            Reconocer
          </Button>
        </div>
      )}
      <Progress p={p} />
      {editing && <PersonForm person={p} close={() => edit(false)} />}
      {praising && <PraiseForm person={p.id} close={() => praise(false)} />}
    </Modal>
  )
}

function TaskForm({ task, close }: { task?: Task; close: () => void }) {
  const s = useStore()
  return (
    <Modal title={task ? 'Editar tarea' : 'Nueva tarea'} close={close}>
      <form
        onSubmit={submit((d) => {
          const value = {
            title: str(d, 'title'),
            owner: str(d, 'owner'),
            due: fromInput(str(d, 'due')),
            kind: task?.kind ?? ('Tarea' as const),
            client: str(d, 'client') || undefined,
          }
          if (
            dispatch(
              task
                ? { type: 'guardar', collection: 'tasks', value: { ...task, ...value } }
                : { type: 'crearTarea', value },
              task ? 'Tarea actualizada' : 'Tarea creada',
            )
          )
            close()
        })}
      >
        <Field label="Tarea" name="title" required defaultValue={task?.title} />
        <Select label="Para" name="owner" defaultValue={task?.owner ?? s.people[2].id}>
          {s.people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {load(s, p.id).total} pendientes
            </option>
          ))}
        </Select>
        <Field
          label="Vence"
          name="due"
          type="datetime-local"
          required
          defaultValue={localInput(task?.due ?? s.now + day)}
        />
        <Select label="Cliente (opcional)" name="client" defaultValue={task?.client ?? ''}>
          <option value="">Ninguno</option>
          {s.clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Button type="submit" tone="primary">
          Guardar tarea
        </Button>
      </form>
    </Modal>
  )
}
function moveTask(s: State, t: Task, lane: Lane) {
  const rest = active(s).filter((x) => x !== t.id),
    actions: Action[] = []
  if (t.done !== (lane === 'Hecho'))
    actions.push({ type: 'guardar', collection: 'tasks', value: { ...t, done: lane === 'Hecho' } })
  actions.push({
    type: 'extra',
    module: 'equipo',
    key: 'encurso',
    value: lane === 'En curso' ? [...rest, t.id] : rest,
  })
  dispatch(actions, lane === 'Hecho' ? 'Tarea cumplida' : lane)
}
function Board() {
  const s = useStore(),
    phone = usePhone(),
    [who, choose] = useRemember('equipo.quien', 'Todos'),
    [lane, show] = useRemember<Lane>('equipo.columna', 'Por hacer'),
    [over, hover] = useState<Lane>(),
    [editing, edit] = useState<string>()
  const list = s.tasks.filter((t) => who === 'Todos' || t.owner === who).sort((a, b) => a.due - b.due),
    of = (l: Lane) => list.filter((t) => laneOf(s, t) === l)
  return (
    <div className="stack">
      <div className="row">
        <Select aria-label="Persona" value={who} onChange={(e) => choose(e.target.value)}>
          <option value="Todos">Todo el equipo</option>
          {s.people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        {phone && (
          <Segment
            label="Columna"
            value={lane}
            onChange={show}
            options={lanes.map((l) => [l, l + ' ' + of(l).length] as const)}
          />
        )}
      </div>
      <div className="eq-board">
        {lanes
          .filter((l) => !phone || l === lane)
          .map((l) => (
            <section
              key={l}
              className={over === l ? 'eq-lane over' : 'eq-lane'}
              onDragOver={(e) => {
                e.preventDefault()
                hover(l)
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) hover(undefined)
              }}
              onDrop={(e) => {
                e.preventDefault()
                hover(undefined)
                const t = s.tasks.find((x) => x.id === e.dataTransfer.getData('text'))
                if (t && laneOf(s, t) !== l) moveTask(s, t, l)
              }}
            >
              {!phone && (
                <h3>
                  {l} <span>{of(l).length}</span>
                </h3>
              )}
              {of(l)
                .slice(0, 30)
                .map((t) => {
                  const owner = byId(s.people, t.owner),
                    late = !t.done && t.due < s.now
                  return (
                    <article
                      key={t.id}
                      className={'eq-task ' + (late ? 'late' : '')}
                      draggable={!phone}
                      onDragStart={(e) => e.dataTransfer.setData('text', t.id)}
                    >
                      <button className="eq-task-title" onClick={() => edit(t.id)}>
                        {!phone && <GripVertical />}
                        <b>{t.title}</b>
                      </button>
                      {t.client && (
                        <a className="link" href={'#crm/bandeja/' + t.client}>
                          {byId(s.clients, t.client).name}
                        </a>
                      )}
                      <div className="eq-task-foot">
                        <Avatar name={owner.name} />
                        <span className={'grow ' + (late ? 'warn' : 'muted')}>
                          {late ? 'Venció ' : ''}
                          {short(t.due)}
                        </span>
                        <select
                          aria-label={'Estado de ' + t.title}
                          value={l}
                          onChange={(e) => moveTask(s, t, e.target.value as Lane)}
                        >
                          {lanes.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </div>
                    </article>
                  )
                })}
              {!of(l).length && (
                <p className="eq-none">{l === 'Hecho' ? 'Nada cerrado todavía' : 'Sin tareas'}</p>
              )}
            </section>
          ))}
      </div>
      {editing && <TaskForm task={byId(s.tasks, editing)} close={() => edit(undefined)} />}
    </div>
  )
}

function Hours() {
  const s = useStore(),
    owner = s.role === 'Dueño',
    phone = usePhone(),
    today = (new Date(s.now - 4 * 3600000).getUTCDay() + 6) % 7,
    [d, choose] = useState(today),
    [cell, edit] = useState<{ p: Person; d: number }>(),
    [rest, setRest] = useState(false),
    open = gaps(s)
  const days = phone ? [d] : weekdays.map((_, i) => i)
  return (
    <div className="stack">
      {open.map((g) => {
        const c = cover(s, g)
        return (
          <div className="eq-gap" key={g.branch + g.from + g.to + g.days}>
            <CircleAlert />
            <span className="grow">
              <b>
                {g.branch} queda sin nadie de {g.from} a {g.to}
              </b>
              <small>{daysText(g.days)}</small>
            </span>
            {c && owner && (
              <Button onClick={() => setExtra('equipo', 'horarios', c.value, 'Turno actualizado')}>
                {c.person.name.split(' ')[0]} de {span(c.shift)}
              </Button>
            )}
          </div>
        )
      })}
      {!open.length && (
        <div className="eq-gap ok">
          <Check />
          <b>Las dos sucursales están cubiertas de lunes a sábado, de 9 a 19</b>
        </div>
      )}
      {phone && (
        <Segment
          label="Día"
          value={String(d)}
          onChange={(v) => choose(+v)}
          options={weekdays.map((w, i) => [String(i), w] as const)}
        />
      )}
      <Card className="eq-hours">
        {!phone && (
          <div className="eq-week">
            <span />
            {weekdays.map((w, i) => (
              <b key={w} className={i === today ? 'eq-today' : ''}>
                {w}
              </b>
            ))}
          </div>
        )}
        {branches.map((b) => (
          <div key={b}>
            <h3>{b}</h3>
            {s.people
              .filter((p) => p.branch === b)
              .map((p) => (
                <div className="eq-week" key={p.id}>
                  <span>
                    <b>{p.name}</b>
                    <small>{p.job}</small>
                  </span>
                  {days.map((i) => {
                    const h = hours(schedule(s, p)[i])
                    return (
                      <button
                        key={i}
                        className={'eq-shift ' + (h ? '' : 'free')}
                        disabled={!owner}
                        aria-label={p.name + ', ' + weekdays[i] + ', ' + span(schedule(s, p)[i])}
                        onClick={() => {
                          setRest(!h)
                          edit({ p, d: i })
                        }}
                      >
                        {h && (
                          <i
                            style={{
                              left: ((h[0] - 7) / 15) * 100 + '%',
                              width: ((h[1] - h[0]) / 15) * 100 + '%',
                            }}
                          />
                        )}
                        <span>{span(schedule(s, p)[i])}</span>
                      </button>
                    )
                  })}
                </div>
              ))}
          </div>
        ))}
      </Card>
      {cell && (
        <Modal title={cell.p.name + ' · ' + weekdays[cell.d]} close={() => edit(undefined)}>
          <form
            onSubmit={submit((data) => {
              const a = +str(data, 'from'),
                b = +str(data, 'to'),
                value = (rest ? '' : `${a}-${b}`) as Shift,
                all = data.get('all') === 'on',
                next = schedule(s, cell.p).map((x, i) => (i === cell.d || (all && i < 6) ? value : x))
              if (
                setExtra(
                  'equipo',
                  'horarios',
                  { ...extra<Record<string, Shift[]>>(s, 'equipo', 'horarios', {}), [cell.p.id]: next },
                  'Horario guardado',
                )
              )
                edit(undefined)
            })}
          >
            <Field
              label="Día libre"
              type="checkbox"
              checked={rest}
              onChange={(e) => setRest(e.target.checked)}
            />
            {!rest && (
              <div className="grid2">
                <Field
                  label="Entra"
                  name="from"
                  type="number"
                  min="6"
                  max="20"
                  required
                  defaultValue={hours(schedule(s, cell.p)[cell.d])?.[0] ?? 9}
                />
                <Field
                  label="Sale"
                  name="to"
                  type="number"
                  min="7"
                  max="22"
                  required
                  defaultValue={hours(schedule(s, cell.p)[cell.d])?.[1] ?? 17}
                  onInput={(e) => e.currentTarget.setCustomValidity('')}
                  onBlur={(e) => {
                    const from = e.currentTarget.form!.elements.namedItem('from') as HTMLInputElement
                    e.currentTarget.setCustomValidity(
                      +e.currentTarget.value > +from.value ? '' : 'La salida va después de la entrada.',
                    )
                  }}
                />
              </div>
            )}
            <Field label="Aplicar de lunes a sábado" type="checkbox" name="all" />
            <Button type="submit" tone="primary">
              Guardar horario
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}

function Slip({ pay, person, close }: { pay: Payroll; person: string; close: () => void }) {
  const s = useStore(),
    p = byId(s.people, person),
    l = payrollLines(s, pay).find((x) => x.person === person)!,
    sales = s.commissions.filter(
      (c) => c.person === person && (pay.paidAt ? c.payroll === pay.id : !c.payroll),
    )
  return (
    <Modal title={'Recibo de ' + p.name} close={close} wide>
      <PrintDocument>
        <div className="spread">
          <div>
            <h2>{s.google.name}</h2>
            <small>Recibo de pago</small>
          </div>
          <b className="eq-cap">{cap(monthName(pay.period))}</b>
        </div>
        <div className="spread eq-slip-name">
          <span>
            <b>{p.name}</b>
            <small>
              {p.job} · {p.branch}
            </small>
          </span>
          <span>
            <small>Recibe</small>
            <strong className="eq-total">{money(l.total)}</strong>
            <small>{bolivars(l.total, s.settings.rate)}</small>
          </span>
        </div>
        <dl className="eq-slip">
          <div>
            <dt>
              Salario<small>El acordado en su ficha</small>
            </dt>
            <dd>{money(l.base)}</dd>
          </div>
          {l.commission > 0 && (
            <div>
              <dt>
                Comisiones
                <small>
                  {s.settings.commission} % de {sales.length} ventas cobradas
                </small>
              </dt>
              <dd>{money(l.commission)}</dd>
            </div>
          )}
          {l.bonus > 0 && (
            <div>
              <dt>
                Bono<small>Reconocimiento del periodo</small>
              </dt>
              <dd>{money(l.bonus)}</dd>
            </div>
          )}
          {l.deductions > 0 && (
            <div>
              <dt>
                Descuentos<small>Adelantos y ventas devueltas</small>
              </dt>
              <dd>{money(-l.deductions)}</dd>
            </div>
          )}
          <div className="eq-slip-total">
            <dt>Total a recibir</dt>
            <dd>{money(l.total)}</dd>
          </div>
        </dl>
      </PrintDocument>
      {sales.length > 0 && (
        <details>
          <summary>Ver las {sales.length} ventas que suman la comisión</summary>
          {sales.map((c) => (
            <Row key={c.order} title={c.order} href={'#ventas/pedidos/' + c.order}>
              <span>{money(c.amount)}</span>
            </Row>
          ))}
        </details>
      )}
    </Modal>
  )
}
function PayrollView({ id }: { id?: string }) {
  const s = useStore(),
    owner = s.role === 'Dueño',
    pay =
      s.payrolls.find((p) => p.id === id) ??
      current(s) ??
      [...s.payrolls].sort((a, b) => b.period.localeCompare(a.period))[0],
    [slip, view] = useState<string>(),
    [editing, edit] = useState<string>()
  const lines = payrollLines(s, pay),
    checks = audit(s, pay),
    amount = payrollTotal(s, pay),
    request = s.approvals.find((a) => a.kind === 'Nómina' && a.ref === pay.id && a.status === 'Pendiente'),
    bad = checks.some((c) => !c.ok && c.stop),
    save = savings(s),
    person = editing ? byId(s.people, editing) : undefined
  const next = (() => {
    const last = [...s.payrolls]
        .map((p) => p.period)
        .sort()
        .at(-1)!,
      [y, m] = last.split('-').map(Number)
    return m === 12 ? y + 1 + '-01' : y + '-' + String(m + 1).padStart(2, '0')
  })()
  return (
    <div className="two">
      <div className="stack">
        <Card className="stack">
          <div className="spread">
            <div>
              <span className="muted eq-cap">{cap(monthName(pay.period))}</span>
              <strong className="eq-pay">{money(amount)}</strong>
              <small>
                {bolivars(amount, s.settings.rate)} · {lines.length} personas
              </small>
            </div>
            {pay.paidAt ? (
              <Badge>Pagada el {date(pay.paidAt)}</Badge>
            ) : request ? (
              <Badge className="amber">Por aprobar</Badge>
            ) : (
              <Badge className="gray">En preparación</Badge>
            )}
          </div>
          <div className="eq-pays">
            {lines.map((l) => {
              const p = byId(s.people, l.person)
              return (
                <div className="eq-payline" key={l.person}>
                  <Avatar name={p.name} />
                  <button className="grow" onClick={() => view(l.person)}>
                    <b>{p.name}</b>
                    <small>
                      Salario {money(l.base)}
                      {l.commission > 0 && ' · Comisión ' + money(l.commission)}
                      {l.bonus > 0 && ' · Bono ' + money(l.bonus)}
                      {l.deductions > 0 && ' · Descuento ' + money(l.deductions)}
                    </small>
                  </button>
                  <strong>{money(l.total)}</strong>
                  {!pay.paidAt && owner && (
                    <IconButton label={'Ajustar pago de ' + p.name} onClick={() => edit(l.person)}>
                      <Pencil />
                    </IconButton>
                  )}
                </div>
              )
            })}
          </div>
          <div className="row">
            {!pay.paidAt &&
              (request && owner ? (
                <Button
                  tone="primary"
                  disabled={bad}
                  onClick={() =>
                    dispatch({ type: 'aprobar', id: request.id }, 'Nómina pagada y registrada en Contable')
                  }
                >
                  <Check />
                  Aprobar y pagar {money(amount)}
                </Button>
              ) : request ? (
                <span className="muted">Falta la aprobación de la dueña.</span>
              ) : (
                <Button
                  tone="primary"
                  disabled={bad}
                  onClick={() =>
                    dispatch(
                      { type: 'solicitar', kind: 'Nómina', ref: pay.id, title: 'Autorizar la nómina' },
                      'Enviada a aprobación',
                    )
                  }
                >
                  Enviar a aprobación
                </Button>
              ))}
            {pay.paidAt && (
              <a className="btn" href="#contable/diario">
                Ver el asiento
                <ArrowRight />
              </a>
            )}
            <Button
              onClick={() =>
                exportCSV('nomina-' + pay.period, [
                  ['Persona', 'Cargo', 'Salario', 'Comisión', 'Bono', 'Descuentos', 'Total USD'],
                  ...lines.map((l) => {
                    const p = byId(s.people, l.person)
                    return [
                      p.name,
                      p.job,
                      l.base / 100,
                      l.commission / 100,
                      l.bonus / 100,
                      l.deductions / 100,
                      l.total / 100,
                    ]
                  }),
                ])
              }
            >
              Exportar CSV
            </Button>
            {pay.paidAt && !current(s) && (
              <Button
                tone="primary"
                onClick={() => {
                  const value = { id: 'N-' + next, period: next, people: s.people.map((p) => p.id) }
                  if (
                    dispatch(
                      { type: 'guardar', collection: 'payrolls', value },
                      'Nómina de ' + monthName(next) + ' preparada',
                    )
                  )
                    go('equipo', 'nomina', value.id)
                }}
              >
                Preparar {monthName(next)}
              </Button>
            )}
          </div>
        </Card>
        <Card>
          <Heading title="Periodos" />
          {[...s.payrolls]
            .sort((a, b) => b.period.localeCompare(a.period))
            .map((p) => (
              <Row
                key={p.id}
                title={cap(monthName(p.period))}
                description={p.paidAt ? 'Pagada el ' + date(p.paidAt) : 'Abierta'}
                href={'#equipo/nomina/' + p.id}
              >
                <b>{money(payrollTotal(s, p))}</b>
              </Row>
            ))}
        </Card>
      </div>
      <div className="stack">
        {!pay.paidAt && (
          <section className="eq-audit">
            <h2>Auditor antes de pagar</h2>
            {checks.map((c) => (
              <div key={c.title} className={c.ok ? '' : c.stop ? 'stop' : 'look'}>
                {c.ok ? <Check /> : <CircleAlert />}
                <span>
                  <b>{c.title}</b>
                  <small>{c.why}</small>
                </span>
              </div>
            ))}
          </section>
        )}
        <Card className="stack">
          <div className="spread">
            <div>
              <h2>Ahorro para utilidades</h2>
              <p className="muted">{s.settings.benefits} % de los salarios de cada mes</p>
            </div>
            <span className="tile">
              <PiggyBank />
            </span>
          </div>
          <strong className="eq-total">{money(save.total)}</strong>
          {save.set.map((x) => (
            <div className="spread" key={x.period}>
              <span className="eq-cap">{cap(monthName(x.period))}</span>
              <b>{money(x.amount)}</b>
            </div>
          ))}
          {save.open.length ? (
            <Button
              disabled={!owner}
              onClick={() =>
                setExtra('equipo', 'ahorro', [...save.set, ...save.open], 'Ahorro apartado del dinero libre')
              }
            >
              Apartar {money(sum(save.open, (x) => x.amount))} de {save.open.length}{' '}
              {save.open.length > 1 ? 'meses' : 'mes'}
            </Button>
          ) : (
            <small>Al día con los meses pagados.</small>
          )}
          <small>Lo apartado se resta del dinero libre que ves en Contable.</small>
        </Card>
      </div>
      {slip && <Slip pay={pay} person={slip} close={() => view(undefined)} />}
      {person && (
        <Modal title={'Pago de ' + person.name} close={() => edit(undefined)}>
          <form
            onSubmit={submit((d) => {
              if (
                dispatch(
                  {
                    type: 'guardar',
                    collection: 'people',
                    value: {
                      ...person,
                      salary: cents(str(d, 'salary')),
                      bonus: cents(str(d, 'bonus') || 0),
                      deduction: cents(str(d, 'deduction') || 0),
                    },
                  },
                  'Pago ajustado',
                )
              )
                edit(undefined)
            })}
          >
            <Field
              label="Salario en USD"
              name="salary"
              type="number"
              step=".01"
              min="0"
              required
              defaultValue={person.salary / 100}
            />
            <div className="grid2">
              <Field
                label="Bono"
                name="bonus"
                type="number"
                step=".01"
                min="0"
                defaultValue={person.bonus / 100}
              />
              <Field
                label="Descuento"
                name="deduction"
                type="number"
                step=".01"
                min="0"
                defaultValue={person.deduction / 100}
              />
            </div>
            <p>Las comisiones salen solas de sus ventas cobradas.</p>
            <Button type="submit" tone="primary">
              Guardar pago
            </Button>
          </form>
          {pay.people.length > 1 && (
            <Button
              tone="ghost"
              onClick={() => {
                if (
                  dispatch(
                    {
                      type: 'guardar',
                      collection: 'payrolls',
                      value: { ...pay, people: pay.people.filter((x) => x !== person.id) },
                    },
                    person.name + ' queda fuera de este pago',
                  )
                )
                  edit(undefined)
              }}
            >
              Quitar de esta nómina
            </Button>
          )}
        </Modal>
      )}
      {!pay.paidAt && owner && s.people.some((p) => !pay.people.includes(p.id)) && (
        <Card>
          <Heading title="Sin incluir" />
          {s.people
            .filter((p) => !pay.people.includes(p.id))
            .map((p) => (
              <Row key={p.id} title={p.name} description={p.job}>
                <Button
                  onClick={() =>
                    dispatch(
                      {
                        type: 'guardar',
                        collection: 'payrolls',
                        value: { ...pay, people: [...pay.people, p.id] },
                      },
                      p.name + ' se sumó a la nómina',
                    )
                  }
                >
                  Incluir
                </Button>
              </Row>
            ))}
        </Card>
      )}
    </div>
  )
}

function Simulator() {
  const s = useStore(),
    [mode, set] = useRemember<'contratar' | 'liquidar'>('equipo.simular', 'contratar'),
    [salary, pay] = useRemember('equipo.salario', 100),
    [months, last] = useRemember('equipo.meses', 12),
    [id, choose] = useState(s.people[3].id),
    h = hire(s, cents(salary), months),
    person = byId(s.people, id),
    end = settle(s, person, months)
  return (
    <div className="eq-sim">
      <section className="eq-sim-in stack">
        <Segment
          label="Simulación"
          value={mode}
          onChange={set}
          options={[
            ['contratar', 'Contratar'],
            ['liquidar', 'Terminar un contrato'],
          ]}
        />
        {mode === 'contratar' ? (
          <label className="eq-slide">
            Salario mensual <b>${salary}</b>
            <input
              type="range"
              min="40"
              max="600"
              step="10"
              value={salary}
              onChange={(e) => pay(+e.target.value)}
            />
          </label>
        ) : (
          <Select label="Persona" value={id} onChange={(e) => choose(e.target.value)}>
            {s.people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {money(p.salary)}
              </option>
            ))}
          </Select>
        )}
        <label className="eq-slide">
          {mode === 'contratar' ? 'Tiempo que quieres calcular' : 'Tiempo en la empresa'}{' '}
          <b>{months === 1 ? '1 mes' : months + ' meses'}</b>
          <input type="range" min="1" max="60" value={months} onChange={(e) => last(+e.target.value)} />
        </label>
        <small>
          Usa {s.settings.benefits} % para utilidades y {s.settings.severance} % para prestaciones. Se cambian
          en Ajustes. Confirma el cálculo con tu contador antes de firmar.
        </small>
      </section>
      <section className="eq-sim-out">
        {mode === 'contratar' ? (
          <>
            <span>Cuesta de verdad</span>
            <strong>{money(h.monthlyCost)}</strong>
            <p>al mes, contando {money(h.monthlyReserve)} que apartas para utilidades</p>
            <dl>
              <div>
                <dt>Ventas nuevas para pagarlo</dt>
                <dd>{money(h.sales)}</dd>
              </div>
              <div>
                <dt>Meses que cubre tu caja de hoy</dt>
                <dd>{h.covered}</dd>
              </div>
              <div>
                <dt>Costo en {months === 1 ? '1 mes' : months + ' meses'}</dt>
                <dd>{money(h.year)}</dd>
              </div>
              <div>
                <dt>Si termina el contrato, prestaciones</dt>
                <dd>{money(h.severance)}</dd>
              </div>
            </dl>
            <p className="eq-verdict">
              De cada $100 vendidos te quedan ${h.margin} para cubrir personas. Si esta persona ayuda a vender
              más de {money(h.sales)} al mes, se paga sola.
            </p>
          </>
        ) : (
          <>
            <span>Total para {person.name.split(' ')[0]}</span>
            <strong>{money(end.total)}</strong>
            <p>{bolivars(end.total, s.settings.rate)}</p>
            <dl>
              {end.items.map((x) => (
                <div key={x.label}>
                  <dt>{x.label}</dt>
                  <dd>{money(x.value)}</dd>
                </div>
              ))}
            </dl>
            <p className="eq-verdict">
              Es una simulación. No cambia la ficha de {person.name.split(' ')[0]} ni registra pagos.
            </p>
          </>
        )}
      </section>
    </div>
  )
}

type Trained = Record<string, string[]>
function Manual() {
  const s = useStore(),
    guides = extra<Guide[]>(s, 'equipo', 'manual', []),
    done = extra<Trained>(s, 'equipo', 'entrenamiento', {}),
    [index, open] = useState(0),
    [editing, edit] = useState<number>(),
    [who, choose] = useState(s.people[2].id),
    [answer, pick] = useState('')
  const guide = guides[Math.min(index, guides.length - 1)],
    person = byId(s.people, who),
    course = guides.filter((x) => reads(person, x)),
    passed = done[who] ?? []
  const ok = answer && answer === guide?.options?.[0]
  return (
    <div className="eq-manual">
      <Card className="stack">
        <Heading title="Manual de la tienda">
          {s.role === 'Dueño' && (
            <IconButton label="Agregar guía" onClick={() => edit(-1)}>
              <Plus />
            </IconButton>
          )}
        </Heading>
        <Select label="Entrenar a" value={who} onChange={(e) => choose(e.target.value)}>
          {s.people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <div>
          <Meter
            value={course.filter((g) => passed.includes(g.title)).length}
            max={course.length}
            label="Avance"
          />
          <small className="eq-note">
            {course.filter((g) => passed.includes(g.title)).length} de {course.length} guías aprobadas
          </small>
        </div>
        <nav aria-label="Guías">
          {guides.map((g, i) => (
            <button
              key={g.title}
              className="list-row"
              aria-current={g === guide}
              onClick={() => {
                open(i)
                pick('')
              }}
            >
              <span className={'tile ' + (passed.includes(g.title) ? 'eq-medal' : '')}>
                {passed.includes(g.title) ? <Check /> : <BookOpen />}
              </span>
              <span className="grow">
                <strong>{g.title}</strong>
                <small>{reads(person, g) ? (g.for ?? 'Todos') : 'No hace falta para su cargo'}</small>
              </span>
            </button>
          ))}
        </nav>
      </Card>
      {guide ? (
        <Card className="eq-guide">
          <div className="spread">
            <h2>{guide.title}</h2>
            {s.role === 'Dueño' && (
              <Button onClick={() => edit(index)}>
                <Pencil />
                Editar
              </Button>
            )}
          </div>
          <p>{live(s, guide.text)}</p>
          {guide.steps && (
            <ol>
              {guide.steps.map((x) => (
                <li key={x}>{live(s, x)}</li>
              ))}
            </ol>
          )}
          {guide.question && guide.options && (
            <section className="eq-quiz">
              <small>Entrenamiento de {person.name.split(' ')[0]}</small>
              <h3>{live(s, guide.question)}</h3>
              {[...guide.options]
                .sort((a, b) => a.localeCompare(b))
                .map((o) => (
                  <button
                    key={o}
                    className={answer === o ? (ok ? 'yes' : 'no') : ''}
                    aria-pressed={answer === o}
                    onClick={() => {
                      pick(o)
                      if (o === guide.options![0] && !passed.includes(guide.title))
                        setExtra(
                          'equipo',
                          'entrenamiento',
                          { ...done, [who]: [...passed, guide.title] },
                          person.name.split(' ')[0] + ' aprobó ' + guide.title,
                        )
                    }}
                  >
                    {live(s, o)}
                  </button>
                ))}
              {answer && (
                <p role="status">
                  {ok
                    ? 'Correcto. Queda en su ficha de entrenamiento.'
                    : 'Aún no. Repasa los pasos y vuelve a intentarlo.'}
                </p>
              )}
            </section>
          )}
        </Card>
      ) : (
        <Empty title="Escribe la primera guía" />
      )}
      {editing !== undefined && (
        <Modal title={editing < 0 ? 'Nueva guía' : 'Editar guía'} close={() => edit(undefined)} wide>
          <form
            onSubmit={submit((d) => {
              const lines = (k: string) =>
                  str(d, k)
                    .split('\n')
                    .map((x) => x.trim())
                    .filter(Boolean),
                options = lines('options'),
                value: Guide = {
                  title: str(d, 'title'),
                  text: str(d, 'text'),
                  for: str(d, 'for'),
                  steps: lines('steps'),
                  ...(str(d, 'question') && options.length > 1
                    ? { question: str(d, 'question'), options }
                    : {}),
                },
                next = editing < 0 ? [...guides, value] : guides.map((x, i) => (i === editing ? value : x))
              if (setExtra('equipo', 'manual', next, 'Manual actualizado')) {
                open(editing < 0 ? guides.length : editing)
                edit(undefined)
              }
            })}
          >
            <div className="grid2">
              <Field label="Título" name="title" required defaultValue={guides[editing]?.title} />
              <Select label="Para" name="for" defaultValue={guides[editing]?.for ?? 'Todos'}>
                <option>Todos</option>
                <option>Ventas</option>
                <option>Tienda</option>
              </Select>
            </div>
            <Field label="Regla principal" name="text" required defaultValue={guides[editing]?.text} />
            <label className="field">
              Pasos, uno por línea
              <textarea name="steps" rows={4} defaultValue={guides[editing]?.steps?.join('\n')} />
            </label>
            <small>
              Escribe {'{tasa}'}, {'{descuento}'}, {'{comision}'} o {'{horario}'} y el manual mostrará siempre
              el dato vigente.
            </small>
            <Field label="Pregunta para entrenar" name="question" defaultValue={guides[editing]?.question} />
            <label className="field">
              Respuestas, la correcta primero
              <textarea name="options" rows={3} defaultValue={guides[editing]?.options?.join('\n')} />
            </label>
            <div className="spread">
              {editing >= 0 && guides.length > 1 && (
                <Button
                  tone="danger"
                  onClick={() => {
                    if (
                      setExtra(
                        'equipo',
                        'manual',
                        guides.filter((_, i) => i !== editing),
                        'Guía eliminada',
                      )
                    ) {
                      open(0)
                      edit(undefined)
                    }
                  }}
                >
                  Eliminar guía
                </Button>
              )}
              <Button type="submit" tone="primary">
                Guardar guía
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
function Mine() {
  const s = useStore(),
    [id, choose] = useRemember('equipo.mio', s.role === 'Contador' ? 'U1' : s.people[2].id)
  return (
    <div className="eq-mine stack">
      {s.role === 'Dueño' && (
        <Select label="Ver como" value={id} onChange={(e) => choose(e.target.value)}>
          {s.people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.job}
            </option>
          ))}
        </Select>
      )}
      <Progress p={byId(s.people, s.role === 'Contador' ? 'U1' : id)} />
    </div>
  )
}

export default function Team() {
  const s = useStore(),
    owner = s.role === 'Dueño',
    phone = usePhone(),
    route = useRoute(),
    tab = route[1] ?? (owner ? 'jefe' : 'nomina'),
    [adding, add] = useState<'persona' | 'tarea' | 'premio'>()
  const person = tab === 'personas' ? s.people.find((p) => p.id === route[2]) : undefined
  const pay = current(s)
  return (
    <div className="eq">
      <Header
        title="Equipo y nómina"
        subtitle={
          phone
            ? pay
              ? 'Nómina ' + money(payrollTotal(s, pay))
              : 'Nómina al día'
            : s.people.length + ' personas en ' + branches.length + ' sucursales'
        }
        more={owner && <Button onClick={() => add('persona')}>Sumar a alguien</Button>}
      >
        <Button tone="primary" onClick={() => add('tarea')}>
          <Plus />
          Nueva tarea
        </Button>
      </Header>
      <Tabs
        active={'equipo/' + tab}
        items={{
          ...(owner ? { 'equipo/jefe': 'Jefe de equipo', 'equipo/personas': 'Personas' } : {}),
          'equipo/tareas': 'Tareas',
          'equipo/horarios': 'Horarios',
          'equipo/nomina': 'Nómina',
          'equipo/simulador': 'Contratar o liquidar',
          'equipo/manual': 'Manual',
          'equipo/progreso': 'Mi progreso',
        }}
      />
      {tab === 'personas' ? (
        <People add={() => add('persona')} />
      ) : tab === 'tareas' ? (
        <Board />
      ) : tab === 'horarios' ? (
        <Hours />
      ) : tab === 'nomina' ? (
        <PayrollView key={route[2]} id={route[2]} />
      ) : tab === 'simulador' ? (
        <Simulator />
      ) : tab === 'manual' ? (
        <Manual />
      ) : tab === 'progreso' ? (
        <Mine />
      ) : (
        <Boss praise={() => add('premio')} />
      )}
      {person && <PersonSheet p={person} />}
      {adding === 'persona' && <PersonForm close={() => add(undefined)} />}
      {adding === 'tarea' && <TaskForm close={() => add(undefined)} />}
      {adding === 'premio' && <PraiseForm close={() => add(undefined)} />}
    </div>
  )
}
