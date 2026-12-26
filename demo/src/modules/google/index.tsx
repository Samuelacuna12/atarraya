import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Bot,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Search as Lens,
  Send,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import {
  AIPrice,
  Avatar,
  Badge,
  Button,
  Card,
  Confirm,
  Empty,
  Field,
  Filter,
  Header,
  Heading,
  IconButton,
  Meter,
  Metrics,
  Modal,
  PieceView,
  ProductArt,
  ProductPicker,
  QR,
  Row,
  Segment,
  Select,
  Tabs,
  branches,
  byId,
  cash,
  copyText,
  dispatch,
  extra,
  getState,
  go,
  matches,
  money,
  notify,
  pieceOf,
  setExtra,
  stock,
  str,
  submit,
  useRoute,
  useStore,
} from '../../core'
import type { Action, Branch, Client, Product, Review, State } from '../../core'
import {
  about,
  ads,
  answers,
  askable,
  assistant,
  catalog,
  checks,
  defaultSite,
  extraOf,
  rating,
  score,
  search,
  second,
  site,
  suggestAbout,
  suggestAnswers,
  suggestCatalog,
  suggestPhotos,
  suggestReply,
  suggestSearch,
  visible,
  webAddress,
} from './logic'
import type { Check as Point, Search, Site } from './logic'
import './google.css'

const put = (key: string, value: unknown): Action => ({ type: 'extra', module: 'google', key, value })
const fixes: Record<string, (s: State) => { action: Action; text: string }> = {
  fotos: (s) => ({
    action: { type: 'perfilGoogle', value: { photos: suggestPhotos(s) } },
    text: 'Añadir ' + (suggestPhotos(s).length - s.google.photos.length) + ' imágenes aprobadas a tu perfil.',
  }),
  descripcion: (s) => ({ action: put('descripcion', suggestAbout(s)), text: '«' + suggestAbout(s) + '»' }),
  catalogo: (s) => ({
    action: put('catalogo', suggestCatalog(s)),
    text:
      'Mostrar ' +
      (suggestCatalog(s).length - catalog(s).length) +
      ' prendas más, con su precio y existencia.',
  }),
  respuestas: (s) => ({
    action: put('preguntas', suggestAnswers(s)),
    text: 'Publicar 5 respuestas: ubicación, horario, precios, tallas y pagos.',
  }),
}
const Stars = ({ n }: { n: number }) => (
  <span className="goo-stars" role="img" aria-label={n + ' de 5 estrellas'}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Star key={i} className={i <= Math.round(n) ? 'on' : ''} />
    ))}
  </span>
)

function Diagnosis() {
  const s = useStore(),
    list = checks(s),
    now = score(s),
    [fixing, fix] = useState<string[]>(),
    auto = list.filter((c) => c.auto),
    open = list.filter((c) => c.points < c.max).sort((a, b) => b.max - b.points - (a.max - a.points)),
    done = list.filter((c) => c.points === c.max)
  const item = (c: Point) => (
    <li key={c.id}>
      <span className={'goo-points ' + (c.points === c.max ? 'full' : '')}>
        {c.points === c.max ? <Check aria-label="Completo" /> : '+' + (c.max - c.points)}
      </span>
      <div>
        <b>{c.title}</b>
        <span>{c.why}</span>
      </div>
      {c.points < c.max &&
        (c.auto ? (
          <Button onClick={() => fix([c.id])}>Arreglar</Button>
        ) : (
          <a className="btn" href={c.id === 'fotos' ? '#imagenes' : '#' + c.href}>
            {c.id === 'resenas'
              ? 'Responder'
              : c.id === 'web'
                ? 'Rescatar'
                : c.id === 'fotos'
                  ? 'Crear foto'
                  : 'Completar'}
          </a>
        ))}
    </li>
  )
  return (
    <div className="goo-diagnosis">
      <section className="goo-score">
        <span>Qué tan fácil es encontrarte</span>
        <strong>
          {now}
          <small>/100</small>
        </strong>
        <i className="goo-bar" aria-hidden="true">
          <i style={{ width: now + '%' }} />
          {auto.length > 0 && <em style={{ width: auto.reduce((n, c) => n + c.gain!, 0) + '%' }} />}
        </i>
        {auto.length > 0 ? (
          <>
            <p>
              Con lo que ya está en Atarraya subes a <b>{now + auto.reduce((n, c) => n + c.gain!, 0)}</b>.
            </p>
            <Button onClick={() => fix(auto.map((c) => c.id))}>
              <Sparkles />
              Ver y arreglar {auto.length}
            </Button>
          </>
        ) : (
          <p>
            {open.length
              ? 'Lo que falta necesita de ti.'
              : 'Tu negocio está completo. Mantén las reseñas al día.'}
          </p>
        )}
        <small>Mide lo que tú controlas. No es un puntaje de Google ni asegura una posición.</small>
      </section>
      <div className="stack">
        {open.length > 0 && (
          <Card>
            <Heading title="Lo que más te ayuda ahora" />
            <ul className="goo-checks">{open.map(item)}</ul>
          </Card>
        )}
        {done.length > 0 && (
          <Card>
            <Heading title="Ya está bien" />
            <ul className="goo-checks">{done.map(item)}</ul>
          </Card>
        )}
      </div>
      {fixing && (
        <Modal title="Esto es lo que va a cambiar" close={() => fix(undefined)}>
          {fixing.map((id) => (
            <div className="inset" key={id}>
              <b>{list.find((c) => c.id === id)!.title}</b>
              <p>{fixes[id](s).text}</p>
            </div>
          ))}
          <Button
            tone="primary"
            onClick={() => {
              if (
                dispatch(
                  fixing.map((id) => fixes[id](getState()).action),
                  'Publicado en tu perfil. Ahora tienes ' +
                    (now + list.filter((c) => fixing.includes(c.id)).reduce((n, c) => n + c.gain!, 0)) +
                    ' puntos',
                )
              )
                fix(undefined)
            }}
          >
            Aprobar y publicar
          </Button>
        </Modal>
      )}
    </div>
  )
}

