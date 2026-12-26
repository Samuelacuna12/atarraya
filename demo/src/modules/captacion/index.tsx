import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  Copy,
  Download,
  Eye,
  HeartPulse,
  Plus,
  QrCode,
  ShieldAlert,
  Shirt,
  Sparkles,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react'
import {
  AIPrice,
  AdaptiveList,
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
  PhoneFrame,
  ProductArt,
  QR,
  Row,
  Segment,
  Select,
  Tabs,
  back,
  byId,
  copyText,
  date,
  dispatch,
  exportPNG,
  extra,
  getState,
  go,
  matches,
  money,
  notify,
  percent,
  qr,
  setExtra,
  short,
  str,
  submit,
  usePhone,
  useRoute,
  useStore,
} from '../../core'
import type { Magnet } from '../../core'
import {
  about,
  answered,
  doctor,
  doubts,
  draft,
  funnel,
  kinds,
  origins,
  outcome,
  plan,
  salesAfter,
  suspicious,
  visited,
  visits,
} from './logic'
import type { Kind } from './logic'
import './captacion.css'

const icons = { Test: Shirt, Cotizador: Calculator, Diagnóstico: Stethoscope }
const linkFor = (id: string, origin: string) =>
  location.origin + location.pathname + '#captacion/publico/' + id + '/' + encodeURIComponent(origin)

