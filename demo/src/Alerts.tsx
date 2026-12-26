import { useState } from 'react'
import {
  Bell,
  Check,
  Settings,
  MessageCircle,
  Package,
  Clock,
  Wallet,
  CircleDollarSign,
  ClipboardCheck,
  Star,
  ChartNoAxesCombined,
  Moon,
  Repeat2,
  Target,
} from 'lucide-react'
import {
  approvalInfo,
  useStore,
  dispatch,
  availableAlertKinds,
  alertGroups,
  visibleAlerts,
  go,
  byId,
  day,
  short,
  dateKey,
  hour,
  money,
  sum,
  total,
  Select,
  Field,
  Button,
  BottomSheet,
  Empty,
  Row,
  PayForm,
  Card,
  IconButton,
  useRoute,
  back,
  Modal,
} from './core'
import type { AlertKind, BusinessAlert, Order } from './core'

const icons = {
  Mensaje: MessageCircle,
  Promesa: Clock,
  'Pago recibido': Wallet,
  'Pago por confirmar': CircleDollarSign,
  'Existencia baja': Package,
  'Anuncio frenado': ChartNoAxesCombined,
  'Por aprobar': ClipboardCheck,
  Recompra: Repeat2,
  Reseña: Star,
  Meta: Target,
  'Cierre del día': Moon,
}
export function Preferences({ close }: { close: () => void }) {
  const s = useStore(),
    prefs = s.preferences[s.role]
  const [permission, set] = useState('Notification' in window ? Notification.permission : 'unsupported')
  const change = (value: Partial<typeof prefs>) => dispatch({ type: 'preferencias', value })
  async function enable() {
    try {
      const result = await Notification.requestPermission()
      set(result)
      change({ system: result === 'granted' })
    } catch {
      set('unsupported')
    }
  }
  return (
    <BottomSheet title={'Avisos · ' + s.role} close={close}>
      <h3>En este dispositivo</h3>
      <p>
        Mientras uses Atarraya, puedes recibir avisos del sistema aunque estés en otra ventana. Los títulos
        pueden verse en la pantalla bloqueada.
      </p>
      {permission === 'unsupported' ? (
        <small>
          Este navegador no permite avisos del sistema. En iPhone abre Atarraya desde la pantalla de inicio.
          Los de la aplicación siguen disponibles.
        </small>
      ) : permission === 'denied' ? (
        <p>
          Los avisos están bloqueados. En los permisos del sitio, permite las notificaciones y vuelve a abrir
          Atarraya. Seguirás viéndolas aquí.
        </p>
      ) : prefs.system && permission === 'granted' ? (
        <Button onClick={() => change({ system: false })}>Desactivar avisos</Button>
      ) : (
        <Button tone="primary" onClick={enable}>
          <Bell />
          Activar avisos
        </Button>
      )}
      <h3>Horas de descanso</h3>
      <small>Los avisos llegan al centro en silencio. Usa la misma hora para quitar el descanso.</small>
      <div className="grid2 times">
        <Field
          label="Desde"
          type="time"
          value={prefs.restStart}
          onChange={(e) => change({ restStart: e.target.value })}
        />
        <Field
          label="Hasta"
          type="time"
          value={prefs.restEnd}
          onChange={(e) => change({ restEnd: e.target.value })}
        />
      </div>
      <Field
        type="checkbox"
        label="Resumen del día a las 20:00"
        checked={prefs.summary}
        onChange={(e) => change({ summary: e.target.checked })}
      />
      <h3>Recibir por tipo</h3>
      <div className="choices">
        {availableAlertKinds(s.role)
          .filter((k) => k !== 'Cierre del día')
          .map((k) => (
            <Field
              key={k}
              type="checkbox"
              label={k}
              checked={!prefs.muted.includes(k)}
              onChange={(e) =>
                change({ muted: e.target.checked ? prefs.muted.filter((x) => x !== k) : [...prefs.muted, k] })
              }
            />
          ))}
      </div>
      <Button tone="primary" onClick={close}>
        Listo
      </Button>
    </BottomSheet>
  )
}
function AlertRow({ n, close }: { n: BusinessAlert; close: () => void }) {
  const s = useStore(),
    Icon = icons[n.kind],
    unread = !n.read.includes(s.role),
    [, section, id] = n.path.split('/')
  const [pay, set] = useState<Order>()
  const order = s.orders.find((o) => o.id === id && o.stage === 'Pedido')
  const pending =
    n.kind === 'Por aprobar' && s.approvals.find((a) => a.id === section && a.status === 'Pendiente')
  const read = () => dispatch({ type: 'leerAviso', id: n.id })
  const open = () => {
    read()
    close()
    go(n.path)
  }
  return (
    <div className={'alert-row ' + (unread ? 'unread' : '')}>
      <button className="alert-target" onClick={open}>
        <span className="tile">
          <Icon />
        </span>
        <span className="grow">
          <strong>{n.title}</strong>
          <small>
            {n.kind} · {dateKey(n.at) === dateKey(s.now) ? hour(n.at) : short(n.at)}
          </small>
        </span>
      </button>
      {unread && (
        <IconButton label="Marcar como leída" onClick={read}>
          <i className="dot" />
        </IconButton>
      )}
      <div className="alert-actions">
        {pending && (
          <>
            <small>{approvalInfo(s, pending)}</small>
            <Button
              tone="subtle"
              onClick={() => dispatch({ type: 'aprobar', id: pending.id }, 'Aprobación registrada')}
            >
              Aprobar
            </Button>
          </>
        )}
        {n.kind === 'Mensaje' && (
          <Button tone="ghost" onClick={open}>
            Responder
          </Button>
        )}
        {n.kind === 'Pago por confirmar' && order && (
          <Button
            tone="ghost"
            onClick={() => {
              read()
              set(order)
            }}
          >
            Cobrar
          </Button>
        )}
      </div>
      {pay && <PayForm o={pay} close={() => set(undefined)} />}
    </div>
  )
}
export function Alerts({ close }: { close: () => void }) {
  const s = useStore(),
    [kind, choose] = useState<AlertKind>(),
    [unread, toggle] = useState<boolean | 'read'>(false),
    [prefs, edit] = useState(false)
  const groups = alertGroups(s, kind, unread),
    today = dateKey(s.now)
  return (
    <>
      <div className="spread">
        <Button onClick={() => dispatch({ type: 'leerAviso', id: '*' }, 'Avisos leídos')}>
          <Check />
          Marcar todas como leídas
        </Button>
        <IconButton label="Preferencias de avisos" onClick={() => edit(true)}>
          <Settings />
        </IconButton>
      </div>
      <div className="alert-filter">
        <Select
          aria-label="Tipo de aviso"
          value={kind ?? ''}
          onChange={(e) => choose((e.target.value as AlertKind) || undefined)}
        >
          <option value="">Todos los tipos</option>
          {availableAlertKinds(s.role).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </Select>
        <Select
          aria-label="Estado de lectura"
          value={unread === 'read' ? 'read' : unread ? 'unread' : ''}
          onChange={(e) => toggle(e.target.value === 'read' ? 'read' : e.target.value === 'unread')}
        >
          <option value="">Todas</option>
          <option value="unread">Sin leer</option>
          <option value="read">Leídas</option>
        </Select>
      </div>
      {['Hoy', 'Anteriores'].map((title, i) => {
        const list = groups.filter((g) => (dateKey(g[0].at) === today) === (i === 0))
        return list.length ? (
          <div className="alert-list" key={title}>
            <h3>{title}</h3>
            {list.map((g) => (
              <div key={g[0].id}>
                <AlertRow close={close} n={g[0]} />
                {g.length > 1 && (
                  <details>
                    <summary>
                      {g.length - 1} más · {g[0].kind}
                    </summary>
                    {g.slice(1).map((n) => (
                      <AlertRow close={close} n={n} key={n.id} />
                    ))}
                  </details>
                )}
              </div>
            ))}
          </div>
        ) : null
      })}
      {!groups.length && <Empty title="Estás al día">No quedan avisos con estos filtros.</Empty>}
      {prefs && <Preferences close={() => edit(false)} />}
    </>
  )
}
export function DailySummary() {
  const s = useStore(),
    [, , dayKey = dateKey(s.now - day)] = useRoute()
  const list = s.orders.filter((o) => o.paidAt && dateKey(o.paidAt) === dayKey && o.stage === 'Pagado')
  const alert = visibleAlerts(s).find((n) => n.path === 'inicio/cierre/' + dayKey)
  return (
    <Modal routed side title="Cierre del día" close={() => back()}>
      <h3>{dayKey}</h3>
      <p>{alert?.title} al cierre</p>
      <Card>
        <h3>{money(sum(list, (o) => total(s, o)))} en ventas del día</h3>
        {list.map((o) => (
          <Row
            key={o.id}
            title={byId(s.clients, o.client).name}
            description={o.id}
            href={'#ventas/pedidos/' + o.id}
          >
            {money(total(s, o))}
          </Row>
        ))}
      </Card>
    </Modal>
  )
}
