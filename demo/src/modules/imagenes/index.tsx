import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ImagePlus,
  Images,
  Layers,
  Pencil,
  Play,
  RectangleVertical,
  Send,
  Smartphone,
  Square,
  Trash2,
  Users,
} from 'lucide-react'
import {
  AIPrice,
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Header,
  IconButton,
  Modal,
  PieceView,
  ProductPicker,
  Segment,
  Select,
  Tabs,
  brandOf,
  byId,
  date,
  dateKey,
  dispatch,
  extra,
  getState,
  go,
  looks,
  matches,
  money,
  notify,
  pieceOf,
  setExtra,
  str,
  submit,
  usePhone,
  useRoute,
  useStore,
  Filter,
} from '../../core'
import type { Action, Asset, Brand, Format, State } from '../../core'
import { audienceNames, channels, oldPrice, slots, statusOf, titles, usedIn, versionsOf, week } from './logic'
import type { Slot } from './logic'
import { canRecord, downloadImage, downloadVideo, readPhoto } from './media'
import './imagenes.css'

const kinds: [Format, typeof Square, string][] = [
  ['Imagen', RectangleVertical, 'Publicación'],
  ['Carrusel', Layers, '4 láminas'],
  ['Historia', Smartphone, 'Pantalla completa'],
  ['Video', Play, '8 segundos'],
]
const waiting = (s: State, id: string) =>
  s.approvals.find((a) => a.kind === 'Pieza' && a.ref === id && a.status === 'Pendiente')
function approve(ids: string[], message: string) {
  const ask = ids.filter((id) => !waiting(getState(), id))
  if (
    ask.length &&
    !dispatch(
      ask.map((id) => ({
        type: 'solicitar',
        kind: 'Pieza',
        ref: id,
        title: 'Revisar ' + byId(getState().assets, id).name,
      })),
    )
  )
    return false
  return !!dispatch(
    ids.map((id) => ({ type: 'aprobar', id: waiting(getState(), id)!.id })),
    message,
  )
}
/** Vista grande con láminas o reproducción. */
function Stage({ asset, slide, turn }: { asset: Asset; slide: number; turn: (n: number) => void }) {
  const s = useStore(),
    many = asset.format === 'Carrusel'
  return (
    <div className={'img-stage ' + asset.format.toLowerCase()}>
      <PieceView
        piece={pieceOf(s, asset)}
        format={asset.format}
        slide={many ? slide : 0}
        play={asset.format === 'Video'}
        scale={0.7}
      />
      {many && (
        <div className="img-turn">
          <IconButton label="Lámina anterior" disabled={!slide} onClick={() => turn(slide - 1)}>
            <ChevronLeft />
          </IconButton>
          <span aria-live="polite">{slide + 1} de 4</span>
          <IconButton label="Lámina siguiente" disabled={slide === 3} onClick={() => turn(slide + 1)}>
            <ChevronRight />
          </IconButton>
        </div>
      )}
    </div>
  )
}
function Save({ asset }: { asset: Asset }) {
  const s = useStore(),
    [progress, set] = useState<number>(),
    stop = useRef<AbortController | undefined>(undefined)
  useEffect(() => () => stop.current?.abort(), [])
  async function run() {
    try {
      if (asset.format !== 'Video') {
        const n = await downloadImage(asset.name, pieceOf(s, asset), asset.format)
        return notify(n > 1 ? 'Descargamos las ' + n + ' láminas' : 'Imagen descargada')
      }
      if (!canRecord()) throw Error('Este navegador no puede guardar el video. Prueba en Chrome.')
      stop.current = new AbortController()
      set(0)
      if (await downloadVideo(asset.name, pieceOf(s, asset), set, stop.current.signal))
        notify('Video descargado')
    } catch (e) {
      notify((e as Error).message, true)
    } finally {
      set(undefined)
    }
  }
  return progress === undefined ? (
    <Button onClick={run}>
      <Download />
      Descargar
    </Button>
  ) : (
    <Button onClick={() => stop.current?.abort()}>
      <i className="img-progress" style={{ '--n': progress } as React.CSSProperties} />
      Grabando {Math.round(progress * 100)} %
    </Button>
  )
}

