import { useState } from 'react'
import { Pause, Play, Settings2, Send, Check, MessageSquareText } from 'lucide-react'
import {
  useStore,
  dispatch,
  skills,
  Button,
  Field,
  Modal,
  Card,
  Heading,
  submit,
  str,
  normalize,
  stock,
  byId,
  money,
  bolivars,
  Badge,
  ProductArt,
  Select,
} from '../../core'
import type { Skill, State } from '../../core'

const scenarios: Record<Skill, string> = {
  Vendedor: '¿Cuánto cuesta y qué tallas hay?',
  Seguimiento: '¿Me escribes mañana?',
  Recuperador: 'Dejé mi cotización sin pagar',
  Asesor: '¿Con qué puedo combinarlo?',
  Negociador: '¿Me das un 15 % de descuento?',
  Posventa: 'Quiero cambiar la talla',
  Referidos: 'Quiero invitar a una amiga',
  Mayorista: 'Necesito 12 unidades al mayor',
  Supervisor: 'Quiero hablar con un supervisor',
  Entrenador: '¿Cómo atiendo a un cliente?',
}
const rules: [RegExp, Skill][] = [
  [/supervisor|encargado|queja/, 'Supervisor'],
  [/descuent|rebaja|%|menos|oferta/, 'Negociador'],
  [/mayor|docena|unidades/, 'Mayorista'],
  [/cambio|cambiar|devol|garantia/, 'Posventa'],
  [/amig|referi|invitar/, 'Referidos'],
  [/combin|recomiend|asesor/, 'Asesor'],
  [/atiendo|entren|aprend/, 'Entrenador'],
  [/cotiz|abandone|sin pagar/, 'Recuperador'],
  [/manana|escrib|recordar|luego/, 'Seguimiento'],
  [/precio|cuesta|talla|compr|hola|tienen|disponible/, 'Vendedor'],
]
export function simulate(s: State, id: string, q: string) {
  const agent = s.agent,
    t = normalize(q)
  const p = s.products.find((x) => t.includes(normalize(x.name))) ?? byId(s.products, id)
  const size = t.match(/\b(xl|s|m|l)\b/)?.[0].toUpperCase()
  const n = p.variants
    .filter((v) => !size || v.startsWith(size + ' '))
    .reduce((a, v) => a + stock(s, p.id + ':' + v, s.scope), 0)
  const skill = rules.find(([pattern]) => pattern.test(t))?.[1]
  const result = (text: string) => ({ text, skill: skill ?? 'Consulta', q })
  if (agent.paused) return result('La atención automática está en pausa.')
  if (!skill) return result('No tengo ese dato. ¿Quieres consultar precio, talla o disponibilidad?')
  if (!agent.active.includes(skill))
    return result('La habilidad «' + skill + '» está desactivada. Esta consulta pasa al equipo.')
  const percent = Math.min(agent.limit, Number(t.match(/\d+/)?.[0] ?? agent.limit))
  const suggestion = s.products.find((x) => x.category !== p.category && stock(s, x.id, s.scope) > 0)
  const quantity = Number(t.match(/\d+/)?.[0] ?? 12)
  const answers: Record<Skill, string> = {
    Vendedor:
      p.name +
      ' cuesta ' +
      money(p.price) +
      ' (' +
      bolivars(p.price, s.settings.rate) +
      '). ' +
      (n
        ? 'Quedan ' +
          n +
          (size
            ? ' en ' + size
            : '. Tallas disponibles · ' +
              p.variants.filter((v) => stock(s, p.id + ':' + v, s.scope) > 0).join(', ')) +
          '. ¿Te aparto una?'
        : 'Se agotó. ¿Te apunto en la lista de espera?'),
    Negociador: !n
      ? 'Se agotó ese modelo. Puedo ofrecerte otra prenda.'
      : percent
        ? 'Puedo ofrecerte un ' +
          percent +
          ' % en ' +
          p.name +
          '. Quedaría en ' +
          money(Math.round((p.price * (100 - percent)) / 100)) +
          '.'
        : 'El precio está protegido. Cuesta ' + money(p.price) + '.',
    Asesor: suggestion
      ? 'Te sugiero ' +
        suggestion.name +
        ' por ' +
        money(suggestion.price) +
        '. Juntos suman ' +
        money(p.price + suggestion.price) +
        '.'
      : 'No veo otra prenda disponible para combinar.',
    Seguimiento: 'Claro. ¿A qué hora prefieres que te escribamos y por qué canal?',
    Recuperador: 'Revisemos tu cotización. ¿Me das el número para confirmar el saldo y la disponibilidad?',
    Posventa: 'Con gusto revisamos el cambio. ¿Qué número de pedido tienes y qué talla necesitas?',
    Referidos: 'Puedes compartir el nombre de la tienda y pedirle que nos escriba directamente.',
    Mayorista:
      quantity <= n
        ? 'Tenemos las ' +
          quantity +
          ' unidades. El precio de lista suma ' +
          money(p.price * quantity) +
          '. ¿Quieres una cotización?'
        : 'Quedan ' + n + ' unidades. Podemos consultar al proveedor por las restantes.',
    Supervisor: 'Una persona del equipo puede revisar el caso. ¿Me cuentas qué ocurrió?',
    Entrenador:
      'Primero confirma la talla y la sucursal. Revisa la existencia y el precio antes de reservar.',
  }
  return result(answers[skill])
}
export function AgentView() {
  const s = useStore(),
    a = s.agent,
    [editing, set] = useState(false),
    [q, write] = useState(''),
    [id, choose] = useState(s.products[0].id)
  const [chat, append] = useState<ReturnType<typeof simulate>[]>([])
  function ask(t: string) {
    if (t.trim()) {
      append([simulate(s, id, t), ...chat])
      write('')
    }
  }
  return (
    <div className="agent-layout">
      <Card className="stack">
        <div className="agent-head">
          <span className="agent-name">{a.name[0]}</span>
          <span className="grow">
            <h2>{a.name}</h2>
            <small>Empleado digital · {a.paused ? 'En pausa' : 'Activo'}</small>
          </span>
          {s.role === 'Dueño' && (
            <Button
              onClick={() =>
                dispatch(
                  { type: 'agente', value: { ...a, paused: !a.paused } },
                  a.paused ? 'Atención activa' : 'Atención en pausa',
                )
              }
            >
              {a.paused ? <Play /> : <Pause />}
              {a.paused ? 'Activar' : 'Pausar'}
            </Button>
          )}
        </div>
        <div className="spread">
          <h3>
            Habilidades · {a.active.length}/{skills.length}
          </h3>
          {s.role === 'Dueño' && (
            <Button tone="ghost" onClick={() => set(true)}>
              <Settings2 />
              Configurar
            </Button>
          )}
        </div>
        <small>
          Descuento máximo de {a.limit} %. Cada habilidad cambia cómo responde {a.name}.
        </small>
        <div className="abilities">
          {skills.map((k) => (
            <button
              key={k}
              role="switch"
              aria-checked={a.active.includes(k)}
              disabled={s.role !== 'Dueño'}
              onClick={() =>
                dispatch({
                  type: 'agente',
                  value: {
                    ...a,
                    active: a.active.includes(k) ? a.active.filter((x) => x !== k) : [...a.active, k],
                  },
                })
              }
            >
              {k}
              <span>{a.active.includes(k) && <Check />}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card className="stack">
        <Heading title="Simula una conversación">
          <Badge>Simulado</Badge>
        </Heading>
        <div className="row">
          <ProductArt p={byId(s.products, id)} size={58} />
          <Select
            aria-label="Producto de la consulta"
            className="grow"
            value={id}
            onChange={(e) => choose(e.target.value)}
          >
            {s.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {money(p.price)}
              </option>
            ))}
          </Select>
        </div>
        <form className="row" onSubmit={submit(() => ask(q))}>
          <input
            required
            aria-label="Mensaje como cliente"
            className="grow"
            value={q}
            onChange={(e) => write(e.target.value)}
            placeholder="Escribe como cliente"
          />
          <Button type="submit" tone="primary" aria-label="Simular respuesta">
            <Send />
          </Button>
        </form>
        <div className="stack" aria-live="polite">
          {chat.map((m, i) => (
            <div key={i} className="inset stack">
              <strong>{m.q}</strong>
              <p>{m.text}</p>
              <small>
                {a.name} · {m.skill}
              </small>
            </div>
          ))}
        </div>
        <h3>Prueba una habilidad</h3>
        <div className="row">
          {skills.map((k) => (
            <Button key={k} onClick={() => ask(scenarios[k])}>
              <MessageSquareText />
              {k}
            </Button>
          ))}
        </div>
      </Card>
      {editing && (
        <Modal title="Configurar empleado" close={() => set(false)}>
          <form
            onSubmit={submit((d) => {
              if (
                dispatch(
                  { type: 'agente', value: { ...a, name: str(d, 'name'), limit: +str(d, 'limit') } },
                  'Configuración guardada',
                )
              )
                set(false)
            })}
          >
            <Field label="Nombre" name="name" required maxLength={36} defaultValue={a.name} />
            <Field
              label="Descuento máximo (%)"
              name="limit"
              type="number"
              min={0}
              max={80}
              required
              defaultValue={a.limit}
            />
            <Button tone="primary" type="submit">
              Guardar cambios
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}
