import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CircleAlert,
  Copy,
  Eye,
  Mic,
  Monitor,
  Plus,
  Redo2,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  Undo2,
} from 'lucide-react'
import {
  AIPrice,
  Badge,
  Button,
  Card,
  Chat,
  Confirm,
  Empty,
  Field,
  Header,
  IconButton,
  Metrics,
  Modal,
  PieceView,
  ProductPicker,
  QR,
  Segment,
  Select,
  Table,
  AdaptiveList,
  Tabs,
  byId,
  copyText,
  dispatch,
  extra,
  getState,
  go,
  library,
  money,
  notify,
  pageStatus,
  pieceOf,
  replaceRoute,
  setExtra,
  str,
  submit,
  usePhone,
  useRoute,
  useStore,
} from '../../core'
import type { Page, SectionKind } from '../../core'
import {
  compose,
  converse,
  forProfile,
  kinds,
  problems,
  review,
  section,
  sectionsOf,
  stats,
  themes,
  toSave,
  versionsOf,
} from './logic'
import type { Version } from './logic'
import { PageView } from './PageView'
import './paginas.css'

const linkFor = (id: string, profile = '') =>
  location.origin +
  location.pathname +
  '#paginas/publico/' +
  id +
  (profile ? '/' + encodeURIComponent(profile) : '')
const samples = [
  'Quiero vender la blusa nube. Es fresca, no se arruga y combina con todo. Ideal para la oficina. Hacemos envíos en Valencia el mismo día.',
  'Tenemos el vestido sol, se seca rápido, tiene bolsillos y es perfecto para la playa. Se puede retirar en cualquiera de las dos tiendas.',
]
type Recognition = {
  lang: string
  interimResults: boolean
  continuous: boolean
  start: () => void
  stop: () => void
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onerror: () => void
  onend: () => void
}