function Studio({ from }: { from?: string }) {
  const s = useStore(),
    phone = usePhone(),
    base = s.assets.find((a) => a.id === from),
    [a, set] = useState<Asset>(() => {
      const p = byId(s.products, base?.product ?? (s.products.some((x) => x.id === from) ? from! : 'L103'))
      return base
        ? { ...base, id: 'nueva', base: base.base ?? base.id }
        : {
            id: 'nueva',
            name: '',
            product: p.id,
            format: 'Imagen',
            copy: titles(s, p)[0],
            approved: false,
            profile: 'Todos',
            look: 'Editorial',
            variant: p.variants[0],
          }
    }),
    [slide, turn] = useState(0),
    [tool, use] = useState<'texto' | 'estilo' | 'publico'>('texto'),
    [saving, save] = useState(false),
    [pack, choosePack] = useState<Format[]>(['Imagen', 'Carrusel', 'Historia', 'Video']),
    [people, choosePeople] = useState<string[]>([]),
    file = useRef<HTMLInputElement>(null),
    p = byId(s.products, a.product),
    change = (v: Partial<Asset>) => set({ ...a, ...v }),
    wrong = oldPrice(s, a)
  function store(formats: Format[], who: string[], ok: boolean) {
    const seq = getState().seq,
      ids: string[] = [],
      actions: Action[] = []
    for (const format of formats)
      for (const profile of who) {
        const id = 'B' + (seq + 10 + ids.length)
        ids.push(id)
        actions.push({
          type: 'guardar',
          collection: 'assets',
          value: {
            ...a,
            id,
            name: p.name + ' · ' + format + (who.length > 1 ? ' · ' + profile : ''),
            format,
            profile,
            copy: who.length > 1 && profile !== a.profile ? titles(s, p, profile)[0] : a.copy,
            approved: false,
            base: a.base ?? (ids.length > 1 ? ids[0] : undefined),
          },
        })
      }
    if (!dispatch(actions)) return
    if (ok) {
      if (!approve(ids, ids.length > 1 ? ids.length + ' piezas listas para usar' : 'Pieza lista para usar'))
        return
    } else if (
      !dispatch(
        ids.map((id) => ({
          type: 'solicitar',
          kind: 'Pieza',
          ref: id,
          title: 'Revisar ' + byId(getState().assets, id).name,
        })),
        'Quedó por aprobar',
      )
    )
      return
    go('imagenes', 'biblioteca')
  }
  return (
    <div className="img-studio">
      <div className="img-canvas">
        <div className="img-kinds" role="group" aria-label="Formato">
          {kinds.map(([k, Icon, text]) => (
            <button
              key={k}
              aria-pressed={a.format === k}
              onClick={() => {
                change({ format: k })
                turn(0)
              }}
            >
              <Icon />
              <b>{k}</b>
              <small>{text}</small>
            </button>
          ))}
        </div>
        <Stage asset={a} slide={slide} turn={turn} />
      </div>
      <div className="img-panel">
        <div className="img-source">
          <ProductPicker
            label="Prenda"
            value={a.product}
            onChange={(e) => {
              const next = byId(s.products, e.target.value)
              change({
                product: next.id,
                variant: next.variants[0],
                photo: undefined,
                copy: titles(s, next, a.profile)[0],
                detail: undefined,
              })
            }}
          />
          <div className="row">
            <Button onClick={() => file.current!.click()}>
              <ImagePlus />
              {a.photo ? 'Cambiar foto' : 'Usar mi foto'}
            </Button>
            {a.photo && (
              <Button tone="ghost" onClick={() => change({ photo: undefined })}>
                Quitar foto
              </Button>
            )}
          </div>
          <input
            ref={file}
            type="file"
            accept="image/*"
            hidden
            aria-label="Foto de la prenda"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try {
                change({ photo: await readPhoto(f) })
                notify('Foto lista. La prenda queda tal cual.')
              } catch (x) {
                notify((x as Error).message, true)
              }
            }}
          />
        </div>
        <Segment
          label="Herramientas"
          value={tool}
          onChange={use}
          options={[
            ['texto', 'Texto'],
            ['estilo', 'Estilo'],
            ['publico', 'Público'],
          ]}
        />
        {tool === 'texto' && (
          <div className="stack">
            <label className="field">
              Título
              <textarea
                rows={2}
                maxLength={60}
                value={a.copy}
                onChange={(e) => change({ copy: e.target.value })}
              />
            </label>
            <div className="img-ideas">
              {titles(s, p, a.profile).map((t) => (
                <button key={t} aria-pressed={a.copy === t} onClick={() => change({ copy: t })}>
                  {t}
                </button>
              ))}
            </div>
            <Field
              label={
                a.format === 'Carrusel' || a.format === 'Video'
                  ? 'Detalle de la segunda escena'
                  : 'Detalle (carrusel y video)'
              }
              maxLength={60}
              value={a.detail ?? ''}
              placeholder="Tela fresca con botones de nácar"
              onChange={(e) => change({ detail: e.target.value || undefined })}
            />
            <p className="img-price">
              <b>{money(p.price)}</b>
              <span>Sale de Inventario y cambia solo.</span>
            </p>
            {wrong !== undefined && (
              <p className="warn">
                El texto dice {money(wrong)} y {p.name} cuesta {money(p.price)}.
              </p>
            )}
          </div>
        )}
        {tool === 'estilo' && (
          <div className="stack">
            <div className="img-looks">
              {looks.map((l) => (
                <button
                  key={l}
                  aria-pressed={(a.look ?? 'Editorial') === l}
                  onClick={() => change({ look: l })}
                >
                  <PieceView
                    piece={pieceOf(s, { ...a, look: l })}
                    format={a.format === 'Historia' || a.format === 'Video' ? 'Historia' : 'Imagen'}
                    scale={0.2}
                  />
                  {l}
                </button>
              ))}
            </div>
            {!a.photo && (
              <Select
                label="Color de la prenda"
                value={a.variant ?? p.variants[0]}
                onChange={(e) => change({ variant: e.target.value })}
              >
                {p.variants
                  .filter((v, i, l) => l.findIndex((x) => x.split(' · ')[1] === v.split(' · ')[1]) === i)
                  .map((v) => (
                    <option key={v} value={v}>
                      {v.split(' · ')[1]}
                    </option>
                  ))}
              </Select>
            )}
            <a className="link" href="#imagenes/marca">
              Cambiar colores de la marca
            </a>
          </div>
        )}
        {tool === 'publico' && (
          <div className="stack">
            <Select
              label="Pensada para"
              value={a.profile}
              onChange={(e) => change({ profile: e.target.value, copy: titles(s, p, e.target.value)[0] })}
            >
              {audienceNames(s).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
            <p className="muted">Al guardar puedes crear una pieza distinta para cada tipo de cliente.</p>
          </div>
        )}
        <div className="img-actions">
          <Button tone="primary" disabled={!a.copy.trim()} onClick={() => save(true)}>
            <Images />
            Crear campaña completa
          </Button>
          <div className="row">
            <Button disabled={!a.copy.trim()} onClick={() => store([a.format as Format], [a.profile], true)}>
              <Check />
              Guardar esta
            </Button>
            <Save asset={{ ...a, name: p.name + ' ' + a.format }} />
          </div>
          <AIPrice />
        </div>
      </div>
      {saving && (
        <Modal title="De una prenda a la campaña" close={() => save(false)} wide>
          <div className="img-pack">
            {kinds.map(([k]) => (
              <button
                key={k}
                aria-pressed={pack.includes(k)}
                onClick={() => choosePack(pack.includes(k) ? pack.filter((x) => x !== k) : [...pack, k])}
              >
                <PieceView
                  piece={pieceOf(s, { ...a, format: k })}
                  format={k}
                  play={k === 'Video'}
                  scale={0.28}
                />
                <span>
                  {pack.includes(k) && <Check />}
                  {k}
                </span>
              </button>
            ))}
          </div>
          <div>
            <b>
              <Users className="img-inline" /> También una versión para
            </b>
            <div className="img-ideas">
              {audienceNames(s)
                .filter((x) => x !== a.profile)
                .map((x) => (
                  <button
                    key={x}
                    aria-pressed={people.includes(x)}
                    onClick={() =>
                      choosePeople(people.includes(x) ? people.filter((y) => y !== x) : [...people, x])
                    }
                  >
                    {x}
                  </button>
                ))}
            </div>
          </div>
          <div className={phone ? 'stack' : 'row'}>
            <Button
              tone="primary"
              disabled={!pack.length}
              onClick={() =>
                store(
                  kinds.map(([k]) => k).filter((k) => pack.includes(k)),
                  [a.profile, ...people],
                  true,
                )
              }
            >
              Crear {pack.length * (people.length + 1)} piezas
            </Button>
            <Button
              disabled={!pack.length}
              onClick={() =>
                store(
                  kinds.map(([k]) => k).filter((k) => pack.includes(k)),
                  [a.profile, ...people],
                  false,
                )
              }
            >
              Dejar por aprobar
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Library() {
  const s = useStore(),
    [q, set] = useState(''),
    [show, filter] = useState('Todas'),
    list = s.assets.filter(
      (a) =>
        (show === 'Todas' || a.format === show || statusOf(s, a) === show) &&
        matches(q, a.name, a.copy, a.profile),
    )
  return (
    <div className="stack">
      <div className="img-filter">
        <Filter value={q} onChange={set} placeholder="Buscar pieza" />
        <div className="img-ideas">
          {['Todas', 'Por aprobar', 'Imagen', 'Carrusel', 'Historia', 'Video'].map((x) => (
            <button key={x} aria-pressed={show === x} onClick={() => filter(x)}>
              {x}
            </button>
          ))}
        </div>
      </div>
      <div className="img-grid">
        {list.map((a) => {
          const status = statusOf(s, a)
          return (
            <a key={a.id} href={'#imagenes/biblioteca/' + a.id}>
              <span className="img-thumb">
                <PieceView piece={pieceOf(s, a)} format={a.format} scale={0.32} />
                {a.format !== 'Imagen' && (
                  <i>
                    {a.format === 'Video' ? <Play /> : a.format === 'Carrusel' ? <Layers /> : <Smartphone />}
                  </i>
                )}
              </span>
              <b>{byId(s.products, a.product).name}</b>
              <small>
                {a.format} · {a.profile}
              </small>
              {status !== 'Aprobada' && <Badge className="amber">{status}</Badge>}
            </a>
          )
        })}
      </div>
      {!list.length && <Empty title="No encontramos piezas" />}
    </div>
  )
}
function Detail({ a }: { a: Asset }) {
  const s = useStore(),
    [slide, turn] = useState(0),
    [using, use] = useState(false),
    [planning, plan] = useState(false),
    status = statusOf(s, a),
    used = usedIn(s, a.id),
    versions = versionsOf(s, a).filter((x) => x.id !== a.id),
    p = byId(s.products, a.product),
    ads = s.ads.filter((x) => x.product === a.product && x.asset !== a.id),
    pages = s.pages.filter((x) => x.product === a.product && x.asset !== a.id),
    promos = s.promos.filter((x) => !x.sent && x.asset !== a.id)
  return (
    <div className="stack">
      <Button tone="ghost" className="img-back" onClick={() => go('imagenes', 'biblioteca')}>
        <ArrowLeft />
        Biblioteca
      </Button>
      <div className="img-studio">
        <div className="img-canvas">
          <Stage asset={a} slide={slide} turn={turn} />
        </div>
        <div className="img-panel">
          <div>
            <Badge className={status === 'Aprobada' ? '' : 'amber'}>{status}</Badge>
            <h1>{a.copy}</h1>
            <p className="muted">
              {p.name} · {a.format} · {a.profile}
            </p>
          </div>
          {a.approved ? (
            <div className="img-actions">
              <Button tone="primary" onClick={() => use(true)}>
                <Send />
                Usar pieza
              </Button>
              <div className="row">
                <Save asset={a} />
                <Button onClick={() => plan(true)}>
                  <CalendarPlus />
                  Programar
                </Button>
              </div>
            </div>
          ) : (
            <div className="row">
              <Button tone="primary" onClick={() => approve([a.id], 'Pieza aprobada')}>
                <Check />
                Aprobar
              </Button>
              {waiting(s, a.id) && (
                <Button
                  onClick={() =>
                    dispatch({ type: 'rechazar', id: waiting(s, a.id)!.id }, 'Devuelta a borrador')
                  }
                >
                  Devolver
                </Button>
              )}
            </div>
          )}
          <Button onClick={() => go('imagenes', 'crear', a.id)}>
            <Copy />
            Crear otra versión
          </Button>
          <Card>
            <h3>Se está usando en</h3>
            {used.map((u) => (
              <a className="link" key={u.href + u.label} href={u.href}>
                {u.label}
              </a>
            ))}
            {!used.length && <p className="muted">Todavía en ningún lugar.</p>}
          </Card>
          {versions.length > 0 && (
            <Card>
              <h3>Otras versiones</h3>
              <div className="img-versions">
                {versions.map((v) => (
                  <a key={v.id} href={'#imagenes/biblioteca/' + v.id} aria-label={v.name}>
                    <PieceView piece={pieceOf(s, v)} format={v.format} scale={0.18} />
                    <small>{v.format}</small>
                  </a>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
      {using && (
        <Modal title="¿Dónde la usamos?" close={() => use(false)}>
          {pages.map((x) => (
            <Button
              key={x.id}
              onClick={() =>
                dispatch(
                  { type: 'guardar', collection: 'pages', value: { ...x, asset: a.id } },
                  'La página ya tiene la nueva imagen',
                ) && use(false)
              }
            >
              Página: {x.name}
            </Button>
          ))}
          {ads.map((x) => (
            <Button
              key={x.id}
              onClick={() =>
                dispatch(
                  { type: 'guardar', collection: 'ads', value: { ...x, asset: a.id } },
                  'Anuncio actualizado. Falta tu aprobación.',
                ) && use(false)
              }
            >
              Anuncio: {x.name}
            </Button>
          ))}
          {promos.map((x) => (
            <Button
              key={x.id}
              onClick={() =>
                dispatch(
                  { type: 'guardar', collection: 'promos', value: { ...x, asset: a.id } },
                  'Promoción actualizada',
                ) && use(false)
              }
            >
              Promoción: {x.name}
            </Button>
          ))}
          {!pages.length && !ads.length && !promos.length && (
            <p>No hay páginas ni anuncios de {p.name} sin esta pieza.</p>
          )}
          <a className="btn" href="#anuncios/nueva">
            Crear un anuncio nuevo
          </a>
        </Modal>
      )}
      {planning && <Plan asset={a.id} close={() => plan(false)} />}
    </div>
  )
}

function Plan({ asset, day, close }: { asset?: string; day?: string; close: () => void }) {
  const s = useStore()
  return (
    <Modal title="Programar pieza" close={close}>
      <form
        onSubmit={submit((d) => {
          const v: Slot = {
            id: 'K' + Date.now(),
            asset: asset ?? str(d, 'asset'),
            date: str(d, 'date'),
            channel: str(d, 'channel'),
            done: false,
          }
          if (
            setExtra(
              'imagenes',
              'calendario',
              [...slots(s), v],
              'Programada para el ' + date(Date.parse(v.date + 'T12:00:00-04:00')),
            )
          )
            close()
        })}
      >
        {!asset && (
          <Select label="Pieza" name="asset">
            {s.assets
              .filter((a) => a.approved)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {a.copy}
                </option>
              ))}
          </Select>
        )}
        <Field
          label="Día"
          name="date"
          type="date"
          required
          min={dateKey(s.now)}
          defaultValue={day ?? dateKey(s.now)}
        />
        <Select label="Dónde" name="channel">
          {channels.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Button type="submit" tone="primary">
          Programar
        </Button>
      </form>
    </Modal>
  )
}
function Calendar() {
  const s = useStore(),
    [page, turn] = useState(0),
    [day, add] = useState<string>(),
    all = slots(s),
    save = (v: Slot[], m: string) => setExtra('imagenes', 'calendario', v, m)
  return (
    <div className="stack">
      <div className="spread">
        <div className="row">
          <IconButton label="Dos semanas antes" onClick={() => turn(page - 1)}>
            <ChevronLeft />
          </IconButton>
          <b>
            {date(week(s, page)[0].at)} al {date(week(s, page)[13].at)}
          </b>
          <IconButton label="Dos semanas después" onClick={() => turn(page + 1)}>
            <ChevronRight />
          </IconButton>
        </div>
        <Button tone="primary" onClick={() => add(dateKey(s.now))}>
          <CalendarPlus />
          Programar
        </Button>
      </div>
      <div className="img-calendar">
        {week(s, page).map((d) => (
          <section
            key={d.key}
            className={(d.key === dateKey(s.now) ? 'today ' : '') + (d.list.length ? '' : 'free')}
          >
            <header>
              <small>
                {new Date(d.at).toLocaleDateString('es-VE', {
                  weekday: 'short',
                  timeZone: 'America/Caracas',
                })}
              </small>
              <b>{+d.key.slice(8)}</b>
            </header>
            {d.list.map((x) => {
              const a = s.assets.find((y) => y.id === x.asset)
              return (
                a && (
                  <article key={x.id} className={x.done ? 'done' : ''}>
                    <a href={'#imagenes/biblioteca/' + a.id} aria-label={a.name}>
                      <PieceView piece={pieceOf(s, a)} format={a.format} scale={0.2} />
                    </a>
                    <div>
                      <small>{x.channel}</small>
                      <b>{byId(s.products, a.product).name}</b>
                      <span className="row">
                        <button
                          className="link"
                          onClick={() =>
                            save(
                              all.map((y) => (y === x ? { ...x, done: !x.done } : y)),
                              x.done ? 'Vuelve a estar pendiente' : 'Marcada como publicada',
                            )
                          }
                        >
                          {x.done ? 'Publicada' : 'Ya la publiqué'}
                        </button>
                        <IconButton
                          label={'Quitar ' + a.name + ' del calendario'}
                          onClick={() =>
                            save(
                              all.filter((y) => y !== x),
                              'Quitada del calendario',
                            )
                          }
                        >
                          <Trash2 />
                        </IconButton>
                      </span>
                    </div>
                  </article>
                )
              )
            })}
            {d.at >= s.now - 1000 && (
              <button
                className="img-add"
                aria-label={'Programar el ' + date(d.at)}
                onClick={() => add(d.key)}
              >
                +
              </button>
            )}
          </section>
        ))}
      </div>
      {day && <Plan day={day} close={() => add(undefined)} />}
    </div>
  )
}

function BrandKit() {
  const s = useStore(),
    saved = extra<Brand>(s, 'imagenes', 'marca', brandOf(s)),
    [b, set] = useState(saved),
    preview = (look: Asset['look'], product: string, copy: string) => ({
      ...pieceOf(s, { id: '', name: '', product, format: 'Imagen', copy, approved: true, profile: '', look }),
      brand: b,
    })
  return (
    <div className="img-studio">
      <div className="img-brand">
        <PieceView piece={preview('Editorial', 'L103', 'Lista en un minuto')} format="Imagen" scale={0.4} />
        <PieceView piece={preview('Cartel', 'L101', 'Fresca toda la jornada')} format="Imagen" scale={0.4} />
        <PieceView piece={preview('Vitrina', 'L108', 'Tu próxima favorita')} format="Imagen" scale={0.4} />
      </div>
      <div className="img-panel">
        <h2>Tu marca en todas las piezas</h2>
        <Field
          label="Nombre"
          maxLength={24}
          value={b.name}
          onChange={(e) => set({ ...b, name: e.target.value })}
        />
        <div className="grid2">
          <Field
            label="Color principal"
            type="color"
            value={b.color}
            onChange={(e) => set({ ...b, color: e.target.value })}
          />
          <Field
            label="Color de fondo"
            type="color"
            value={b.accent}
            onChange={(e) => set({ ...b, accent: e.target.value })}
          />
        </div>
        <div className="img-palettes" role="group" aria-label="Combinaciones">
          {[
            ['#273e5c', '#e7d3b3'],
            ['#17382f', '#f1c9b8'],
            ['#6a2436', '#f3dfd3'],
            ['#1b1c22', '#cfd6e2'],
            ['#3d2f7a', '#e2dcf7'],
          ].map(([color, accent]) => (
            <button
              key={color}
              aria-label={'Combinación ' + color}
              aria-pressed={b.color === color && b.accent === accent}
              style={{ background: `linear-gradient(135deg, ${color} 50%, ${accent} 50%)` }}
              onClick={() => set({ ...b, color, accent })}
            />
          ))}
        </div>
        <Select label="Letra" value={b.font} onChange={(e) => set({ ...b, font: e.target.value })}>
          {['Urbanist', 'Georgia', 'Arial'].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </Select>
        <Button
          tone="primary"
          disabled={!b.name.trim() || JSON.stringify(b) === JSON.stringify(saved)}
          onClick={() => setExtra('imagenes', 'marca', b, 'Todas tus piezas ya usan la nueva marca')}
        >
          Guardar marca
        </Button>
        <p className="muted">Al guardar cambian también las piezas de tus anuncios y páginas.</p>
      </div>
    </div>
  )
}

export default function Creative() {
  const s = useStore(),
    phone = usePhone(),
    route = useRoute(),
    tab = route[1] ?? '',
    a = tab === 'biblioteca' ? s.assets.find((x) => x.id === route[2]) : undefined,
    wait = s.assets.filter((x) => statusOf(s, x) === 'Por aprobar').length
  if (a) return <Detail key={a.id} a={a} />
  return (
    <div className="img">
      <Header
        title="Imágenes y videos"
        subtitle={phone ? s.assets.length + ' piezas' : 'De una foto a toda la campaña, con tu marca'}
      >
        {['biblioteca', 'calendario', 'marca'].includes(tab) && (
          <Button tone="primary" onClick={() => go('imagenes')}>
            <Pencil />
            Crear pieza
          </Button>
        )}
      </Header>
      <Tabs
        active={['biblioteca', 'calendario', 'marca'].includes(tab) ? 'imagenes/' + tab : 'imagenes'}
        items={{
          imagenes: 'Crear',
          'imagenes/biblioteca': wait ? 'Biblioteca (' + wait + ')' : 'Biblioteca',
          'imagenes/calendario': 'Calendario',
          'imagenes/marca': 'Marca',
        }}
      />
      {tab === 'biblioteca' ? (
        <Library />
      ) : tab === 'calendario' ? (
        <Calendar />
      ) : tab === 'marca' ? (
        <BrandKit />
      ) : (
        <Studio key={route[2] ?? ''} from={route[2]} />
      )}
    </div>
  )
}
