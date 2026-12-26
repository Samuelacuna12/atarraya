import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  CircleAlert,
  Heart,
  Lightbulb,
  MessageCircle,
  OctagonPause,
  Play,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Trophy,
} from 'lucide-react'
import {
  AIPrice,
  Badge,
  BarChart,
  Button,
  Card,
  Empty,
  Field,
  Header,
  Heading,
  IconButton,
  Meter,
  Modal,
  PieceView,
  ProductArt,
  Row,
  Segment,
  Select,
  Tabs,
  byId,
  date,
  day,
  dispatch,
  getState,
  go,
  library,
  money,
  pieceOf,
  setExtra,
  stock,
  str,
  submit,
  sum,
  usePhone,
  useRoute,
  useStore,
} from '../../core'
import type { Action, Ad, State } from '../../core'
import {
  analyze,
  autopsy,
  candidates,
  copies,
  extraOf,
  forecast,
  levelOf,
  levels,
  meeting,
  meta,
  result,
  ruleOf,
  suggestProfile,
  tests,
  toBrake,
  weekly,
} from './logic'
import type { Angle, Entry, Lesson, Level, Profile } from './logic'
import './anuncios.css'

const note = (s: State, text: string, ad?: string): Action => ({
  type: 'extra',
  module: 'anuncios',
  key: 'diario',
  value: [{ at: s.now, text, ad }, ...extraOf<Entry[]>(s, 'diario', [])],
})
const pending = (s: State, id: string) =>
  s.approvals.find((a) => a.kind === 'Anuncio' && a.ref === id && a.status === 'Pendiente')
function publish(ids: string[]) {
  const s = getState(),
    ask = ids.filter((id) => !pending(s, id))
  if (
    ask.length &&
    !dispatch(
      ask.map((id) => ({
        type: 'solicitar',
        kind: 'Anuncio',
        ref: id,
        title: 'Publicar ' + byId(s.ads, id).name,
      })),
    )
  )
    return false
  const now = getState()
  return !!dispatch(
    [
      ...ids.map((id): Action => ({ type: 'aprobar', id: pending(now, id)!.id })),
      note(
        now,
        ids
          .map((id) => byId(now.ads, id).name + ' empezó con tope de ' + money(byId(now.ads, id).cap) + '.')
          .join(' '),
        ids[0],
      ),
    ],
    ids.length > 1 ? ids.length + ' anuncios publicados' : 'Anuncio publicado',
  )
}
function pause(ad: Ad, paused: boolean, why = '') {
  const s = getState()
  return dispatch(
    [
      { type: 'guardar', collection: 'ads', value: { ...ad, paused } },
      note(s, (paused ? 'Frené ' : 'Reanudé ') + ad.name + (why ? ': ' + why : '') + '.', ad.id),
    ],
    ad.name + (paused ? ' en pausa' : ' vuelve a estar activa'),
  )
}
const tone = (status: string) => (status === 'Activa' ? '' : status === 'En pausa' ? 'gray' : 'amber')

export function Preview({
  ad,
  place = 'Muro',
}: {
  ad: Pick<Ad, 'copy' | 'product' | 'asset' | 'name'> & { title?: string }
  place?: 'Muro' | 'Historia'
}) {
  const s = useStore(),
    p = byId(s.products, ad.product),
    asset = s.assets.find((a) => a.id === ad.asset && a.approved),
    piece = asset
      ? pieceOf(s, asset)
      : pieceOf(s, {
          id: '',
          name: '',
          product: p.id,
          format: 'Imagen',
          copy: ad.title ?? ad.copy,
          approved: true,
          profile: '',
          look: 'Vitrina',
        })
  return (
    <div className={'ads-post ' + (place === 'Historia' ? 'story' : '')}>
      <header>
        <span>{s.google.name.slice(0, 1)}</span>
        <div>
          <b>{s.google.name}</b>
          <small>Publicidad</small>
        </div>
      </header>
      {place === 'Muro' && <p>{ad.copy}</p>}
      <PieceView
        piece={piece}
        format={place === 'Historia' ? 'Historia' : 'Imagen'}
        scale={0.5}
        label={ad.name}
      />
      <footer>
        <span>
          <small>WHATSAPP</small>
          <b>{p.name}</b>
        </span>
        <span className="ads-cta">Enviar mensaje</span>
      </footer>
      {place === 'Muro' && (
        <div className="ads-react" aria-hidden="true">
          <Heart />
          <MessageCircle />
          <Send />
        </div>
      )}
    </div>
  )
}