/** El imán tal como lo vive el cliente. En vista previa no guarda nada. */
function Player({ m, origin, preview = false }: { m: Magnet; origin: string; preview?: boolean }) {
  const s = useStore(),
    [step, set] = useState(-1),
    [answers, answer] = useState<string[]>([]),
    [text, write] = useState(''),
    [sent, send] = useState<'no' | 'si' | 'duda'>('no'),
    [asked, ask] = useState(false),
    [client, remember] = useState(''),
    counted = useRef(false),
    n = m.questions.length,
    named = (m.options ?? []).flat().filter((o) => s.products.some((p) => p.name === o))
  useEffect(() => {
    if (preview || counted.current) return
    counted.current = true
    setExtra('captacion', 'visitas', visited(getState(), m.id, origin))
  }, [])
  const signature = JSON.stringify([m.questions, m.options, m.kind])
  useEffect(() => {
    if (!preview) return
    set(-1)
    answer([])
    send('no')
  }, [signature])
  function next(value: string) {
    answer([...answers.slice(0, step), value])
    write('')
    set(step + 1)
  }
  const result = step > n || sent !== 'no' ? outcome(s, m, answers) : undefined
  return (
    <div className="cap-play">
      <header>
        {step >= 0 && step <= n && sent === 'no' ? (
          <IconButton label="Pregunta anterior" onClick={() => set(step - 1)}>
            <ArrowLeft />
          </IconButton>
        ) : (
          <span />
        )}
        <b>{s.google.name}</b>
        <span />
      </header>
      {step >= 0 && sent === 'no' && (
        <span className="cap-bar" aria-hidden="true">
          <i style={{ width: ((step + 1) / (n + 1)) * 100 + '%' }} />
        </span>
      )}
      {result ? (
        <div className="cap-screen cap-result" key="fin">
          {'product' in result && result.product && (
            <div className="cap-art">
              <ProductArt size={190} p={result.product} variant={result.sku.split(':')[1]} />
            </div>
          )}
          <h2>{result.title}</h2>
          <p>{result.text}</p>
          {'ask' in result &&
            result.ask &&
            (asked ? (
              <p className="cap-done" role="status">
                <Check />
                Listo. Te respondemos por WhatsApp.
              </p>
            ) : (
              <button
                className="cap-main"
                onClick={() => {
                  if (
                    preview ||
                    sent === 'duda' ||
                    dispatch({
                      type: 'mensaje',
                      value: { client, kind: 'Cliente', channel: 'WhatsApp', text: result.ask! },
                    })
                  )
                    ask(true)
                }}
              >
                {result.available ? 'Lo quiero' : 'Avísame cuando llegue'}
              </button>
            ))}
          <button
            className="cap-again"
            onClick={() => {
              set(-1)
              answer([])
              send('no')
              ask(false)
            }}
          >
            Empezar de nuevo
          </button>
        </div>
      ) : step < 0 ? (
        <div className="cap-screen cap-intro" key="inicio">
          <div className="cap-art">
            {s.products
              .filter((p) =>
                m.product
                  ? p.id === m.product
                  : named.length
                    ? named.includes(p.name)
                    : ['L101', 'L103', 'L108'].includes(p.id),
              )
              .slice(0, 3)
              .map((p) => (
                <ProductArt size={110} key={p.id} p={p} variant={p.variants[0]} />
              ))}
          </div>
          <h2>{m.name}</h2>
          <p>{m.intro || about[m.kind].text}</p>
          <button className="cap-main" onClick={() => set(0)}>
            Empezar
            <ArrowRight />
          </button>
          <small>{n === 1 ? 'Una pregunta' : n + ' preguntas'}, menos de un minuto</small>
        </div>
      ) : step < n ? (
        <div className="cap-screen" key={step}>
          <small>
            Pregunta {step + 1} de {n}
          </small>
          <h2>{m.questions[step]}</h2>
          {m.options?.[step]?.length ? (
            <div className={'cap-options ' + (m.options[step].every((o) => o.length < 5) ? 'short' : '')}>
              {m.options[step].map((o) => (
                <button key={o} aria-pressed={answers[step] === o} onClick={() => next(o)}>
                  {o}
                </button>
              ))}
            </div>
          ) : (
            <form
              onSubmit={submit(() => {
                if (text.trim()) next(text.trim())
              })}
            >
              <input
                aria-label={m.questions[step]}
                value={text}
                onChange={(e) => write(e.target.value)}
                placeholder="Escribe tu respuesta"
              />
              <button className="cap-main" disabled={!text.trim()}>
                Continuar
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="cap-screen" key="datos">
          <h2>¿A dónde te enviamos el resultado?</h2>
          <form
            onSubmit={submit((d) => {
              const name = str(d, 'name'),
                phone = str(d, 'phone')
              if (preview) return send('si')
              if (doubts(s, name, phone).length) {
                const value = [
                  { id: 'X' + Date.now(), magnet: m.id, name, phone, answers, origin, at: Date.now() },
                  ...suspicious(s),
                ]
                if (setExtra('captacion', 'dudosos', value)) send('duda')
                return
              }
              if (
                dispatch({ type: 'responderIman', id: m.id, name, phone, answers, origin, consent: true })
              ) {
                remember(getState().leads[0].client)
                send('si')
              }
            })}
          >
            <Field label="Tu nombre" name="name" required autoComplete={preview ? 'off' : 'name'} />
            <Field
              label="Tu WhatsApp"
              name="phone"
              type="tel"
              required
              autoComplete={preview ? 'off' : 'tel'}
            />
            <Field label="Acepto que me escriban por WhatsApp" type="checkbox" required />
            <button className="cap-main">Ver mi resultado</button>
          </form>
        </div>
      )}
    </div>
  )
}

function Magnets() {
  const s = useStore(),
    [idea, write] = useState('')
  return (
    <div className="stack">
      <section className="cap-factory">
        <div>
          <h2>¿Qué quieres que descubran tus clientes?</h2>
          <form
            onSubmit={submit(() => {
              if (!idea.trim()) return
              sessionStorage.setItem('captacion.idea', idea.trim())
              go('captacion', 'fabrica', 'nuevo')
            })}
          >
            <div className="cap-idea">
              <input
                value={idea}
                onChange={(e) => write(e.target.value)}
                aria-label="Tu idea"
                placeholder="Un test para saber qué vestido les queda"
              />
              <Button type="submit" tone="primary" disabled={!idea.trim()}>
                <Sparkles />
                Crear imán
              </Button>
            </div>
          </form>
          <AIPrice />
        </div>
        <div className="cap-kinds">
          {kinds.map((k) => {
            const Icon = icons[k]
            return (
              <button
                key={k}
                onClick={() => {
                  sessionStorage.removeItem('captacion.idea')
                  go('captacion', 'fabrica', 'nuevo', k)
                }}
              >
                <Icon />
                <b>{about[k].title}</b>
                <small>{about[k].gives}</small>
              </button>
            )
          })}
        </div>
      </section>
      <div className="cap-list">
        {s.magnets.map((m) => {
          const f = funnel(s, m.id),
            Icon = icons[m.kind]
          return (
            <Card key={m.id} className="cap-item">
              <span className="tile">
                <Icon />
              </span>
              <div className="cap-item-name">
                <h3>{m.name}</h3>
                <small>
                  {m.kind} · {m.questions.length} {m.questions.length === 1 ? 'pregunta' : 'preguntas'}
                </small>
              </div>
              <Badge className={m.live ? '' : 'gray'}>{m.live ? 'Publicado' : 'Borrador'}</Badge>
              <dl>
                <div>
                  <dt>Abrieron</dt>
                  <dd>{f.steps[0].value}</dd>
                </div>
                <div>
                  <dt>Prospectos</dt>
                  <dd>{f.leads.length}</dd>
                </div>
                <div>
                  <dt>Vendió</dt>
                  <dd>{money(f.money)}</dd>
                </div>
              </dl>
              <div className="row">
                <a className="btn" href={'#captacion/fabrica/' + m.id}>
                  Editar
                </a>
                {m.live && (
                  <a className="btn" href={'#captacion/qr/' + m.id}>
                    <QrCode />
                    QR y enlace
                  </a>
                )}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function Builder({ id, kind }: { id: string; kind?: Kind }) {
  const s = useStore(),
    phone = usePhone(),
    saved = s.magnets.find((m) => m.id === id),
    [m, set] = useState<Magnet>(
      () =>
        saved ?? {
          id: 'I' + (s.seq + 1),
          ...draft(s, sessionStorage.getItem('captacion.idea') ?? '', kind),
        },
    ),
    [step, open] = useState<'tipo' | 'preguntas' | 'resultado' | 'publicar'>(saved ? 'preguntas' : 'tipo'),
    [seeing, see] = useState(false)
  const change = (v: Partial<Magnet>) => set({ ...m, ...v }),
    options = m.questions.map((_, i) => m.options?.[i] ?? []),
    dirty = JSON.stringify(saved) !== JSON.stringify(m),
    all = options.flat()
  function store(live: boolean) {
    const value = {
      ...m,
      live,
      options: options.map((o) => o.map((x) => x.trim()).filter(Boolean)),
      gentle: m.gentle && all.includes(m.gentle.answer) && m.gentle.text.trim() ? m.gentle : undefined,
    }
    if (
      dispatch(
        { type: 'guardar', collection: 'magnets', value },
        live ? value.name + ' está publicado' : 'Borrador guardado',
      )
    ) {
      set(value)
      sessionStorage.removeItem('captacion.idea')
      if (live) go('captacion', 'qr', value.id)
      else if (!saved) go('captacion', 'fabrica', value.id)
    }
  }
  const steps = ['tipo', 'preguntas', 'resultado', 'publicar'] as const,
    at = steps.indexOf(step)
  return (
    <div className="cap-builder">
      <div className="stack">
        <div className="spread">
          <Button tone="ghost" onClick={() => go('captacion')}>
            <ArrowLeft />
            Imanes
          </Button>
          <div className="row">
            {phone && (
              <Button onClick={() => see(true)}>
                <Eye />
                Probar
              </Button>
            )}
            {dirty && <Button onClick={() => store(m.live)}>Guardar</Button>}
          </div>
        </div>
        <Segment
          label="Pasos"
          value={step}
          onChange={open}
          options={[
            ['tipo', '1. Tipo'],
            ['preguntas', '2. Preguntas'],
            ['resultado', '3. Resultado'],
            ['publicar', '4. Publicar'],
          ]}
        />
        <Card className="stack">
          {step === 'tipo' && (
            <>
              <div className="cap-types">
                {kinds.map((k) => {
                  const Icon = icons[k]
                  return (
                    <button
                      key={k}
                      aria-pressed={m.kind === k}
                      onClick={() => {
                        if (k !== m.kind)
                          set({
                            ...m,
                            gentle: undefined,
                            results: undefined,
                            product: undefined,
                            ...draft(s, '', k),
                          })
                      }}
                    >
                      <Icon />
                      <span>
                        <b>{about[k].title}</b>
                        <small>{about[k].text}</small>
                      </span>
                    </button>
                  )
                })}
              </div>
              <Field
                label="Nombre que verán"
                value={m.name}
                onChange={(e) => change({ name: e.target.value })}
              />
              <Field
                label="Promesa en una frase"
                value={m.intro ?? ''}
                onChange={(e) => change({ intro: e.target.value })}
              />
            </>
          )}
          {step === 'preguntas' && (
            <>
              {m.questions.map((q, i) => (
                <fieldset key={i} className="cap-question">
                  <div className="spread">
                    <legend>Pregunta {i + 1}</legend>
                    <div className="row">
                      {i > 0 && (
                        <IconButton
                          label={'Subir pregunta ' + (i + 1)}
                          onClick={() => {
                            const swap = <T,>(l: T[]) =>
                              l.map((x, j) => (j === i ? l[i - 1] : j === i - 1 ? l[i] : x))
                            change({ questions: swap(m.questions), options: swap(options) })
                          }}
                        >
                          <ArrowLeft style={{ rotate: '90deg' }} />
                        </IconButton>
                      )}
                      {m.questions.length > 1 && (
                        <IconButton
                          label={'Quitar pregunta ' + (i + 1)}
                          onClick={() =>
                            change({
                              questions: m.questions.filter((_, j) => j !== i),
                              options: options.filter((_, j) => j !== i),
                            })
                          }
                        >
                          <Trash2 />
                        </IconButton>
                      )}
                    </div>
                  </div>
                  <input
                    aria-label={'Texto de la pregunta ' + (i + 1)}
                    value={q}
                    onChange={(e) =>
                      change({ questions: m.questions.map((x, j) => (j === i ? e.target.value : x)) })
                    }
                  />
                  <div className="cap-chips">
                    {options[i].map((o, k) => (
                      <span key={k}>
                        <input
                          aria-label={'Opción ' + (k + 1)}
                          size={Math.max(4, o.length)}
                          value={o}
                          onChange={(e) =>
                            change({
                              options: options.map((l, j) =>
                                j === i ? l.map((x, n) => (n === k ? e.target.value : x)) : l,
                              ),
                            })
                          }
                        />
                        <button
                          aria-label={'Quitar ' + o}
                          onClick={() =>
                            change({
                              options: options.map((l, j) => (j === i ? l.filter((_, n) => n !== k) : l)),
                            })
                          }
                        >
                          <X />
                        </button>
                      </span>
                    ))}
                    <button
                      className="cap-chip-add"
                      onClick={() =>
                        change({
                          options: options.map((l, j) => (j === i ? [...l, 'Opción ' + (l.length + 1)] : l)),
                        })
                      }
                    >
                      <Plus />
                      Opción
                    </button>
                  </div>
                  {!options[i].length && <small>Sin opciones, la persona escribe su respuesta.</small>}
                </fieldset>
              ))}
              <Button
                disabled={m.questions.length >= 6}
                onClick={() =>
                  change({
                    questions: [...m.questions, '¿Qué más quieres saber?'],
                    options: [...options, ['Sí', 'No']],
                  })
                }
              >
                <Plus />
                Agregar pregunta
              </Button>
              {m.questions.length > 3 && (
                <small className="warn">Con más de tres preguntas suele terminar menos gente.</small>
              )}
            </>
          )}
          {step === 'resultado' && (
            <>
              {m.kind === 'Diagnóstico' ? (
                ['Resultado inicial', 'Resultado intermedio', 'Resultado avanzado'].map((label, i) => (
                  <label className="field" key={label}>
                    {label}
                    <textarea
                      rows={2}
                      value={m.results?.[i] ?? ''}
                      onChange={(e) =>
                        change({
                          results: [0, 1, 2].map((j) => (j === i ? e.target.value : (m.results?.[j] ?? ''))),
                        })
                      }
                    />
                  </label>
                ))
              ) : (
                <p className="muted">
                  {m.kind === 'Test'
                    ? 'El resultado muestra una prenda disponible según sus respuestas, con el precio de tu inventario.'
                    : 'El total se calcula con la cantidad elegida y el precio de tu lista. Si cambias el precio, cambia aquí.'}
                </p>
              )}
              <Select
                label={m.kind === 'Cotizador' ? 'Producto que se cotiza' : 'Producto que se muestra'}
                value={m.product ?? ''}
                onChange={(e) => change({ product: e.target.value || undefined })}
              >
                {m.kind !== 'Cotizador' && <option value="">Según sus respuestas</option>}
                {s.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {money(p.price)}
                  </option>
                ))}
              </Select>
              <section className="cap-gentle">
                <h3>Filtro amable</h3>
                <p>Quien todavía no es tu cliente recibe una buena respuesta y no ocupa a tus vendedores.</p>
                <Select
                  label="Si responde"
                  value={m.gentle?.answer ?? ''}
                  onChange={(e) =>
                    change({
                      gentle: e.target.value
                        ? {
                            answer: e.target.value,
                            text: m.gentle?.text ?? 'Sin apuro. Escríbenos cuando te haga falta.',
                          }
                        : undefined,
                    })
                  }
                >
                  <option value="">Sin filtro</option>
                  {all.map((o, i) => (
                    <option key={i}>{o}</option>
                  ))}
                </Select>
                {m.gentle && (
                  <label className="field">
                    Le decimos
                    <textarea
                      rows={2}
                      value={m.gentle.text}
                      onChange={(e) => change({ gentle: { ...m.gentle!, text: e.target.value } })}
                    />
                  </label>
                )}
              </section>
            </>
          )}
          {step === 'publicar' && (
            <>
              <h2>{m.live ? 'Está publicado' : 'Listo para publicar'}</h2>
              {[
                ['Tiene un nombre claro', !!m.name.trim()],
                ['Dice qué van a recibir', !!m.intro?.trim()],
                [
                  'Cada pregunta tiene opciones completas',
                  options.every((o) => o.length !== 1 && o.every((x) => x.trim())),
                ],
                [
                  'Hay existencia para el resultado',
                  !m.product || s.moves.some((x) => x.sku.startsWith(m.product! + ':')),
                ],
              ].map(([text, ok]) => (
                <div className="cap-check" key={text as string}>
                  <span className={'tile ' + (ok ? '' : 'amber')}>{ok ? <Check /> : <X />}</span>
                  {text}
                </div>
              ))}
              <Select
                label="Lugar principal"
                value={m.origin}
                onChange={(e) => change({ origin: e.target.value })}
              >
                {[...new Set([m.origin, ...origins])].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </Select>
              <Button
                tone="primary"
                disabled={!m.name.trim() || options.some((o) => o.length === 1 || o.some((x) => !x.trim()))}
                onClick={() => store(true)}
              >
                {m.live ? 'Publicar cambios' : 'Publicar imán'}
              </Button>
              {m.live && saved && (
                <Confirm
                  label="Pausar imán"
                  action={() => {
                    if (
                      dispatch(
                        { type: 'guardar', collection: 'magnets', value: { ...m, live: false } },
                        'Imán en pausa',
                      )
                    )
                      change({ live: false })
                  }}
                >
                  El QR seguirá abriendo, pero dirá que el imán no está disponible.
                </Confirm>
              )}
            </>
          )}
          <div className="spread">
            {at > 0 ? (
              <Button onClick={() => open(steps[at - 1])}>
                <ArrowLeft />
                Atrás
              </Button>
            ) : (
              <span />
            )}
            {at < 3 && (
              <Button tone="primary" onClick={() => open(steps[at + 1])}>
                Continuar
                <ArrowRight />
              </Button>
            )}
          </div>
        </Card>
      </div>
      {!phone && (
        <aside className="cap-preview">
          <PhoneFrame>
            <Player m={{ ...m, options }} origin={m.origin} preview />
          </PhoneFrame>
          <small>Pruébalo aquí mismo. Nada de lo que respondas se guarda.</small>
        </aside>
      )}
      {seeing && (
        <Modal title="Vista del cliente" close={() => see(false)} wide>
          <Player m={{ ...m, options }} origin={m.origin} preview />
        </Modal>
      )}
    </div>
  )
}

function QRSheet({ m }: { m: Magnet }) {
  const s = useStore(),
    mine = extra<string[]>(s, 'captacion', 'origenes', []),
    [origin, set] = useState(m.origin),
    link = linkFor(m.id, origin),
    list = [...new Set([m.origin, ...origins, ...mine])]
  function poster() {
    const c = document.createElement('canvas')
    c.width = 1200
    c.height = 1680
    const x = c.getContext('2d')!,
      font = (w: number, n: number) => (x.font = w + ' ' + n + 'px "Urbanist Variable", Urbanist, Arial')
    x.fillStyle = '#1230e0'
    x.fillRect(0, 0, 1200, 1680)
    x.fillStyle = '#fff'
    font(800, 118)
    x.letterSpacing = '-4px'
    const lines: string[] = ['']
    for (const w of m.name.split(' ')) {
      const t = (lines.at(-1) + ' ' + w).trim()
      if (x.measureText(t).width > 1000) lines.push(w)
      else lines[lines.length - 1] = t
    }
    lines.slice(0, 3).forEach((l, i) => x.fillText(l, 100, 210 + i * 118))
    x.fillStyle = '#d2ff3c'
    x.beginPath()
    x.roundRect(100, 560, 1000, 1000, 70)
    x.fill()
    x.fillStyle = '#fff'
    x.beginPath()
    x.roundRect(190, 650, 820, 820, 34)
    x.fill()
    const grid = qr(link),
      k = 720 / grid.length
    x.fillStyle = '#0a1552'
    grid.forEach((r, i) => r.forEach((on, j) => on && x.fillRect(240 + j * k, 700 + i * k, k + 0.5, k + 0.5)))
    x.fillStyle = '#fff'
    font(650, 44)
    x.letterSpacing = '0px'
    x.fillText('Escanéalo con tu cámara', 100, 1630)
    x.textAlign = 'right'
    x.fillText(s.google.name, 1100, 1630)
    exportPNG('qr-' + m.id + '-' + origin.toLowerCase().replaceAll(' ', '-'), c).then(
      () => notify('Cartel descargado'),
      (e) => notify(e.message, true),
    )
  }
  return (
    <Modal title={'QR de ' + m.name} close={() => back('captacion')} routed wide>
      <div className="cap-qr">
        <div className="cap-poster">
          <h3>{m.name}</h3>
          <div>
            <QR text={link} size={230} />
          </div>
          <small>{origin}</small>
        </div>
        <div className="stack">
          <Select label="¿Dónde lo vas a poner?" value={origin} onChange={(e) => set(e.target.value)}>
            {list.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </Select>
          <p>Cada lugar tiene su propio código. Así sabes cuál trae clientes.</p>
          <form
            className="cap-origin"
            onSubmit={submit((d) => {
              const name = str(d, 'name')
              if (name && setExtra('captacion', 'origenes', [...mine, name], 'Lugar agregado')) set(name)
            })}
          >
            <input name="name" aria-label="Otro lugar" placeholder="Otro lugar" maxLength={28} />
            <Button type="submit">Agregar</Button>
          </form>
          <Button tone="primary" onClick={poster}>
            <Download />
            Descargar cartel
          </Button>
          <Button
            onClick={async () =>
              (await copyText(link))
                ? notify('Enlace copiado')
                : notify('Tu navegador no permitió copiar. Mantén pulsado el enlace.', true)
            }
          >
            <Copy />
            Copiar enlace
          </Button>
          <a className="btn" href={'#captacion/publico/' + m.id + '/' + encodeURIComponent(origin)}>
            <Eye />
            Abrir como cliente
          </a>
          <small>
            {visits(s, m.id, origin)} personas lo abrieron desde {origin}
          </small>
        </div>
      </div>
    </Modal>
  )
}

function Prospects() {
  const s = useStore(),
    [q, set] = useState(''),
    list = s.leads.filter((l) =>
      matches(q, byId(s.clients, l.client).name, byId(s.magnets, l.magnet).name, l.origin, ...l.answers),
    ),
    doubtful = suspicious(s)
  return (
    <div className="stack">
      {doubtful.length > 0 && (
        <section className="cap-doubts">
          <h2>
            <ShieldAlert />
            Contactos por revisar
          </h2>
          {doubtful.map((d) => (
            <div key={d.id}>
              <span className="grow">
                <b>
                  {d.name} · {d.phone}
                </b>
                <small>{doubts(s, d.name, d.phone).join('. ') || 'Sin señales claras'}.</small>
              </span>
              <Button
                onClick={() =>
                  dispatch(
                    [
                      {
                        type: 'responderIman',
                        id: d.magnet,
                        name: d.name,
                        phone: d.phone,
                        answers: d.answers,
                        origin: d.origin,
                        consent: true,
                      },
                      {
                        type: 'extra',
                        module: 'captacion',
                        key: 'dudosos',
                        value: doubtful.filter((x) => x.id !== d.id),
                      },
                    ],
                    'Pasó al CRM',
                  )
                }
              >
                Es real
              </Button>
              <Button
                onClick={() =>
                  setExtra(
                    'captacion',
                    'dudosos',
                    doubtful.filter((x) => x.id !== d.id),
                    'Contacto descartado',
                  )
                }
              >
                Descartar
              </Button>
            </div>
          ))}
        </section>
      )}
      <Card className="stack">
        <div className="spread">
          <Filter value={q} onChange={set} placeholder="Nombre, imán u origen" />
          <span className="muted">{list.length} prospectos</span>
        </div>
        <AdaptiveList
          empty={<Empty title="Aún no hay prospectos">Publica un imán y comparte su QR.</Empty>}
          desktop={{
            heads: ['Persona', 'Respondió', 'Origen', 'Fecha', 'Estado', ''],
            rows: list.map((l, i) => ({
              key: l.client + l.at + i,
              cells: [
                <a className="link" href={'#crm/bandeja/' + l.client}>
                  {byId(s.clients, l.client).name}
                </a>,
                <span>
                  <b>{byId(s.magnets, l.magnet).name}</b>
                  <small>{l.answers.join(' · ')}</small>
                </span>,
                l.origin,
                short(l.at),
                <Badge className={answered(s, l) ? '' : 'amber'}>
                  {salesAfter(s, [l]).length ? 'Compró' : answered(s, l) ? 'Respondido' : 'Espera respuesta'}
                </Badge>,
                <a className="btn" href={'#crm/bandeja/' + l.client}>
                  Abrir chat
                </a>,
              ],
            })),
          }}
          rows={list.map((l, i) => ({
            key: l.client + l.at + i,
            title: byId(s.clients, l.client).name,
            description: l.answers.join(' · ') + ' · ' + l.origin,
            value: salesAfter(s, [l]).length ? 'Compró' : answered(s, l) ? 'Respondido' : 'Espera',
            href: '#crm/bandeja/' + l.client,
          }))}
        />
      </Card>
    </div>
  )
}

function Results() {
  const s = useStore(),
    [id, choose] = useState(''),
    f = funnel(s, id || undefined),
    d = doctor(s, id || undefined),
    places = [
      ...new Set([
        ...s.leads.map((l) => l.origin),
        ...Object.values(
          extra<Record<string, Record<string, number>>>(s, 'captacion', 'visitas', {}),
        ).flatMap(Object.keys),
      ]),
    ]
      .map((o) => {
        const leads = f.leads.filter((l) => l.origin === o),
          sales = salesAfter(s, leads)
        return {
          o,
          seen: Math.max(visits(s, id || undefined, o), leads.length),
          leads: leads.length,
          money: sales.reduce((n, x) => n + x.lines.reduce((a, l) => a + l.price * l.qty, 0), 0),
        }
      })
      .sort((a, b) => b.money - a.money || b.leads - a.leads)
  return (
    <div className="two">
      <div className="stack">
        <Card className="stack">
          <div className="spread">
            <h2>Del escaneo a la compra</h2>
            <Select aria-label="Imán" value={id} onChange={(e) => choose(e.target.value)}>
              <option value="">Todos los imanes</option>
              {s.magnets.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="cap-funnel">
            {f.steps.map((x, i) => (
              <div key={x.label} className={d.step === i && i ? 'leak' : ''}>
                <span>{x.label}</span>
                <i style={{ width: Math.max(4, percent(x.value, f.steps[0].value)) + '%' }}>
                  <b>{x.value}</b>
                </i>
                <small>
                  {i
                    ? percent(x.value, f.steps[i - 1].value) + ' % del paso anterior'
                    : 'Desde todos los lugares'}
                </small>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <Heading title="Por lugar" />
          {places.map((p) => (
            <Row key={p.o} title={p.o} description={p.seen + ' abrieron · ' + p.leads + ' prospectos'}>
              <span className="cap-place">
                <Meter value={p.leads} max={Math.max(1, p.seen)} label={p.o} />
              </span>
              <b>{money(p.money)}</b>
            </Row>
          ))}
        </Card>
      </div>
      <section className="cap-doctor">
        <HeartPulse />
        <small>Doctor del embudo</small>
        <h2>{d.title}</h2>
        <p>{d.why}</p>
        <p className="cap-fix">{d.fix}</p>
        <a className="btn" href={d.href}>
          {d.action}
          <ArrowRight />
        </a>
      </section>
    </div>
  )
}

function Week() {
  const s = useStore(),
    list = plan(s),
    marks = extra<number[]>(s, 'captacion', 'hechos', []),
    current = list.findIndex((d) => !d.done),
    done = list.filter((d) => d.done).length
  return (
    <div className="cap-week">
      <header>
        <div>
          <h2>Consigue clientes esta semana sin pagar anuncios</h2>
          <p>{done === 7 ? 'Plan completo. Repite con otro imán.' : done + ' de 7 pasos listos'}</p>
        </div>
        <Meter value={done} max={7} label="Avance del plan" />
      </header>
      <ol>
        {list.map((d, i) => (
          <li key={d.title} className={d.done ? 'done' : i === current ? 'now' : ''}>
            <span className="cap-day">{d.done ? <Check /> : i + 1}</span>
            <div className="grow">
              <h3>{d.title}</h3>
              <p>{d.how}</p>
            </div>
            <div className="row">
              {!d.done && (
                <Button onClick={() => setExtra('captacion', 'hechos', [...marks, i], 'Paso marcado')}>
                  Ya lo hice
                </Button>
              )}
              <a
                className={'btn ' + (d.done ? 'cap-open ' : '') + (i === current ? 'primary' : '')}
                href={'#' + d.href}
              >
                {i === current ? 'Hacerlo' : 'Abrir'}
              </a>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default function Capture() {
  const s = useStore(),
    phone = usePhone(),
    route = useRoute(),
    tab = route[1] ?? 'imanes',
    all = useMemo(() => funnel(s), [s])
  if (tab === 'publico') {
    const m = s.magnets.find((x) => x.id === route[2])
    return m?.live ? (
      <Player m={m} origin={decodeURIComponent(route[3] ?? m.origin)} />
    ) : (
      <div className="cap-closed">
        <Empty title="Este enlace ya no está disponible">Escribe a la tienda y te ayudamos.</Empty>
      </div>
    )
  }
  if (tab === 'fabrica')
    return (
      <div className="cap">
        <Header title={route[2] === 'nuevo' ? 'Nuevo imán' : 'Editar imán'} />
        <Builder
          key={route[2] + (route[3] ?? '')}
          id={route[2] ?? 'nuevo'}
          kind={kinds.find((k) => k === decodeURIComponent(route[3] ?? ''))}
        />
      </div>
    )
  const magnet = tab === 'qr' ? s.magnets.find((m) => m.id === route[2]) : undefined
  return (
    <div className="cap">
      <Header
        title="Captación"
        subtitle={phone ? all.leads.length + ' prospectos' : 'Desconocidos que se vuelven clientes'}
      >
        <Button tone="primary" onClick={() => go('captacion', 'fabrica', 'nuevo')}>
          <Plus />
          Nuevo imán
        </Button>
      </Header>
      <Tabs
        active={tab === 'imanes' || tab === 'qr' ? 'captacion' : 'captacion/' + tab}
        items={{
          captacion: 'Imanes',
          'captacion/prospectos': 'Prospectos',
          'captacion/resultados': 'Resultados',
          'captacion/plan': 'Plan de 7 días',
        }}
      />
      {tab === 'prospectos' ? (
        <Prospects />
      ) : tab === 'resultados' ? (
        <>
          <Metrics
            items={[
              { label: 'Abrieron', value: all.steps[0].value },
              {
                label: 'Prospectos',
                value: all.leads.length,
                hint: percent(all.leads.length, all.steps[0].value) + ' % termina',
              },
              { label: 'Ventas', value: money(all.money), hint: all.sales.length + ' pedidos pagados' },
              { label: 'Último prospecto', value: s.leads[0] ? date(s.leads[0].at) : '–' },
            ]}
          />
          <Results />
        </>
      ) : tab === 'plan' ? (
        <Week />
      ) : (
        <Magnets />
      )}
      {magnet && <QRSheet m={magnet} />}
    </div>
  )
}