/** Así aparece el negocio cuando alguien lo busca. */
function Listing() {
  const s = useStore(),
    photos = s.google.photos.map((id) => s.assets.find((a) => a.id === id)).filter((a) => a?.approved)
  return (
    <article className="goo-listing">
      <div className={'goo-photos n' + Math.min(3, photos.length)}>
        {photos.slice(0, 3).map((a) => (
          <PieceView key={a!.id} piece={pieceOf(s, a!)} format="Imagen" scale={0.35} />
        ))}
      </div>
      <div className="goo-info">
        <h2>{s.google.name}</h2>
        <p className="row">
          <b>{rating(s).toLocaleString('es-VE', { maximumFractionDigits: 1 })}</b>
          <Stars n={rating(s)} />
          <span className="muted">{s.reviews.length} reseñas</span>
        </p>
        <p className="muted">Tienda de ropa en Valencia</p>
        <div className="goo-go" aria-hidden="true">
          <span>
            <Phone />
            Llamar
          </span>
          <span>
            <MapPin />
            Llegar
          </span>
          <span>
            <Globe />
            {s.google.web ? 'Web' : 'Sin web'}
          </span>
        </div>
        {about(s) && <p>{about(s)}</p>}
        <p className="goo-line">
          <MapPin />
          {s.google.address}
        </p>
        {second(s) && (
          <p className="goo-line">
            <MapPin />
            {second(s)!.address}
          </p>
        )}
        <p className="goo-line">
          <Clock />
          {s.google.hours}
        </p>
        <p className="goo-line">
          <Phone />
          {s.google.phone}
        </p>
        {s.google.web && (
          <a className="goo-line link" href="#google/publico/web">
            <Globe />
            {s.google.web}
          </a>
        )}
      </div>
    </article>
  )
}
function Profile() {
  const s = useStore(),
    [text, write] = useState(about(s)),
    [two, open] = useState(!!second(s)),
    [picking, pick] = useState(false),
    photos = s.google.photos
  return (
    <div className="goo-two">
      <div className="stack">
        <Card>
          <Heading title="Fotos">
            <Button onClick={() => pick(true)}>
              <Plus />
              Añadir
            </Button>
          </Heading>
          <div className="goo-strip">
            {photos.map((id, i) => {
              const a = s.assets.find((x) => x.id === id)
              return (
                a && (
                  <figure key={id}>
                    <PieceView piece={pieceOf(s, a)} format="Imagen" scale={0.2} label={a.name} />
                    {i === 0 && <figcaption>Portada</figcaption>}
                    <IconButton
                      label={'Quitar ' + a.name}
                      disabled={photos.length === 1}
                      onClick={() =>
                        dispatch(
                          { type: 'perfilGoogle', value: { photos: photos.filter((x) => x !== id) } },
                          'Foto quitada del perfil',
                        )
                      }
                    >
                      <X />
                    </IconButton>
                  </figure>
                )
              )
            })}
          </div>
        </Card>
        <Card>
          <Heading title="Datos del negocio" />
          <form
            onSubmit={submit((d) => {
              dispatch(
                [
                  {
                    type: 'perfilGoogle',
                    value: {
                      name: str(d, 'name'),
                      phone: str(d, 'phone'),
                      address: str(d, 'address'),
                      hours: str(d, 'hours'),
                    },
                  },
                  put('descripcion', text.trim()),
                  put('sede', two ? { address: str(d, 'address2'), hours: str(d, 'hours2') } : undefined),
                ],
                'Perfil publicado. También cambió en facturas y páginas',
              )
            })}
          >
            <div className="grid2">
              <Field label="Nombre" name="name" required maxLength={40} defaultValue={s.google.name} />
              <Field label="Teléfono" name="phone" type="tel" required defaultValue={s.google.phone} />
              <Field label="Dirección principal" name="address" required defaultValue={s.google.address} />
              <Field label="Horario" name="hours" required defaultValue={s.google.hours} />
              {two && (
                <>
                  <Field
                    label="Segunda sucursal"
                    name="address2"
                    required
                    defaultValue={second(s)?.address ?? 'La Trigaleña, Valencia'}
                  />
                  <Field
                    label="Su horario"
                    name="hours2"
                    required
                    defaultValue={second(s)?.hours ?? s.google.hours}
                  />
                </>
              )}
            </div>
            <Button tone="ghost" className="goo-start" onClick={() => open(!two)}>
              {two ? 'Quitar segunda sucursal' : 'Añadir La Trigaleña'}
            </Button>
            <label className="field">
              Descripción
              <textarea rows={4} maxLength={400} value={text} onChange={(e) => write(e.target.value)} />
            </label>
            <div className="spread">
              <Button onClick={() => write(suggestAbout(s))}>
                <Sparkles />
                Escribir por mí
              </Button>
              <Button type="submit" tone="primary">
                Publicar cambios
              </Button>
            </div>
          </form>
        </Card>
      </div>
      <div className="goo-sticky">
        <Listing />
      </div>
      {picking && (
        <Modal title="Añadir fotos" close={() => pick(false)}>
          <div className="goo-pick">
            {s.assets
              .filter((a) => a.approved && !photos.includes(a.id))
              .map((a) => (
                <button
                  key={a.id}
                  aria-label={'Añadir ' + a.name}
                  onClick={() =>
                    dispatch(
                      { type: 'perfilGoogle', value: { photos: [...photos, a.id] } },
                      'Foto añadida al perfil',
                    )
                  }
                >
                  <PieceView piece={pieceOf(s, a)} format="Imagen" scale={0.25} />
                </button>
              ))}
          </div>
          {!s.assets.some((a) => a.approved && !photos.includes(a.id)) && (
            <p>Todas tus imágenes aprobadas ya están en el perfil.</p>
          )}
          <a className="btn" href="#imagenes">
            Crear otra imagen
          </a>
        </Modal>
      )}
    </div>
  )
}