function Campaigns() {
  const s = useStore(),
    list = meta(s)
      .map((a) => result(s, a.id))
      .sort((a, b) => b.profit - a.profit),
    brake = toBrake(s),
    spend = sum(list, (x) => x.ad.spend),
    profit = sum(list, (x) => x.profit),
    active = list.filter((x) => x.status === 'Activa').length
  return (
    <div className="stack">
      <section className="ads-bot">
        <div>
          <span className="ads-face">
            <Bot />
          </span>
          <h2>
            {profit >= 0 ? 'Tus anuncios dejaron ' + money(profit) : 'Tus anuncios pierden ' + money(-profit)}
          </h2>
          <p>
            Invertiste {money(spend)}. Ya descontamos el costo de la ropa, las comisiones y la publicidad.
          </p>
          <div className="row">
            <Button tone="primary" onClick={() => go('anuncios', 'nueva')}>
              <Plus />
              Crear campaña
            </Button>
            <Button onClick={() => go('anuncios', 'reunion')}>
              <Play />
              Reunión de 2 minutos
            </Button>
          </div>
        </div>
        <dl>
          <div>
            <dt>Activas</dt>
            <dd>{active}</dd>
          </div>
          <div>
            <dt>Ventas</dt>
            <dd>{sum(list, (x) => x.orders.length)}</dd>
          </div>
          <div>
            <dt>Publicidad por venta</dt>
            <dd>
              {money(
                Math.round(
                  spend /
                    Math.max(
                      1,
                      sum(list, (x) => x.orders.length),
                    ),
                ),
              )}
            </dd>
          </div>
        </dl>
      </section>
      {brake.map((a) => (
        <section className="ads-brake" key={a.id}>
          <OctagonPause />
          <div className="grow">
            <h3>{a.name} está perdiendo dinero</h3>
            <p>
              Gastó {money(a.spend)} y va en {money(result(s, a.id).profit)}.
            </p>
          </div>
          <Button onClick={() => pause(a, true, 'gastó ' + money(a.spend) + ' sin dejar ganancia')}>
            Frenar ahora
          </Button>
        </section>
      ))}
      <Card className="ads-list">
        <div className="ads-head" aria-hidden="true">
          <span>Campaña</span>
          <span>Invertido</span>
          <span>Vendido</span>
          <span>Ganancia real</span>
          <span />
        </div>
        {list.map((x) => (
          <a key={x.ad.id} href={'#anuncios/campanas/' + x.ad.id}>
            <span className="ads-name">
              <ProductArt p={byId(s.products, x.ad.product)} size={52} />
              <span>
                <b>{x.ad.name}</b>
                <small>{x.ad.audience}</small>
              </span>
            </span>
            <span>
              {money(x.ad.spend)}
              <Meter value={x.ad.spend} max={x.ad.cap} label="Uso del tope" />
              <small>de {money(x.ad.cap)}</small>
            </span>
            <span>
              {money(x.sold)}
              <small>
                {x.orders.length} {x.orders.length === 1 ? 'venta' : 'ventas'}
              </small>
            </span>
            <strong className={x.profit < 0 ? 'bad' : ''}>{money(x.profit)}</strong>
            <Badge className={tone(x.status)}>{x.status}</Badge>
          </a>
        ))}
        {!list.length && <Empty title="Aún no hay campañas" />}
      </Card>
    </div>
  )
}