function Creator() {
  const [text, write] = useState(''),
    [listening, listen] = useState(false),
    [stage, set] = useState(-1),
    voice = useRef<Recognition | undefined>(undefined),
    timers = useRef<number[]>([])
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      voice.current?.stop()
    },
    [],
  )
  function dictate() {
    if (listening) return voice.current?.stop()
    const w = window as unknown as Record<string, (new () => Recognition) | undefined>,
      Engine = w.SpeechRecognition ?? w.webkitSpeechRecognition
    if (!Engine) return notify('Este navegador no escucha dictados. Escríbelo o usa un ejemplo.', true)
    const r = (voice.current = new Engine()),
      before = text ? text + ' ' : ''
    r.lang = 'es-VE'
    r.interimResults = r.continuous = true
    r.onresult = (e) => write(before + Array.from(e.results, (x) => x[0].transcript).join(' '))
    r.onerror = () => notify('No pudimos usar el micrófono. Revisa el permiso o escríbelo.', true)
    r.onend = () => listen(false)
    r.start()
    listen(true)
  }
  function make() {
    voice.current?.stop()
    const steps = [0, 1, 2]
    timers.current = steps.map((i) => window.setTimeout(() => set(i), i * 520))
    timers.current.push(
      window.setTimeout(() => {
        const id = 'PV' + (getState().seq + 1)
        if (
          dispatch(
            { type: 'guardar', collection: 'pages', value: toSave({ id, ...compose(getState(), text) }) },
            'Página creada. Dale tu toque.',
          )
        )
          go('paginas', 'editar', id)
        set(-1)
      }, 1600),
    )
  }
  return (
    <section className="pgs-creator">
      <div>
        <h2>Cuéntalo y ya tienes tu página</h2>
        <p>Di qué vendes, para quién es y cómo lo entregas.</p>
      </div>
      {stage < 0 ? (
        <div className="pgs-dictate">
          <textarea
            rows={4}
            aria-label="Lo que quieres vender"
            value={text}
            onChange={(e) => write(e.target.value)}
            placeholder="Quiero vender la camisa de lino. Es fresca y no se arruga…"
          />
          <div className="spread">
            <button className={'pgs-mic ' + (listening ? 'on' : '')} onClick={dictate}>
              {listening ? <Square /> : <Mic />}
              {listening ? 'Terminar dictado' : 'Dictar'}
            </button>
            <Button tone="primary" disabled={text.trim().length < 8} onClick={make}>
              <Sparkles />
              Crear página
            </Button>
          </div>
          <div className="pgs-samples">
            {samples.map((x, i) => (
              <button key={x} onClick={() => write(x)}>
                {i ? 'Un vestido para la playa' : 'Una blusa para la oficina'}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ol className="pgs-making" role="status">
          {['Busco el producto y su precio', 'Ordeno lo que contaste', 'Diseño la página'].map((x, i) => (
            <li key={x} className={i < stage ? 'ok' : i === stage ? 'now' : ''}>
              <span>{i < stage ? <Check /> : i + 1}</span>
              {x}
            </li>
          ))}
        </ol>
      )}
      <AIPrice />
    </section>
  )
}
function List() {
  const s = useStore(),
    [sharing, share] = useState<Page>()
  return (
    <div className="stack">
      <Creator />
      <div className="pgs-list">
        {s.pages.map((p) => {
          const status = pageStatus(s, p.id),
            n = stats(s, p.id)
          return (
            <article key={p.id} className="pgs-item">
              <a
                href={'#paginas/editar/' + p.id}
                className="pgs-thumb"
                aria-label={'Editar ' + p.name}
                tabIndex={-1}
              >
                <div inert>
                  <PageView page={p} preview />
                </div>
              </a>
              <div className="stack">
                <div className="spread">
                  <h3>{p.name}</h3>
                  <Badge className={status === 'Disponible' ? '' : status === 'Agotado' ? 'amber' : 'gray'}>
                    {status === 'Disponible' ? 'Publicada' : status}
                  </Badge>
                </div>
                <dl>
                  <div>
                    <dt>Visitas</dt>
                    <dd>{n.visits}</dd>
                  </div>
                  <div>
                    <dt>Pedidos</dt>
                    <dd>{n.orders}</dd>
                  </div>
                  <div>
                    <dt>Vendió</dt>
                    <dd>{money(n.money)}</dd>
                  </div>
                </dl>
                <div className="row">
                  <a className="btn primary" href={'#paginas/editar/' + p.id}>
                    Editar
                  </a>
                  {p.live && <Button onClick={() => share(p)}>Compartir</Button>}
                </div>
              </div>
            </article>
          )
        })}
      </div>
      {sharing && <Share page={sharing} close={() => share(undefined)} />}
    </div>
  )
}
function Share({ page, close }: { page: Page; close: () => void }) {
  const s = useStore(),
    [profile, set] = useState(''),
    link = linkFor(page.id, profile),
    versions = versionsOf(s, page.id)
  return (
    <Modal title={'Compartir ' + page.name} close={close}>
      {versions.length > 0 && (
        <Select label="¿Para quién?" value={profile} onChange={(e) => set(e.target.value)}>
          <option value="">Todos</option>
          {versions.map((v) => (
            <option key={v.profile}>{v.profile}</option>
          ))}
        </Select>
      )}
      <div className="pgs-qr">
        <QR text={link} size={210} />
      </div>
      <Button
        tone="primary"
        onClick={async () =>
          (await copyText(link)) ? notify('Enlace copiado') : notify('Tu navegador no permitió copiar.', true)
        }
      >
        <Copy />
        Copiar enlace
      </Button>
      <a
        className="btn"
        href={'#paginas/publico/' + page.id + (profile ? '/' + encodeURIComponent(profile) : '')}
      >
        <Eye />
        Abrir como cliente
      </a>
    </Modal>
  )
}

type Tool = 'vista' | 'conversar' | 'secciones' | 'diseno'
function Editor({ saved }: { saved: Page }) {
  const s = useStore(),
    phone = usePhone(),
    [past, setPast] = useState<Page[]>([saved]),
    [index, move] = useState(0),
    page = past[index],
    [tool, use] = useState<Tool>(phone ? 'vista' : 'conversar'),
    [size, resize] = useState<'movil' | 'pc'>(phone ? 'movil' : 'pc'),
    [open, unfold] = useState(''),
    [checking, check] = useState(false),
    [sharing, share] = useState(false),
    [who, see] = useState(''),
    [log, say] = useState([
      { id: 'a', mine: false, text: 'Dime qué cambiamos. Por ejemplo: «hazla más corta» o «fondo oscuro».' },
    ])
  const list = sectionsOf(page),
    dirty = JSON.stringify(page) !== JSON.stringify(saved),
    checks = review(s, page),
    versions = versionsOf(s, page.id)
  function change(next: Page, merge = '') {
    // Los cambios seguidos del mismo texto cuentan como un solo paso al deshacer.
    const same = merge && last.current === merge && index > 0
    last.current = merge
    const base = past.slice(0, same ? index : index + 1)
    setPast([...base, next])
    move(base.length)
  }
  const last = useRef('')
  const edit = (v: Partial<Page>, merge?: string) => change({ ...page, ...v }, merge)
  const sections = (value: typeof list, merge?: string) => edit({ sections: value }, merge)
  function save(live = page.live) {
    const value = toSave({ ...page, live })
    if (
      !dispatch(
        { type: 'guardar', collection: 'pages', value },
        live && !saved.live ? 'Tu página está publicada' : 'Página guardada',
      )
    )
      return false
    setPast([value])
    move(0)
    return true
  }
  const shift = (i: number, by: number) => {
    const next = [...list],
      [x] = next.splice(i, 1)
    next.splice(i + by, 0, x)
    sections(next)
  }
  const view = (
    <div className={'pgs-stage ' + size}>
      <PageView
        page={forProfile(
          page,
          versions.find((v) => v.profile === who),
        )}
        preview
      />
    </div>
  )
  const tools = {
    conversar: (
      <div className="pgs-talk">
        <Chat
          messages={log}
          placeholder="Pide un cambio"
          onSend={(text) => {
            const r = converse(s, page, text)
            if (r.page) change(r.page)
            say([
              ...log,
              { id: 'm' + log.length, mine: true, text },
              { id: 'r' + log.length, mine: false, text: r.reply },
            ])
          }}
        />
        <AIPrice />
      </div>
    ),
    secciones: (
      <div className="stack">
        {list.map((x, i) => (
          <div className="pgs-section" key={x.id}>
            <div className="spread">
              <button
                className="grow"
                aria-expanded={open === x.id}
                onClick={() => unfold(open === x.id ? '' : x.id)}
              >
                <small>{x.kind}</small>
                <b>{x.title || 'Sin título'}</b>
              </button>
              <IconButton label={'Subir ' + x.kind} disabled={!i} onClick={() => shift(i, -1)}>
                <ArrowUp />
              </IconButton>
              <IconButton
                label={'Bajar ' + x.kind}
                disabled={i === list.length - 1}
                onClick={() => shift(i, 1)}
              >
                <ArrowDown />
              </IconButton>
            </div>
            {open === x.id && (
              <div className="stack">
                <Field
                  label="Título"
                  value={x.title}
                  onChange={(e) =>
                    sections(
                      list.map((y) => (y.id === x.id ? { ...y, title: e.target.value } : y)),
                      x.id + 't',
                    )
                  }
                />
                {x.kind !== 'Opiniones' && (
                  <label className="field">
                    {x.kind === 'Beneficios'
                      ? 'Un beneficio por línea'
                      : x.kind === 'Preguntas'
                        ? 'Una línea para la pregunta y otra para la respuesta'
                        : 'Texto'}
                    <textarea
                      rows={x.kind === 'Beneficios' || x.kind === 'Preguntas' ? 5 : 3}
                      value={x.text}
                      onChange={(e) =>
                        sections(
                          list.map((y) => (y.id === x.id ? { ...y, text: e.target.value } : y)),
                          x.id + 'x',
                        )
                      }
                    />
                  </label>
                )}
                {x.kind === 'Opiniones' && (
                  <small>Muestra las reseñas reales de cuatro y cinco estrellas de Google.</small>
                )}
                {list.length > 1 && (
                  <Button tone="danger" onClick={() => sections(list.filter((y) => y.id !== x.id))}>
                    <Trash2 />
                    Quitar sección
                  </Button>
                )}
              </div>
            )}
          </div>
        ))}
        <Select
          aria-label="Agregar sección"
          value=""
          onChange={(e) => {
            const x = section(e.target.value as SectionKind)
            sections([...list, x])
            unfold(x.id)
          }}
        >
          <option value="">Agregar sección</option>
          {kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </Select>
      </div>
    ),
    diseno: (
      <div className="stack">
        <Field
          label="Nombre interno"
          value={page.name}
          onChange={(e) => edit({ name: e.target.value }, 'nombre')}
        />
        <ProductPicker
          label="Producto que vende"
          value={page.product}
          onChange={(e) => edit({ product: e.target.value })}
        />
        <div>
          <b>Fondo</b>
          <div className="pgs-themes">
            {themes.map((t) => (
              <button
                key={t}
                className={'pg-' + t.toLowerCase()}
                aria-pressed={(page.theme ?? 'Claro') === t}
                onClick={() => edit({ theme: t })}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div>
          <b>Imagen de portada</b>
          <div className="pgs-assets">
            <button aria-pressed={!page.asset} onClick={() => edit({ asset: undefined })}>
              Prenda
            </button>
            {library(s, 'paginas').map((a) => (
              <button
                key={a.id}
                aria-pressed={page.asset === a.id}
                aria-label={a.name}
                onClick={() => edit({ asset: a.id })}
              >
                <PieceView piece={pieceOf(s, a)} format={a.format} scale={0.2} />
              </button>
            ))}
          </div>
          <a className="link" href="#imagenes">
            Crear otra imagen
          </a>
        </div>
        <Versions page={page} who={who} see={see} />
        {saved.live && (
          <Confirm label="Despublicar página" action={() => save(false)}>
            El enlace dejará de mostrar la página hasta que la publiques de nuevo.
          </Confirm>
        )}
      </div>
    ),
    vista: view,
  }
  return (
    <div className="pgs-editor">
      <div className="pgs-bar">
        <IconButton label="Volver a Páginas" onClick={() => go('paginas')}>
          <ArrowLeft />
        </IconButton>
        <b className="grow">{page.name}</b>
        <IconButton label="Deshacer" disabled={!index} onClick={() => move(index - 1)}>
          <Undo2 />
        </IconButton>
        <IconButton label="Rehacer" disabled={index === past.length - 1} onClick={() => move(index + 1)}>
          <Redo2 />
        </IconButton>
        {!phone && (
          <Segment
            label="Tamaño"
            value={size}
            onChange={resize}
            options={[
              ['pc', <Monitor key="p" aria-label="Computador" />],
              ['movil', <Smartphone key="m" aria-label="Teléfono" />],
            ]}
          />
        )}
        {dirty && <Button onClick={() => save()}>Guardar</Button>}
        {saved.live && !dirty ? (
          <Button tone="primary" onClick={() => share(true)}>
            Compartir
          </Button>
        ) : (
          <Button tone="primary" onClick={() => check(true)}>
            Publicar
          </Button>
        )}
      </div>
      <div className="pgs-work">
        <div className="pgs-tools">
          <Segment<Tool>
            label="Herramientas"
            value={tool}
            onChange={use}
            options={[
              ...(phone ? ([['vista', 'Vista']] as const) : []),
              ['conversar', 'Conversar'],
              ['secciones', 'Secciones'],
              ['diseno', 'Diseño'],
            ]}
          />
          {tools[tool]}
        </div>
        {!phone && view}
      </div>
      {checking && (
        <Modal title="Revisión antes de publicar" close={() => check(false)}>
          {checks.map((c) => (
            <div className="pgs-check" key={c.title}>
              <span className={'tile ' + (c.ok ? '' : c.stop ? 'rose' : 'amber')}>
                {c.ok ? <Check /> : <CircleAlert />}
              </span>
              <span>
                <b>{c.title}</b>
                {!c.ok && <small>{c.help}</small>}
              </span>
            </div>
          ))}
          <Button
            tone="primary"
            disabled={problems(checks).some((c) => c.stop)}
            onClick={() => {
              if (save(true)) {
                check(false)
                share(true)
              }
            }}
          >
            {problems(checks).some((c) => c.stop) ? 'Corrige lo marcado para publicar' : 'Publicar página'}
          </Button>
        </Modal>
      )}
      {sharing && <Share page={saved} close={() => share(false)} />}
    </div>
  )
}
function Versions({ page, who, see }: { page: Page; who: string; see: (p: string) => void }) {
  const s = useStore(),
    all = extra<Version[]>(s, 'paginas', 'versiones', []),
    mine = versionsOf(s, page.id),
    [adding, add] = useState(false)
  return (
    <div>
      <div className="spread">
        <b>Versión por tipo de cliente</b>
        <Button onClick={() => add(true)}>
          <Plus />
          Versión
        </Button>
      </div>
      <div className="pgs-versions">
        <button aria-pressed={!who} onClick={() => see('')}>
          <b>Todos</b>
          <small>La portada original</small>
        </button>
        {mine.map((v) => (
          <div key={v.profile}>
            <button aria-pressed={who === v.profile} onClick={() => see(v.profile)}>
              <b>{v.profile}</b>
              <small>{v.title}</small>
            </button>
            <IconButton
              label={'Quitar versión ' + v.profile}
              onClick={() => {
                see('')
                setExtra(
                  'paginas',
                  'versiones',
                  all.filter((x) => x !== v),
                  'Versión eliminada',
                )
              }}
            >
              <Trash2 />
            </IconButton>
          </div>
        ))}
      </div>
      {adding && (
        <Modal title="Nueva versión" close={() => add(false)}>
          <form
            onSubmit={submit((d) => {
              const v: Version = {
                page: page.id,
                profile: str(d, 'profile'),
                title: str(d, 'title'),
                text: str(d, 'text'),
              }
              if (
                setExtra(
                  'paginas',
                  'versiones',
                  [...all.filter((x) => x.page !== v.page || x.profile !== v.profile), v],
                  'Versión guardada',
                )
              ) {
                see(v.profile)
                add(false)
              }
            })}
          >
            <Field
              label="Tipo de cliente"
              name="profile"
              required
              list="perfiles"
              placeholder="Clientes frecuentes"
            />
            <datalist id="perfiles">
              {['Clientes frecuentes', 'Primera compra', 'Mayoristas', 'Para regalar'].map((x) => (
                <option key={x} value={x} />
              ))}
            </datalist>
            <Field label="Título para ese cliente" name="title" required />
            <Field label="Texto de portada (opcional)" name="text" />
            <Button type="submit" tone="primary">
              Guardar versión
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}

function Results() {
  const s = useStore(),
    rows = s.pages.map((p) => ({ p, n: stats(s, p.id) })).sort((a, b) => b.n.money - a.n.money),
    add = (f: (n: ReturnType<typeof stats>) => number) => rows.reduce((t, r) => t + f(r.n), 0),
    visits = add((n) => n.visits),
    orders = add((n) => n.orders),
    rate = (n: number) => n.toLocaleString('es-VE') + ' %'
  return (
    <div className="stack">
      <Metrics
        items={[
          { label: 'Visitas', value: visits },
          {
            label: 'Pedidos',
            value: orders,
            hint: visits ? rate(Math.round((orders * 1000) / visits) / 10) + ' de las visitas' : '',
          },
          {
            label: 'Vendido',
            value: money(add((n) => n.money)),
            hint: add((n) => n.paid) + ' pedidos pagados',
          },
        ]}
      />
      <Card>
        <AdaptiveList
          empty={<Empty title="Aún no tienes páginas" />}
          desktop={{
            heads: ['Página', 'Producto', 'Visitas', 'Pedidos', 'De cada 100 visitas', 'Vendido'],
            rows: rows.map(({ p, n }) => ({
              key: p.id,
              cells: [
                <a className="link" href={'#paginas/editar/' + p.id}>
                  {p.name}
                </a>,
                byId(s.products, p.product).name,
                n.visits,
                n.orders,
                rate(n.rate),
                <b>{money(n.money)}</b>,
              ],
            })),
          }}
          rows={rows.map(({ p, n }) => ({
            key: p.id,
            title: p.name,
            description: n.visits + ' visitas · ' + n.orders + ' pedidos · ' + rate(n.rate),
            value: money(n.money),
            href: '#paginas/editar/' + p.id,
          }))}
        />
      </Card>
      <Card>
        <h2>Últimos pedidos desde tus páginas</h2>
        <Table
          empty={<Empty title="Todavía no hay pedidos">Comparte el enlace de una página publicada.</Empty>}
          heads={['Pedido', 'Cliente', 'Página', 'Estado']}
          rows={s.orders
            .filter((o) => s.pages.some((p) => p.id === o.source))
            .slice(0, 6)
            .map((o) => ({
              key: o.id,
              cells: [
                <a className="link" href={'#ventas/pedidos/' + o.id}>
                  {o.id}
                </a>,
                byId(s.clients, o.client).name,
                byId(s.pages, o.source).name,
                <Badge className={o.stage === 'Pagado' ? '' : 'amber'}>{o.stage}</Badge>,
              ],
            }))}
        />
      </Card>
    </div>
  )
}
function Public({ id, profile }: { id: string; profile: string }) {
  const s = useStore(),
    page = s.pages.find((p) => p.id === id),
    counted = useRef(false)
  useEffect(() => {
    if (page?.live && !counted.current) {
      counted.current = true
      dispatch({ type: 'visita', id })
    }
  }, [])
  return page?.live ? (
    <PageView
      page={forProfile(
        page,
        versionsOf(s, id).find((v) => v.profile === profile),
      )}
    />
  ) : (
    <Empty title="Esta página no está disponible">Escribe a la tienda y te ayudamos.</Empty>
  )
}

export default function Pages() {
  const s = useStore(),
    phone = usePhone(),
    route = useRoute(),
    tab = route[1],
    page = s.pages.find((p) => p.id === route[2])
  useEffect(() => {
    if (tab === 'editar' && !page) replaceRoute('paginas')
  }, [tab, page])
  if (tab === 'publico') return <Public id={route[2]} profile={decodeURIComponent(route[3] ?? '')} />
  if (tab === 'editar' && page) return <Editor key={page.id} saved={page} />
  return (
    <div className="pgs">
      <Header
        title="Páginas de venta"
        subtitle={
          phone
            ? s.pages.filter((p) => p.live).length + ' publicadas'
            : 'Una página por producto, conectada a tu inventario'
        }
      />
      <Tabs
        active={tab === 'resultados' ? 'paginas/resultados' : 'paginas'}
        items={{ paginas: 'Mis páginas', 'paginas/resultados': 'Resultados' }}
      />
      {tab === 'resultados' ? <Results /> : <List />}
    </div>
  )
}