function Reply({ r }: { r: Review }) {
  const s = useStore(),
    [text, set] = useState(r.reply || suggestReply(s, r)),
    [editing, edit] = useState(!r.published)
  function publish() {
    if (text !== r.reply || r.published)
      if (!dispatch({ type: 'guardar', collection: 'reviews', value: { ...r, reply: text.trim() } })) return
    const waiting = () =>
      getState().approvals.find((a) => a.kind === 'Reseña' && a.ref === r.id && a.status === 'Pendiente')
    if (
      !waiting() &&
      !dispatch({ type: 'solicitar', kind: 'Reseña', ref: r.id, title: 'Responder a ' + r.author })
    )
      return
    if (dispatch({ type: 'aprobar', id: waiting()!.id }, 'Respuesta publicada')) edit(false)
  }
  return (
    <article className="goo-review">
      <header>
        <Avatar name={r.author} />
        <div>
          <b>{r.author}</b>
          <Stars n={r.stars} />
        </div>
        {!r.published && <Badge className="amber">Sin responder</Badge>}
      </header>
      <p>{r.text}</p>
      {editing ? (
        <div className="goo-reply">
          <label className="field">
            Tu respuesta
            <textarea rows={3} maxLength={500} value={text} onChange={(e) => set(e.target.value)} />
          </label>
          <div className="row">
            <Button tone="primary" disabled={!text.trim()} onClick={publish}>
              <Send />
              Publicar respuesta
            </Button>
            <Button onClick={() => set(suggestReply(s, r))}>Sugerir otra vez</Button>
          </div>
          {r.stars <= 3 && (
            <button
              className="link"
              onClick={() =>
                dispatch(
                  {
                    type: 'crearTarea',
                    value: {
                      client: s.clients.find((c) => c.name === r.author)?.id,
                      title: 'Resolver la reseña de ' + r.author,
                      due: s.now + 86400000,
                      owner: s.people[1].id,
                    } as Extract<Action, { type: 'crearTarea' }>['value'],
                  },
                  'Tarea creada para ' + s.people[1].name,
                )
              }
            >
              Crear tarea para resolverlo
            </button>
          )}
        </div>
      ) : (
        <div className="goo-answer">
          <b>Respondiste</b>
          <p>{r.reply}</p>
          <button className="link" onClick={() => edit(true)}>
            Editar
          </button>
        </div>
      )}
    </article>
  )
}
function Reviews({ id }: { id?: string }) {
  const s = useStore(),
    list = [...s.reviews].sort((a, b) => +(b.id === id) - +(a.id === id) || +a.published - +b.published),
    ask = askable(s).slice(0, 5),
    asked = extra<string[]>(s, 'google', 'pedidas', []),
    link = location.origin + location.pathname + '#google/publico/resena',
    message = (c: Client) =>
      'Hola, ' +
      c.name.split(' ')[0] +
      '. ¿Nos cuentas cómo te fue en ' +
      s.google.name +
      '? Tu reseña ayuda a otros a decidir: ' +
      link
  return (
    <div className="goo-two">
      <div className="stack">
        {list.map((r) => (
          <Reply key={r.id + r.published} r={r} />
        ))}
      </div>
      <div className="stack">
        <Card>
          <div className="goo-rating">
            <strong>{rating(s).toLocaleString('es-VE', { maximumFractionDigits: 1 })}</strong>
            <div>
              <Stars n={rating(s)} />
              <span className="muted">{s.reviews.length} reseñas</span>
            </div>
          </div>
          {[5, 4, 3, 2, 1].map((n) => (
            <div className="goo-dist" key={n}>
              <span>{n}</span>
              <Meter
                value={s.reviews.filter((r) => r.stars === n).length}
                max={s.reviews.length}
                label={n + ' estrellas'}
              />
              <span>{s.reviews.filter((r) => r.stars === n).length}</span>
            </div>
          ))}
        </Card>
        <Card>
          <h2>Pide reseñas</h2>
          <p className="muted">A todos por igual y sin regalos a cambio: son las reglas de Google.</p>
          {ask.map(({ c, last }) => (
            <Row
              key={c.id}
              icon={<Avatar name={c.name} />}
              title={c.name}
              description={byId(s.products, last.lines[0].sku.split(':')[0]).name}
            >
              <Button
                aria-label={'Pedir reseña a ' + c.name}
                onClick={() =>
                  dispatch(
                    [
                      {
                        type: 'mensaje',
                        value: { client: c.id, kind: 'Respuesta', channel: 'WhatsApp', text: message(c) },
                      },
                      put('pedidas', [...asked, c.id]),
                    ],
                    'Enviado a ' + c.name.split(' ')[0],
                  )
                }
              >
                Pedir
              </Button>
            </Row>
          ))}
          {!ask.length && <p>Ya le pediste a todos tus compradores recientes.</p>}
          <div className="goo-qr">
            <QR text={link} size={104} />
            <div>
              <b>Para el mostrador</b>
              <Button onClick={async () => (await copyText(link)) && notify('Enlace copiado')}>
                <Copy />
                Copiar enlace
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

function Catalog() {
  const s = useStore(),
    [q, set] = useState(''),
    ids = extra<string[]>(s, 'google', 'catalogo', []),
    more = suggestCatalog(s),
    shown = catalog(s),
    save = (v: string[], m: string) => setExtra('google', 'catalogo', v, m)
  return (
    <div className="stack">
      <Metrics
        items={[
          { label: 'A la vista', value: String(shown.filter((p) => visible(s, p)).length) },
          {
            label: 'Ocultas por agotadas',
            value: String(shown.filter((p) => !visible(s, p)).length),
            hint: 'Vuelven solas al reponer',
          },
          { label: 'Sin mostrar', value: String(s.products.length - shown.length) },
        ]}
      />
      <Card>
        <div className="spread">
          <Filter value={q} onChange={set} placeholder="Buscar prenda" />
          {more.length > ids.length && (
            <Button tone="primary" onClick={() => save(more, 'Catálogo actualizado')}>
              Mostrar {more.length - ids.length} más vendidas
            </Button>
          )}
        </div>
        <p className="muted">Precio y existencia salen de Inventario. Si cambian allá, cambian aquí.</p>
        <div className="goo-catalog">
          {s.products
            .filter((p) => matches(q, p.name, p.category))
            .sort((a, b) => +ids.includes(b.id) - +ids.includes(a.id))
            .map((p) => {
              const on = ids.includes(p.id),
                left = Math.max(0, stock(s, p.id))
              return (
                <label key={p.id} className={on ? 'on' : ''}>
                  <ProductArt p={p} size={54} />
                  <span>
                    <b>{p.name}</b>
                    <small>
                      {money(p.price)} ·{' '}
                      {left ? left + (left === 1 ? ' disponible' : ' disponibles') : 'Agotada'}
                    </small>
                  </span>
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label={'Mostrar ' + p.name}
                    checked={on}
                    onChange={() =>
                      save(
                        on ? ids.filter((x) => x !== p.id) : [...ids, p.id],
                        p.name + (on ? ' ya no se muestra' : ' a la vista'),
                      )
                    }
                  />
                </label>
              )
            })}
        </div>
        {!s.products.some((p) => matches(q, p.name, p.category)) && (
          <Empty title="No encontramos esa prenda" />
        )}
      </Card>
    </div>
  )
}

function Searches() {
  const s = useStore(),
    [q, set] = useState(''),
    [asked, ask] = useState('¿Dónde compro un vestido en Valencia?'),
    ids = extra<string[]>(s, 'google', 'catalogo', []),
    list = answers(s),
    reply = assistant(s, asked)
  return (
    <div className="goo-two">
      <Card>
        <Heading title="Lo que buscan tus clientes" />
        <form
          className="goo-add"
          onSubmit={submit(() => {
            if (!q.trim()) return
            if (s.google.queries.some((x) => x.toLowerCase() === q.trim().toLowerCase()))
              return notify('Esa búsqueda ya está', true)
            if (
              dispatch(
                { type: 'perfilGoogle', value: { queries: [q.trim(), ...s.google.queries] } },
                'Búsqueda añadida',
              )
            )
              set('')
          })}
        >
          <input
            aria-label="Nueva búsqueda"
            placeholder="faldas en Valencia"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          <Button type="submit">Añadir</Button>
        </form>
        <div className="goo-searches">
          {s.google.queries.map((x) => {
            const r = search(s, x)
            return (
              <article key={x}>
                <Lens />
                <div>
                  <b>{x}</b>
                  <small>
                    {r.general
                      ? 'Muestra tu perfil y todo el catálogo'
                      : r.found.length
                        ? r.found.length +
                          (r.found.length === 1 ? ' prenda' : ' prendas') +
                          ' desde ' +
                          money(r.low) +
                          ' · ' +
                          r.shown.length +
                          ' a la vista'
                        : 'No tienes prendas que coincidan'}
                  </small>
                </div>
                {r.status === 'Lista' ? (
                  <Badge>Lista</Badge>
                ) : r.status === 'Falta mostrarla' ? (
                  <Button
                    onClick={() =>
                      setExtra(
                        'google',
                        'catalogo',
                        [...new Set([...ids, ...r.found.map((p) => p.id)])],
                        'Las prendas ya están a la vista',
                      )
                    }
                  >
                    Mostrar prendas
                  </Button>
                ) : r.status === 'Falta una página' ? (
                  <a className="btn" href="#google/web">
                    Crear web
                  </a>
                ) : (
                  <Badge className="gray">No lo vendes</Badge>
                )}
                <IconButton
                  label={'Quitar ' + x}
                  onClick={() =>
                    dispatch(
                      { type: 'perfilGoogle', value: { queries: s.google.queries.filter((y) => y !== x) } },
                      'Búsqueda quitada',
                    )
                  }
                >
                  <Trash2 />
                </IconButton>
              </article>
            )
          })}
        </div>
      </Card>
      <div className="stack">
        <section className="goo-ai">
          <h2>
            <Bot />
            Si le preguntan a una IA
          </h2>
          <form onSubmit={submit((d) => ask(str(d, 'q')))}>
            <input name="q" aria-label="Pregunta" key={asked} defaultValue={asked} />
            <IconButton label="Preguntar" type="submit">
              <ArrowRight />
            </IconButton>
          </form>
          <p aria-live="polite">
            {reply ?? 'Hoy no hay información pública para responder eso. Añade una respuesta abajo.'}
          </p>
          <small>
            Esto es lo que puede leer de tu negocio. Nadie puede asegurar que una IA te recomiende.
          </small>
        </section>
        <Card>
          <Heading title="Respuestas publicadas">
            {list.length < 5 && (
              <Button
                onClick={() => setExtra('google', 'preguntas', suggestAnswers(s), '5 respuestas publicadas')}
              >
                <Sparkles />
                Escribir 5
              </Button>
            )}
          </Heading>
          {list.map((x, i) => (
            <details className="goo-faq" key={x.q}>
              <summary>{x.q}</summary>
              <form
                onSubmit={submit((d) => {
                  setExtra(
                    'google',
                    'preguntas',
                    list.map((y, j) => (j === i ? { ...y, a: str(d, 'a') } : y)),
                    'Respuesta publicada',
                  )
                })}
              >
                <textarea name="a" rows={3} required aria-label={x.q} defaultValue={x.a} key={x.a} />
                <div className="row">
                  <Button type="submit">Guardar</Button>
                  <Button
                    tone="ghost"
                    onClick={() =>
                      setExtra(
                        'google',
                        'preguntas',
                        list.filter((_, j) => j !== i),
                        'Respuesta quitada',
                      )
                    }
                  >
                    Quitar
                  </Button>
                </div>
              </form>
            </details>
          ))}
          {!list.length && (
            <p>Todavía no hay respuestas. Las escribimos con tus precios, tallas y horario reales.</p>
          )}
          <AIPrice />
        </Card>
      </div>
    </div>
  )
}

/** La web que ve el cliente: catálogo vivo, reseñas reales y pedido por WhatsApp. */
function Store({ value, preview = false }: { value: Site; preview?: boolean }) {
  const s = useStore(),
    [chosen, choose] = useState<Product>(),
    [sent, send] = useState(false),
    products = value.products.map((id) => byId(s.products, id)).filter((p) => visible(s, p)),
    good = s.reviews.filter((r) => r.stars >= 4).slice(0, 2),
    faqs = answers(s)
  function order(d: FormData) {
    if (!chosen) return
    if (preview) return send(true)
    const st = getState(),
      phone = str(d, 'phone'),
      variant = str(d, 'variant'),
      known = st.clients.find((c) => c.phone.replace(/\D/g, '') === phone.replace(/\D/g, '')),
      branch = (branches.find((b) => stock(st, chosen.id + ':' + variant, b) > 0) ?? branches[0]) as Branch,
      client: Client = known ?? {
        id: 'C' + (st.seq + 500),
        name: str(d, 'name'),
        phone,
        instagram: '',
        branch,
        owner: st.people[2].id,
        tags: ['Web'],
        size: variant.split(' · ')[0],
        tastes: '',
        consent: d.get('consent') === 'on',
        origin: 'Web',
        interest: chosen.id,
        unread: true,
      }
    if (
      dispatch([
        ...(known ? [] : [{ type: 'guardar', collection: 'clients', value: client } as Action]),
        {
          type: 'crearPedido',
          value: {
            source: 'Web',
            branch,
            seller: client.owner,
            client: client.id,
            lines: [{ sku: chosen.id + ':' + variant, qty: 1 }],
          },
        },
        {
          type: 'mensaje',
          value: {
            client: client.id,
            kind: 'Cliente',
            channel: 'WhatsApp',
            text: 'Hola. Quiero ' + chosen.name + ' ' + variant + '. La vi en la web.',
          },
        },
      ])
    )
      send(true)
  }
  return (
    <div className={'goo-store ' + value.theme.toLowerCase()}>
      <header>
        <b>{s.google.name}</b>
        <span>
          <MapPin />
          {s.google.address}
        </span>
      </header>
      <section className="goo-hero">
        <div>
          <h1>{value.title}</h1>
          <p>{value.intro}</p>
          <button
            className="goo-cta"
            onClick={(e) =>
              e.currentTarget
                .closest('.goo-store')!
                .querySelector('.goo-shelf')!
                .scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            }
          >
            Ver prendas
          </button>
        </div>
        {products[0] && <ProductArt p={products[0]} size={300} />}
      </section>
      <section className="goo-shelf">
        {products.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              choose(p)
              send(false)
            }}
          >
            <span>
              <ProductArt p={p} size={150} />
            </span>
            <b>{p.name}</b>
            <em>{money(p.price)}</em>
          </button>
        ))}
      </section>
      {good.length > 0 && (
        <section className="goo-quotes">
          {good.map((r) => (
            <blockquote key={r.id}>
              <Stars n={r.stars} />
              <p>{r.text}</p>
              <cite>{r.author}</cite>
            </blockquote>
          ))}
        </section>
      )}
      {faqs.length > 0 && (
        <section className="goo-faqs">
          <h2>Antes de venir</h2>
          {faqs.map((x) => (
            <details key={x.q}>
              <summary>{x.q}</summary>
              <p>{x.a}</p>
            </details>
          ))}
        </section>
      )}
      <footer>
        <b>{s.google.name}</b>
        <span>{s.google.address}</span>
        {second(s) && <span>{second(s)!.address}</span>}
        <span>{s.google.hours}</span>
        <span>{s.google.phone}</span>
      </footer>
      {chosen && (
        <Modal title={sent ? 'Listo' : chosen.name} close={() => choose(undefined)}>
          {sent ? (
            <div className="goo-sent" role="status">
              <Check />
              <p>Recibimos tu pedido. Te escribimos por WhatsApp para confirmar.</p>
              <Button tone="primary" onClick={() => choose(undefined)}>
                Seguir viendo
              </Button>
            </div>
          ) : (
            <form onSubmit={submit(order)}>
              <div className="goo-chosen">
                <ProductArt p={chosen} size={110} />
                <strong>{money(chosen.price)}</strong>
              </div>
              <Select label="Talla y color" name="variant">
                {chosen.variants
                  .filter((v) => stock(s, chosen.id + ':' + v) > 0)
                  .map((v) => (
                    <option key={v}>{v}</option>
                  ))}
              </Select>
              <Field label="Tu nombre" name="name" required autoComplete="name" />
              <Field label="Tu WhatsApp" name="phone" type="tel" required minLength={7} autoComplete="tel" />
              <Field label="Quiero recibir novedades por WhatsApp" name="consent" type="checkbox" />
              <Button type="submit" tone="primary">
                <MessageCircle />
                Apartar por WhatsApp
              </Button>
            </form>
          )}
        </Modal>
      )}
    </div>
  )
}
function Old() {
  const s = useStore()
  return (
    <div className="goo-old" aria-label="Web anterior">
      <h1>{s.google.name}</h1>
      <hr />
      <p>{extraOf(s, 'webAnterior', '').replace(s.google.name + '. ', '')}</p>
      <p>Bienvenidos a nuestra pagina web.</p>
      <p>
        <u>Inicio</u> | <u>Nosotros</u> | <u>Contacto</u>
      </p>
      <p>Para precios enviar un correo.</p>
      <small>Ultima actualizacion: 2017</small>
    </div>
  )
}
function Web() {
  const s = useStore(),
    live = site(s),
    [v, set] = useState<Site>(live ?? defaultSite(s)),
    [side, show] = useState<'antes' | 'despues'>(live ? 'despues' : 'antes'),
    [adding, add] = useState(false),
    changed = JSON.stringify(v) !== JSON.stringify(live)
  return (
    <div className="goo-web">
      <div className="goo-browser">
        <div className="goo-address">
          <i />
          <i />
          <i />
          <span>{side === 'antes' ? 'tu web anterior' : webAddress}</span>
          {live && (
            <a className="icon-btn" aria-label="Abrir la web" href="#google/publico/web">
              <ExternalLink />
            </a>
          )}
        </div>
        <div className="goo-screen" key={side}>
          {side === 'antes' ? <Old /> : <Store value={v} preview />}
        </div>
      </div>
      <div className="stack">
        <Segment
          label="Comparar"
          value={side}
          onChange={show}
          options={[
            ['antes', 'Antes'],
            ['despues', 'Después'],
          ]}
        />
        <Card className="stack">
          {side === 'antes' ? (
            <>
              <h2>Por qué no vende</h2>
              <ul className="goo-why">
                {[
                  'No muestra prendas ni precios',
                  'No dice dónde queda ni a qué hora abre',
                  'Pide un correo para responder',
                  'No se adapta al teléfono',
                ].map((x) => (
                  <li key={x}>
                    <X />
                    {x}
                  </li>
                ))}
              </ul>
              <Button tone="primary" onClick={() => show('despues')}>
                <Sparkles />
                Rescatar mi web
              </Button>
              <AIPrice />
            </>
          ) : (
            <>
              <label className="field">
                Título
                <textarea
                  rows={2}
                  maxLength={70}
                  value={v.title}
                  onChange={(e) => set({ ...v, title: e.target.value })}
                />
              </label>
              <label className="field">
                Texto
                <textarea
                  rows={2}
                  maxLength={140}
                  value={v.intro}
                  onChange={(e) => set({ ...v, intro: e.target.value })}
                />
              </label>
              <Segment
                label="Estilo"
                value={v.theme}
                onChange={(theme) => set({ ...v, theme })}
                options={[
                  ['Arena', 'Arena'],
                  ['Claro', 'Claro'],
                  ['Noche', 'Noche'],
                ]}
              />
              <Button onClick={() => add(true)}>
                <Pencil />
                Elegir prendas ({v.products.length})
              </Button>
              <Button
                tone="primary"
                disabled={!changed || !v.title.trim() || !v.products.length}
                onClick={() =>
                  dispatch(
                    [put('sitio', v), { type: 'perfilGoogle', value: { web: webAddress } }],
                    live ? 'Web actualizada' : 'Tu web está al aire y enlazada a tu perfil',
                  )
                }
              >
                <Globe />
                {live ? (changed ? 'Publicar cambios' : 'Publicada') : 'Publicar web'}
              </Button>
              {live && (
                <Confirm
                  label="Quitar del aire"
                  action={() =>
                    dispatch(
                      [put('sitio', undefined), { type: 'perfilGoogle', value: { web: '' } }],
                      'La web ya no está al aire',
                    )
                  }
                >
                  Los clientes que abran el enlace dejarán de ver tu tienda.
                </Confirm>
              )}
            </>
          )}
        </Card>
      </div>
      {adding && (
        <Modal title="Prendas de la portada" close={() => add(false)}>
          <div className="goo-catalog one">
            {s.products
              .filter((p) => visible(s, p))
              .map((p) => (
                <label key={p.id} className={v.products.includes(p.id) ? 'on' : ''}>
                  <ProductArt p={p} size={46} />
                  <span>
                    <b>{p.name}</b>
                    <small>{money(p.price)}</small>
                  </span>
                  <input
                    type="checkbox"
                    aria-label={p.name}
                    checked={v.products.includes(p.id)}
                    onChange={() =>
                      set({
                        ...v,
                        products: v.products.includes(p.id)
                          ? v.products.filter((x) => x !== p.id)
                          : [...v.products, p.id],
                      })
                    }
                  />
                </label>
              ))}
          </div>
        </Modal>
      )}
    </div>
  )
}