function Detail({ id }: { id: string }) {
  const s = useStore(),
    r = result(s, id),
    { ad } = r,
    p = byId(s.products, ad.product),
    [place, show] = useState<'Muro' | 'Historia'>('Muro'),
    [editing, edit] = useState(false),
    [adding, add] = useState(false),
    bars = [
      { t: 'Vendió', v: r.sold, c: '' },
      { t: 'Costo de la ropa', v: -r.goods, c: 'less' },
      { t: 'Comisiones', v: -r.commissions, c: 'less' },
      { t: 'Publicidad', v: -ad.spend, c: 'less' },
      { t: 'Te queda', v: r.profit, c: 'net' },
    ],
    top = Math.max(1, ...bars.map((b) => Math.abs(b.v)))
  return (
    <div className="stack">
      <div className="spread">
        <Button tone="ghost" onClick={() => go(ad.network === 'Google' ? 'google' : 'anuncios')}>
          <ArrowLeft />
          Campañas
        </Button>
        <div className="row">
          {ad.approved && r.status !== 'Tope alcanzado' && (
            <Button onClick={() => pause(ad, !ad.paused)}>
              {ad.paused ? <Play /> : <OctagonPause />}
              {ad.paused ? 'Reanudar' : 'Pausar'}
            </Button>
          )}
          <Button onClick={() => edit(true)}>Editar</Button>
          {r.status === 'Activa' && (
            <Button tone="primary" onClick={() => add(true)}>
              Registrar gasto
            </Button>
          )}
          {!ad.approved && (
            <Button tone="primary" disabled={!stock(s, p.id)} onClick={() => publish([id])}>
              Aprobar con tope {money(ad.cap)}
            </Button>
          )}
        </div>
      </div>
      <div className="ads-detail">
        <div className="stack">
          <div>
            <Badge className={tone(r.status)}>{r.status}</Badge>
            <h1>{ad.name}</h1>
            <p className="muted">
              {ad.network} · {ad.profile ?? ad.audience}
              {ad.angle && ' · habla de ' + ad.angle.toLowerCase()}
            </p>
          </div>
          <Card className="ads-water">
            <Heading title="Cuánto deja de verdad" />
            {bars.map((b) => (
              <div key={b.t} className={b.c}>
                <span>{b.t}</span>
                <i>
                  <u
                    className={b.v < 0 && b.c === 'net' ? 'bad' : ''}
                    style={{ width: (Math.abs(b.v) / top) * 100 + '%' }}
                  />
                </i>
                <b>{money(b.v)}</b>
              </div>
            ))}
            {ad.spend > 0 && (
              <p className="muted">
                De cada dólar invertido volvieron {money(Math.round(r.back * 100))} después de pagar la ropa y
                las comisiones.
              </p>
            )}
          </Card>
          {r.orders.length > 0 && (
            <Card>
              <Heading title="Ventas por semana" />
              <BarChart label="Ventas por semana" data={weekly(s, id)} format={money} />
            </Card>
          )}
          <Card>
            <Heading title="Pedidos que trajo" />
            {r.orders.slice(0, 5).map((o) => (
              <Row
                key={o.id}
                title={byId(s.clients, o.client).name}
                description={o.id + ' · ' + date(o.paidAt!)}
                href={'#ventas/pedidos/' + o.id}
              >
                <b>{money(o.lines.reduce((n, l) => n + l.price * l.qty, 0))}</b>
              </Row>
            ))}
            {!r.orders.length && <Empty title="Todavía no hay ventas de esta campaña" />}
          </Card>
          {(ad.paused || r.status === 'Tope alcanzado') && ad.spend > 0 && <Autopsy id={id} />}
        </div>
        <aside className="stack">
          <Segment
            label="Vista"
            value={place}
            onChange={show}
            options={[
              ['Muro', 'Muro'],
              ['Historia', 'Historia'],
            ]}
          />
          <Preview ad={ad} place={place} />
          <Card>
            <Row
              title={p.name}
              description={stock(s, p.id) + ' disponibles · ' + money(p.price)}
              href={'#inventario/productos/' + p.id}
            />
            <Row
              title={'Tope de ' + money(ad.cap)}
              description={'Quedan ' + money(Math.max(0, ad.cap - ad.spend))}
            />
          </Card>
        </aside>
      </div>
      {editing && <EditAd ad={ad} close={() => edit(false)} />}
      {adding && (
        <Modal title="Registrar gasto de publicidad" close={() => add(false)}>
          <form
            onSubmit={submit((d) => {
              const amount = Math.round(+str(d, 'amount') * 100)
              if (dispatch({ type: 'invertir', id, amount }, money(amount) + ' registrados en Contable'))
                add(false)
            })}
          >
            <Field
              label="Monto en $"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              max={(ad.cap - ad.spend) / 100}
              required
            />
            <p className="muted">
              Quedan {money(ad.cap - ad.spend)} antes del tope. Se descuenta de la caja.
            </p>
            <Button type="submit" tone="primary">
              Registrar
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}
function EditAd({ ad, close }: { ad: Ad; close: () => void }) {
  const s = useStore()
  return (
    <Modal title={'Editar ' + ad.name} close={close}>
      <form
        onSubmit={submit((d) => {
          const value: Ad = {
            ...ad,
            name: str(d, 'name'),
            copy: str(d, 'copy'),
            audience: str(d, 'audience'),
            cap: Math.round(+str(d, 'cap') * 100),
            asset: str(d, 'asset') || undefined,
          }
          if (dispatch({ type: 'guardar', collection: 'ads', value }, 'Cambios guardados')) close()
        })}
      >
        <Field label="Nombre" name="name" required defaultValue={ad.name} />
        <label className="field">
          Texto
          <textarea name="copy" rows={3} required defaultValue={ad.copy} />
        </label>
        <Field label="Intereses" name="audience" required defaultValue={ad.audience} />
        <Select label="Imagen" name="asset" defaultValue={ad.asset ?? ''}>
          <option value="">Prenda con mi marca</option>
          {library(s, 'anuncios')
            .filter((a) => a.product === ad.product)
            .map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
        </Select>
        <Field
          label="Tope total en $"
          name="cap"
          type="number"
          min={Math.max(1, ad.spend / 100)}
          step="0.01"
          required
          defaultValue={ad.cap / 100}
        />
        <p className="muted">
          Si cambias el tope, el texto, la imagen o el público, vuelve a pedir tu aprobación.
        </p>
        <Button type="submit" tone="primary">
          Guardar
        </Button>
      </form>
    </Modal>
  )
}
function Autopsy({ id }: { id: string }) {
  const s = useStore(),
    a = autopsy(s, id),
    lessons = extraOf<Lesson[]>(s, 'aprendizajes', []),
    known = lessons.some((l) => l.ad === id)
  return (
    <section className="ads-autopsy">
      <h2>Qué pasó con esta campaña</h2>
      <ul>
        {a.causes.map((c) => (
          <li key={c.text}>
            {c.sure ? <Check /> : <CircleAlert />}
            <span>
              {c.text}
              {!c.sure && <small>Posible causa</small>}
            </span>
          </li>
        ))}
        {!a.causes.length && (
          <li>
            <Check />
            Cumplió su trabajo y dejó {money(a.profit)}.
          </li>
        )}
      </ul>
      <p className="ads-lesson">
        <Lightbulb />
        {a.lesson.text}
      </p>
      {known ? (
        <small>Guardado. Lo tomaremos en cuenta en la próxima campaña.</small>
      ) : (
        <Button
          onClick={() => setExtra('anuncios', 'aprendizajes', [a.lesson, ...lessons], 'Aprendizaje guardado')}
        >
          Recordar para la próxima
        </Button>
      )}
    </section>
  )
}

function Wizard() {
  const s = useStore(),
    phone = usePhone(),
    profiles = extraOf<Profile[]>(s, 'perfiles', []),
    options = candidates(s),
    [step, set] = useState(0),
    [product, pick] = useState(options[0]?.p.id ?? s.products[0].id),
    [all, more] = useState(false),
    [who, choose] = useState(0),
    [cap, limit] = useState(3000),
    [chosen, select] = useState<Angle[]>([]),
    [looking, look] = useState<Angle>('Comodidad'),
    [texts, write] = useState<Partial<Record<Angle, string>>>({}),
    [asset, setAsset] = useState('')
  const profile = profiles[who] ?? suggestProfile(analyze(s)[0]),
    p = byId(s.products, product),
    f = forecast(s, product, cap),
    list = copies(s, p, profile),
    current = list.find((c) => c.angle === looking)!,
    body = (a: Angle) => texts[a] ?? list.find((c) => c.angle === a)!.body,
    each = Math.floor(cap / Math.max(1, chosen.length))
  function create(live: boolean) {
    const seq = getState().seq,
      group = chosen.length > 1 ? 'T' + (seq + 1) : undefined,
      ids = chosen.map((_, i) => 'AD' + (seq + 1 + i)),
      made: Action[] = chosen.map((angle, i) => ({
        type: 'guardar',
        collection: 'ads',
        value: {
          id: ids[i],
          name: p.name + ' · ' + angle,
          product,
          network: 'Meta',
          audience: profile.interest,
          profile: profile.name,
          cap: each,
          spend: 0,
          approved: false,
          paused: false,
          copy: body(angle),
          angle,
          test: group,
          asset: asset || undefined,
        },
      }))
    if (!dispatch(made)) return
    if (live) {
      if (!publish(ids)) return
    } else if (
      !dispatch(
        ids.map((id) => ({
          type: 'solicitar',
          kind: 'Anuncio',
          ref: id,
          title: 'Publicar ' + byId(getState().ads, id).name,
        })),
        'Quedó por aprobar',
      )
    )
      return
    go('anuncios')
  }
  const names = ['Producto', 'Clientes', 'Dinero', 'Anuncios', 'Revisión'],
    next = () => {
      if (step === 2 && !chosen.length)
        select(
          list
            .filter((c) => !c.lesson || c.lesson.works)
            .slice(0, 2)
            .map((c) => c.angle),
        )
      set(step + 1)
    }
  return (
    <div className="ads-wizard">
      <div className="spread">
        <Button tone="ghost" onClick={() => (step ? set(step - 1) : go('anuncios'))}>
          <ArrowLeft />
          {step ? 'Atrás' : 'Campañas'}
        </Button>
        <AIPrice />
      </div>
      <div className="ads-path" role="img" aria-label={'Paso ' + (step + 1) + ' de 5: ' + names[step]}>
        {names.map((n, i) => (
          <span key={n} className={i <= step ? 'ok' : ''}>
            {n}
          </span>
        ))}
      </div>
      {step === 0 && (
        <section>
          <h1>¿Qué quieres vender?</h1>
          <p>Primero lo que tiene existencia y deja más dinero.</p>
          <div className="ads-products">
            {(all ? options : options.slice(0, phone ? 4 : 6)).map((o, i) => (
              <button key={o.p.id} aria-pressed={product === o.p.id} onClick={() => pick(o.p.id)}>
                <ProductArt p={o.p} size={96} />
                <b>{o.p.name}</b>
                <small>
                  Deja {money(o.each)} · hay {o.units}
                </small>
                {!i && <Badge>Mejor opción</Badge>}
              </button>
            ))}
          </div>
          {!all && options.length > 6 && (
            <Button tone="ghost" onClick={() => more(true)}>
              Ver los {options.length} productos
            </Button>
          )}
        </section>
      )}
      {step === 1 && (
        <section>
          <h1>¿A quién se lo mostramos?</h1>
          <p>Perfiles creados con tus compradores reales.</p>
          <div className="ads-who">
            {profiles.map((x, i) => (
              <button key={x.name} aria-pressed={who === i} onClick={() => choose(i)}>
                <b>{x.name}</b>
                <span>{x.interest}</span>
                <small>No mostrar a: {x.exclude}</small>
              </button>
            ))}
          </div>
          <a className="link" href="#anuncios/perfiles">
            Crear otro perfil
          </a>
        </section>
      )}
      {step === 2 && (
        <section>
          <h1>¿Cuánto quieres gastar?</h1>
          <p>Es un tope. La campaña se detiene al llegar.</p>
          <div className="ads-money">
            {[2000, 3000, 5000, 10000].map((n) => (
              <button key={n} aria-pressed={cap === n} onClick={() => limit(n)}>
                {money(n)}
              </button>
            ))}
            <label>
              Otro monto en $
              <input
                type="number"
                inputMode="decimal"
                min={5}
                value={cap / 100}
                onChange={(e) => limit(Math.max(0, Math.round(+e.target.value * 100)))}
              />
            </label>
          </div>
          <Forecast f={f} cap={cap} />
        </section>
      )}
      {step === 3 && (
        <section>
          <h1>Elige qué vamos a decir</h1>
          <p>Con dos o más hacemos una prueba y se queda el que deje más ganancia.</p>
          <div className="ads-matrix">
            <div>
              {list.map((c) => {
                const on = chosen.includes(c.angle)
                return (
                  <article key={c.angle} className={looking === c.angle ? 'on' : ''}>
                    <button className="grow" onClick={() => look(c.angle)}>
                      <small>{c.angle}</small>
                      <b>{c.title}</b>
                      {c.lesson && <em className={c.lesson.works ? '' : 'warn'}>{c.lesson.text}</em>}
                    </button>
                    <Button
                      tone={on ? 'primary' : undefined}
                      aria-pressed={on}
                      onClick={() => {
                        look(c.angle)
                        select(on ? chosen.filter((x) => x !== c.angle) : [...chosen, c.angle])
                      }}
                    >
                      {on ? <Check /> : <Plus />}
                      {on ? 'Elegido' : 'Usar'}
                    </Button>
                  </article>
                )
              })}
              <label className="field">
                Texto de «{looking}»
                <textarea
                  rows={3}
                  value={body(looking)}
                  onChange={(e) => write({ ...texts, [looking]: e.target.value })}
                />
              </label>
              <Select label="Imagen" value={asset} onChange={(e) => setAsset(e.target.value)}>
                <option value="">Prenda con mi marca</option>
                {library(s, 'anuncios')
                  .filter((a) => a.product === product)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </Select>
            </div>
            <Preview
              ad={{
                name: p.name,
                product,
                copy: body(looking),
                title: current.title,
                asset: asset || undefined,
              }}
            />
          </div>
        </section>
      )}
      {step === 4 && (
        <section>
          <h1>Todo listo para salir</h1>
          <div className="ads-final">
            <Card>
              <Row title={p.name} description={f.units + ' disponibles'} icon={<ProductArt p={p} />}>
                <b>{money(p.price)}</b>
              </Row>
              <Row title={profile.name} description={'No mostrar a: ' + profile.exclude} />
              <Row
                title={chosen.length + (chosen.length === 1 ? ' anuncio' : ' anuncios en prueba')}
                description={chosen.join(' contra ')}
              >
                <b>{money(each)} cada uno</b>
              </Row>
              <Row title="Tope total" description="Nunca gasta más sin tu aprobación">
                <b>{money(each * chosen.length)}</b>
              </Row>
              <Row
                title="Freno inteligente"
                description={'Avisa si llega a ' + money(ruleOf(s)) + ' sin dejar ganancia'}
                icon={<ShieldCheck />}
              />
            </Card>
            <Forecast f={f} cap={cap} />
          </div>
          <div className="row">
            <Button tone="primary" onClick={() => create(true)}>
              Aprobar y publicar
            </Button>
            <Button onClick={() => create(false)}>Dejar por aprobar</Button>
          </div>
        </section>
      )}
      {step < 4 && (
        <div className="ads-next">
          <Button
            tone="primary"
            disabled={
              (step === 2 && (cap < 500 || cap > f.cash)) ||
              (step === 3 && (!chosen.length || chosen.some((a) => !body(a).trim())))
            }
            onClick={next}
          >
            Continuar
            <ArrowRight />
          </Button>
        </div>
      )}
    </div>
  )
}
function Forecast({ f, cap }: { f: ReturnType<typeof forecast>; cap: number }) {
  return (
    <div className="ads-math">
      <div>
        <strong>{f.needed}</strong>
        <span>
          {f.needed === 1 ? 'venta' : 'ventas'} para recuperar {money(cap)}
        </span>
      </div>
      <ul>
        <li>
          Cada {f.p.name} deja <b>{money(f.each)}</b> después del costo y la comisión.
        </li>
        <li className={f.enough ? '' : 'warn'}>
          {f.enough
            ? 'Tienes ' + f.units + ' unidades: alcanza.'
            : 'Solo hay ' + f.units + ' unidades. Baja el tope o repón antes.'}
        </li>
        <li>
          {f.past
            ? 'Antes te costó ' + money(f.past) + ' de publicidad cada venta de este producto.'
            : 'Es la primera campaña de este producto. Empieza pequeño.'}
        </li>
        {cap > f.cash && <li className="warn">En caja hay {money(f.cash)}.</li>}
      </ul>
    </div>
  )
}

function Profiles() {
  const s = useStore(),
    list = extraOf<Profile[]>(s, 'perfiles', []),
    real = analyze(s),
    [editing, edit] = useState<{ i: number; v: Profile }>(),
    save = (v: Profile[], m: string) => setExtra('anuncios', 'perfiles', v, m)
  return (
    <div className="stack">
      <div className="ads-profiles">
        {list.map((x, i) => {
          const g = real.find((r) => r.category === x.category)
          return (
            <article key={x.name + i}>
              <div className="spread">
                <h2>{x.name}</h2>
                <div className="row">
                  <Button onClick={() => edit({ i, v: x })}>Editar</Button>
                  {list.length > 1 && (
                    <IconButton
                      label={'Quitar ' + x.name}
                      onClick={() =>
                        save(
                          list.filter((_, j) => j !== i),
                          'Perfil quitado',
                        )
                      }
                    >
                      <Trash2 />
                    </IconButton>
                  )}
                </div>
              </div>
              <p>{x.interest}</p>
              {g && (
                <dl>
                  <div>
                    <dt>Compradores reales</dt>
                    <dd>{g.buyers}</dd>
                  </div>
                  <div>
                    <dt>Gastan por compra</dt>
                    <dd>{money(g.average)}</dd>
                  </div>
                  <div>
                    <dt>Repiten</dt>
                    <dd>{g.repeat}</dd>
                  </div>
                  <div>
                    <dt>Talla frecuente</dt>
                    <dd>{g.size}</dd>
                  </div>
                </dl>
              )}
              <p className="ads-not">
                <b>A quién no</b>
                {x.exclude}
              </p>
            </article>
          )
        })}
      </div>
      <Card>
        <Heading title="Lo que dicen tus ventas">
          <Button onClick={() => edit({ i: -1, v: { name: '', interest: '', exclude: '' } })}>
            <Plus />
            Perfil propio
          </Button>
        </Heading>
        {real.slice(0, 6).map((g) => (
          <Row
            key={g.category}
            title={g.category}
            description={g.buyers + ' compradores · ' + g.repeat + ' repiten · talla ' + g.size}
          >
            <b>{money(g.money)}</b>
            {list.some((x) => x.category === g.category) ? (
              <Badge>Con perfil</Badge>
            ) : (
              <Button onClick={() => edit({ i: -1, v: suggestProfile(g) })}>Crear perfil</Button>
            )}
          </Row>
        ))}
      </Card>
      {editing && (
        <Modal title={editing.i < 0 ? 'Nuevo perfil' : 'Editar perfil'} close={() => edit(undefined)}>
          <form
            onSubmit={submit((d) => {
              const v: Profile = {
                ...editing.v,
                name: str(d, 'name'),
                interest: str(d, 'interest'),
                exclude: str(d, 'exclude'),
                category: str(d, 'category') || undefined,
              }
              if (
                save(
                  editing.i < 0 ? [...list, v] : list.map((x, i) => (i === editing.i ? v : x)),
                  'Perfil guardado',
                )
              )
                edit(undefined)
            })}
          >
            <Field label="Cómo lo llamas" name="name" required defaultValue={editing.v.name} />
            <Field label="Qué le interesa" name="interest" required defaultValue={editing.v.interest} />
            <Field label="A quién no mostrarlo" name="exclude" required defaultValue={editing.v.exclude} />
            <Select
              label="Compradores en los que se basa"
              name="category"
              defaultValue={editing.v.category ?? ''}
            >
              <option value="">Ninguno</option>
              {real.map((g) => (
                <option key={g.category}>{g.category}</option>
              ))}
            </Select>
            <Button type="submit" tone="primary">
              Guardar perfil
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}

function Learn() {
  const s = useStore(),
    list = tests(s),
    lessons = extraOf<Lesson[]>(s, 'aprendizajes', [])
  return (
    <div className="stack">
      {list.map((t) => (
        <Card key={t.id} className="stack">
          <div className="spread">
            <h2>{byId(s.products, t.list[0].ad.product).name}</h2>
            <Badge className={t.ready ? '' : 'amber'}>{t.ready ? 'Hay ganador' : 'En prueba'}</Badge>
          </div>
          <div className="ads-duel">
            {t.list.map((x, i) => (
              <a key={x.ad.id} href={'#anuncios/campanas/' + x.ad.id} className={t.ready && !i ? 'win' : ''}>
                {t.ready && !i && <Trophy />}
                <small>{x.ad.angle}</small>
                <b>{x.ad.copy}</b>
                <strong>{money(x.profit)}</strong>
                <span>
                  {x.orders.length} ventas · {money(x.ad.spend)} invertidos
                </span>
              </a>
            ))}
          </div>
          <p className="ads-lesson">
            <Lightbulb />
            {t.reading}
          </p>
        </Card>
      ))}
      {!list.length && <Empty title="Sin pruebas todavía">Al crear una campaña, elige dos mensajes.</Empty>}
      <Card>
        <Heading title="Lo que ya sabemos" />
        {lessons.map((l) => (
          <Row
            key={l.ad + l.text}
            icon={l.works ? <Check /> : <CircleAlert />}
            title={l.text}
            description={byId(s.products, l.product).name}
            href={'#anuncios/campanas/' + l.ad}
          />
        ))}
        {!lessons.length && <Empty title="Aquí guardaremos lo aprendido" />}
      </Card>
    </div>
  )
}

function Diary() {
  const s = useStore(),
    level = levelOf(s),
    entries = [...extraOf<Entry[]>(s, 'diario', [])].sort((a, b) => b.at - a.at)
  return (
    <div className="two">
      <Card>
        <Heading title="Lo que ha hecho" />
        <ol className="ads-diary">
          {entries.map((e, i) => (
            <li key={i}>
              <time>{date(e.at)}</time>
              <span>
                {e.text}
                {e.ad && s.ads.some((a) => a.id === e.ad) && (
                  <a className="link" href={'#anuncios/campanas/' + e.ad}>
                    Ver campaña
                  </a>
                )}
              </span>
            </li>
          ))}
        </ol>
      </Card>
      <Card className="stack">
        <h2>Cuánto puede decidir solo</h2>
        <div className="ads-levels">
          {(Object.keys(levels) as Level[]).map((l) => (
            <button
              key={l}
              aria-pressed={level === l}
              onClick={() => level !== l && setExtra('anuncios', 'autonomia', l, 'Ahora: ' + l.toLowerCase())}
            >
              <b>{l}</b>
              <small>{levels[l]}</small>
            </button>
          ))}
        </div>
        <Field
          label="Frenar cuando gaste esto sin dejar ganancia ($)"
          type="number"
          min={5}
          step="0.01"
          key={ruleOf(s)}
          defaultValue={ruleOf(s) / 100}
          onBlur={(e) => {
            const v = Math.round(+e.target.value * 100)
            if (v >= 500 && v !== ruleOf(s))
              setExtra('anuncios', 'regla', { spend: v }, 'Freno ajustado a ' + money(v))
          }}
        />
        <p className="ads-lesson">
          <ShieldCheck />
          Publicar, subir un tope o cambiar un anuncio siempre necesita tu aprobación.
        </p>
      </Card>
    </div>
  )
}

function Meeting() {
  const s = useStore(),
    [m] = useState(() => meeting(s)),
    [at, set] = useState(0),
    low = m.low && result(s, m.low.ad.id)
  const cards = [
    {
      small: 'Los últimos 7 días',
      title: m.sales
        ? 'Tus anuncios trajeron ' + m.sales + ' ventas'
        : 'Esta semana no hubo ventas por anuncios',
      text:
        'Son ' +
        money(m.sold) +
        ' vendidos.' +
        (m.best
          ? ' La que más deja es ' +
            m.best.ad.name +
            ', con ' +
            money(m.best.profit) +
            ' de ganancia desde que empezó.'
          : ''),
      action: m.best && (
        <a className="btn" href={'#anuncios/campanas/' + m.best.ad.id}>
          Ver {m.best.ad.name}
        </a>
      ),
    },
    {
      small: 'Lo que hay que cuidar',
      title: m.brake.length
        ? m.brake[0].name + ' pierde dinero'
        : low
          ? 'Quedan ' + stock(s, low.ad.product) + ' de ' + byId(s.products, low.ad.product).name
          : 'Ninguna campaña pierde dinero',
      text: m.brake.length
        ? 'Gastó ' + money(m.brake[0].spend) + ' sin dejar ganancia.'
        : low
          ? 'Su anuncio sigue activo. Si se agota, lo frenamos para no gastar de más.'
          : 'El freno sigue atento.',
      action: m.brake.length ? (
        <Button
          onClick={() => pause(byId(s.ads, m.brake[0].id), true, 'no dejaba ganancia')}
          disabled={byId(s.ads, m.brake[0].id).paused}
        >
          Frenar
        </Button>
      ) : low ? (
        <a className="btn" href="#inventario/comprar">
          Reponer
        </a>
      ) : null,
    },
    {
      small: 'La decisión de hoy',
      title: m.waiting.length
        ? m.waiting[0].ad.name + ' espera tu aprobación'
        : m.next
          ? 'Prueba con ' + m.next.p.name
          : 'Mantén lo que funciona',
      text: m.waiting.length
        ? 'Tope de ' +
          money(m.waiting[0].ad.cap) +
          '. Necesita ' +
          forecast(s, m.waiting[0].ad.product, m.waiting[0].ad.cap).needed +
          ' ventas para recuperarlo.'
        : m.next
          ? 'Hay ' + m.next.units + ' unidades y cada una deja ' + money(m.next.each) + '.'
          : '',
      action: m.waiting.length ? (
        byId(s.ads, m.waiting[0].ad.id).approved ? (
          <p className="ads-ok">
            <Check />
            Publicada
          </p>
        ) : (
          <Button onClick={() => publish([m.waiting[0].ad.id])}>Aprobar</Button>
        )
      ) : (
        <a className="btn" href="#anuncios/nueva">
          Crear campaña
        </a>
      ),
    },
  ]
  const c = cards[at]
  return (
    <section className="ads-meeting">
      <div className="ads-ticks">
        {cards.map((_, i) => (
          <button
            key={i}
            aria-label={'Punto ' + (i + 1)}
            aria-current={i === at}
            className={i <= at ? 'ok' : ''}
            onClick={() => set(i)}
          />
        ))}
      </div>
      <div key={at} className="ads-point">
        <small>{c.small}</small>
        <h1>{c.title}</h1>
        <p>{c.text}</p>
        {c.action}
      </div>
      <div className="spread">
        <Button tone="ghost" onClick={() => (at ? set(at - 1) : go('anuncios'))}>
          {at ? 'Atrás' : 'Salir'}
        </Button>
        <Button
          tone="primary"
          onClick={() => {
            if (at < 2) return set(at + 1)
            dispatch(note(getState(), 'Hicimos la reunión de la semana.'), 'Reunión terminada')
            go('anuncios')
          }}
        >
          {at < 2 ? 'Siguiente' : 'Terminar'}
        </Button>
      </div>
    </section>
  )
}

export default function Ads() {
  const s = useStore(),
    route = useRoute(),
    phone = usePhone(),
    tab = route[1] ?? '',
    ad = tab === 'campanas' ? s.ads.find((a) => a.id === route[2]) : undefined,
    checked = useRef(false)
  useEffect(() => {
    // Con permiso para frenar, actúa una sola vez al abrir y lo deja escrito.
    if (checked.current || levelOf(s) === 'Pedir aprobación') return
    checked.current = true
    for (const a of toBrake(s)) pause(a, true, 'gastó ' + money(a.spend) + ' sin dejar ganancia')
  }, [])
  if (ad) return <Detail key={ad.id} id={ad.id} />
  if (tab === 'nueva') return <Wizard />
  if (tab === 'reunion') return <Meeting />
  const own = meta(s).map((a) => a.id),
    week = s.orders.filter(
      (o) => own.includes(o.ad!) && o.stage === 'Pagado' && o.paidAt! > s.now - 7 * day,
    ).length
  return (
    <div className="ads">
      <Header
        title="Anuncios en Meta"
        subtitle={phone ? week + ' ventas esta semana' : 'Publicidad medida por lo que de verdad ganas'}
      />
      <Tabs
        active={['perfiles', 'pruebas', 'diario'].includes(tab) ? 'anuncios/' + tab : 'anuncios'}
        items={{
          anuncios: 'Campañas',
          'anuncios/perfiles': 'Clientes ideales',
          'anuncios/pruebas': 'Pruebas',
          'anuncios/diario': 'Diario y límites',
        }}
      />
      {tab === 'perfiles' ? (
        <Profiles />
      ) : tab === 'pruebas' ? (
        <Learn />
      ) : tab === 'diario' ? (
        <Diary />
      ) : (
        <Campaigns />
      )}
    </div>
  )
}
