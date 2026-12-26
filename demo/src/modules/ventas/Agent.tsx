import { useEffect, useRef, useState } from 'react'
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
  simulate,
  AIPrice,
  byId,
  money,
  ProductArt,
  Select,
} from '../../core'
import type { Skill } from '../../core'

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
export function AgentView() {
  const s = useStore(),
    a = s.agent,
    [editing, set] = useState(false),
    [q, write] = useState(''),
    [id, choose] = useState(s.products[0].id)
  const [chat, append] = useState<ReturnType<typeof simulate>[]>(() => [simulate(s, id, scenarios.Vendedor)])
  const chatLog = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (chatLog.current) chatLog.current.scrollTop = chatLog.current.scrollHeight
  }, [chat])
  function ask(t: string) {
    if (t.trim()) {
      append([...chat, simulate(s, id, t)])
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
        <AIPrice />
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
        <Heading title={'Conversación con ' + a.name}></Heading>
        <div className="row">
          <ProductArt p={byId(s.products, id)} size={58} />
          <Select
            aria-label="Producto de la consulta"
            className="grow"
            value={id}
            onChange={(e) => {
              choose(e.target.value)
              append([simulate(s, e.target.value, scenarios.Vendedor)])
            }}
          >
            {s.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {money(p.price)}
              </option>
            ))}
          </Select>
        </div>
        <div tabIndex={0} ref={chatLog} className="stack sample-chat" aria-live="polite">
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
        <h3>Sugerencias</h3>
        <div className="row prompts">
          {skills.map((k) => (
            <Button key={k} onClick={() => ask(scenarios[k])}>
              <MessageSquareText />
              {k}
            </Button>
          ))}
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
          <Button type="submit" tone="primary" aria-label="Enviar consulta">
            <Send />
          </Button>
        </form>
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