function AdText({ p, value, copy }: { p: Product; value: Search; copy: string }) {
  const s = useStore()
  return (
    <div className="goo-ad">
      <small>
        <b>Patrocinado</b>
      </small>
      <span className="row">
        <i>{s.google.name.slice(0, 1)}</i>
        <span>
          {s.google.name}
          <small>{s.google.web || webAddress}</small>
        </span>
      </span>
      <h3>{value.titles.filter(Boolean).slice(0, 2).join(' | ')}</h3>
      <p>
        {copy}. {p.name} a {money(p.price)}. {s.google.address}.
      </p>
    </div>
  )
}
function NewAd({ close }: { close: () => void }) {
  const s = useStore(),
    first = s.products.find((p) => visible(s, p) && !ads(s).some((a) => a.ad.product === p.id))!,
    [id, pick] = useState(first.id),
    p = byId(s.products, id),
    [v, set] = useState<Search>(suggestSearch(s, first)),
    [copy, write] = useState('Mira tallas y apártala por WhatsApp'),
    [cap, limit] = useState('30'),
    each = p.price - p.cost - Math.round((p.price * s.settings.commission) / 100),
    amount = Math.round(+cap * 100),
    valid =
      amount >= 500 &&
      amount <= cash(s, 'Todas') &&
      v.titles.some((x) => x.trim()) &&
      v.words.length > 0 &&
      copy.trim()
  const words = (key: 'words' | 'exclude', label: string) => (
    <label className="field">
      {label}
      <textarea
        rows={2}
        defaultValue={v[key].join(', ')}
        key={id + key}
        onChange={(e) =>
          set({
            ...v,
            [key]: e.target.value
              .split(/[,\n]/)
              .map((x) => x.trim())
              .filter(Boolean),
          })
        }
      />
    </label>
  )
  function save(live: boolean) {
    const st = getState(),
      ad = 'AD' + (st.seq + 1),
      name = p.name + ' · Búsqueda'
    if (
      !dispatch([
        {
          type: 'guardar',
          collection: 'ads',
          value: {
            id: ad,
            name,
            product: p.id,
            network: 'Google',
            audience: v.words.join(', '),
            cap: amount,
            spend: 0,
            approved: false,
            paused: false,
            copy: copy.trim(),
          },
        },
        put('anuncios', { ...extraOf<Record<string, Search>>(st, 'anuncios', {}), [ad]: v }),
        { type: 'solicitar', kind: 'Anuncio', ref: ad, title: 'Publicar ' + name },
      ])
    )
      return
    if (live) {
      const wait = getState().approvals.find((a) => a.ref === ad && a.status === 'Pendiente')!
      if (!dispatch({ type: 'aprobar', id: wait.id }, 'Anuncio publicado con tope de ' + money(amount)))
        return
    } else notify('Quedó por aprobar')
    close()
  }
  return (
    <Modal title="Anuncio de búsqueda" close={close} wide>
      <div className="goo-new">
        <div className="stack">
          <ProductPicker
            label="Prenda"
            value={id}
            onChange={(e) => {
              pick(e.target.value)
              set(suggestSearch(s, byId(s.products, e.target.value)))
            }}
          />
          {[0, 1, 2].map((i) => (
            <Field
              key={i}
              label={'Título ' + (i + 1)}
              maxLength={30}
              value={v.titles[i] ?? ''}
              onChange={(e) =>
                set({ ...v, titles: [0, 1, 2].map((j) => (j === i ? e.target.value : (v.titles[j] ?? ''))) })
              }
            />
          ))}
          <Field label="Texto" maxLength={60} value={copy} onChange={(e) => write(e.target.value)} />
          {words('words', 'Aparecer cuando busquen')}
          {words('exclude', 'No aparecer cuando digan')}
        </div>
        <div className="stack">
          <AdText p={p} value={v} copy={copy} />
          <Field
            label="Tope total en $"
            type="number"
            min={5}
            step="1"
            value={cap}
            onChange={(e) => limit(e.target.value)}
          />
          <div className="inset">
            {amount > cash(s, 'Todas') ? (
              <p className="warn">Tienes {money(cash(s, 'Todas'))} en caja.</p>
            ) : (
              <p>
                Cada venta te deja {money(each)}. Necesitas{' '}
                <b>{Math.ceil((amount || 0) / Math.max(1, each))}</b> para recuperar el tope.
              </p>
            )}
            {stock(s, p.id) < Math.ceil((amount || 0) / Math.max(1, each)) && (
              <p className="warn">Solo quedan {Math.max(0, stock(s, p.id))}. Repón antes o baja el tope.</p>
            )}
          </div>
          <Button tone="primary" disabled={!valid || !visible(s, p)} onClick={() => save(true)}>
            Aprobar y publicar
          </Button>
          <Button disabled={!valid} onClick={() => save(false)}>
            Dejar por aprobar
          </Button>
          <AIPrice />
        </div>
      </div>
    </Modal>
  )
}
function Ads({ create }: { create: boolean }) {
  const s = useStore(),
    list = ads(s),
    [making, make] = useState(create)
  useEffect(() => make(create), [create])
  const close = () => {
    make(false)
    if (create) go('google', 'anuncios')
  }
  return (
    <div className="stack">
      <div className="spread">
        <p className="muted">Apareces justo cuando alguien busca lo que vendes. Se mide por ganancia.</p>
        <Button tone="primary" onClick={() => make(true)}>
          <Plus />
          Nuevo anuncio
        </Button>
      </div>
      {list.map(({ ad, orders, sold, profit, status, search: v }) => (
        <Card key={ad.id} className="goo-campaign">
          <AdText p={byId(s.products, ad.product)} value={v} copy={ad.copy} />
          <div className="stack">
            <div className="spread">
              <h2>{ad.name}</h2>
              <Badge className={status === 'Activa' ? '' : 'amber'}>{status}</Badge>
            </div>
            <div className="goo-figures">
              <div>
                <span>Ganancia</span>
                <b className={profit < 0 ? 'warn' : ''}>{money(profit)}</b>
              </div>
              <div>
                <span>Vendido</span>
                <b>{money(sold)}</b>
              </div>
              <div>
                <span>Ventas</span>
                <b>{orders}</b>
              </div>
            </div>
            <div>
              <div className="spread">
                <span className="muted">Gastado</span>
                <span>
                  {money(ad.spend)} de {money(ad.cap)}
                </span>
              </div>
              <Meter value={ad.spend} max={ad.cap} label="Gasto" />
            </div>
            <div className="goo-words">
              {v.words.map((w) => (
                <span key={w}>{w}</span>
              ))}
              {v.exclude.map((w) => (
                <s key={w}>{w}</s>
              ))}
            </div>
            <div className="row">
              <a className="btn" href={'#anuncios/campanas/' + ad.id}>
                Ver resultados
              </a>
              {ad.approved && (
                <Button
                  onClick={() =>
                    dispatch(
                      { type: 'guardar', collection: 'ads', value: { ...ad, paused: !ad.paused } },
                      ad.paused ? 'Anuncio reanudado' : 'Anuncio en pausa',
                    )
                  }
                >
                  {ad.paused ? 'Reanudar' : 'Pausar'}
                </Button>
              )}
              {!ad.approved && (
                <a className="btn primary" href="#aprobar">
                  Revisar
                </a>
              )}
            </div>
          </div>
        </Card>
      ))}
      {making && <NewAd close={close} />}
    </div>
  )
}

/** Donde llega el cliente al escanear el QR del mostrador. */
function LeaveReview() {
  const s = useStore(),
    [stars, rate] = useState(0),
    [done, finish] = useState(false)
  return (
    <div className="goo-leave">
      {done ? (
        <div className="goo-sent" role="status">
          <Check />
          <h1>Gracias por contarlo</h1>
          <p>{s.google.name} ya puede leer tu reseña.</p>
        </div>
      ) : (
        <form
          onSubmit={submit((d) => {
            if (!stars) return notify('Elige las estrellas', true)
            if (
              dispatch({
                type: 'guardar',
                collection: 'reviews',
                value: {
                  id: 'G' + (getState().seq + 10),
                  author: str(d, 'name'),
                  stars,
                  text: str(d, 'text'),
                  reply: '',
                  published: false,
                },
              })
            )
              finish(true)
          })}
        >
          <b>{s.google.name}</b>
          <h1>¿Cómo te fue?</h1>
          <div className="goo-rate" role="group" aria-label="Estrellas">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={n + (n === 1 ? ' estrella' : ' estrellas')}
                aria-pressed={stars === n}
                onClick={() => rate(n)}
              >
                <Star className={n <= stars ? 'on' : ''} />
              </button>
            ))}
          </div>
          <label className="field">
            Cuéntalo
            <textarea name="text" rows={4} required maxLength={400} />
          </label>
          <Field label="Tu nombre" name="name" required autoComplete="name" />
          <Button type="submit" tone="primary">
            Publicar reseña
          </Button>
        </form>
      )}
    </div>
  )
}

const sections = ['perfil', 'resenas', 'catalogo', 'busquedas', 'web', 'anuncios']
export default function Google() {
  const s = useStore(),
    [, tab = '', id] = useRoute(),
    wait = s.reviews.filter((r) => !r.published).length
  if (tab === 'publico') {
    if (id === 'resena') return <LeaveReview />
    const v = site(s)
    return v ? (
      <Store value={v} />
    ) : (
      <Empty title="Esta web todavía no está al aire">
        <a className="btn" href="#google/web">
          Preparar la web
        </a>
      </Empty>
    )
  }
  return (
    <div className="goo">
      <Header title="Google" subtitle="Que te encuentren cuando buscan lo que vendes" />
      <Tabs
        active={sections.includes(tab) ? 'google/' + tab : 'google'}
        items={{
          google: 'Diagnóstico',
          'google/perfil': 'Perfil',
          'google/resenas': wait ? 'Reseñas (' + wait + ')' : 'Reseñas',
          'google/catalogo': 'Catálogo',
          'google/busquedas': 'Búsquedas',
          'google/web': 'Web',
          'google/anuncios': 'Anuncios',
        }}
      />
      {tab === 'perfil' ? (
        <Profile />
      ) : tab === 'resenas' ? (
        <Reviews id={id} />
      ) : tab === 'catalogo' ? (
        <Catalog />
      ) : tab === 'busquedas' ? (
        <Searches />
      ) : tab === 'web' ? (
        <Web />
      ) : tab === 'anuncios' ? (
        <Ads create={id === 'nuevo'} />
      ) : (
        <Diagnosis />
      )}
    </div>
  )
}
