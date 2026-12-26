import { useRef, useState } from 'react'
import {
  ArrowRight,
  AudioLines,
  Camera,
  Check,
  CircleAlert,
  Download,
  Landmark,
  Link2,
  Lock,
  PencilLine,
  Play,
  Plus,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react'
import {
  AIPrice,
  AdaptiveList,
  Badge,
  Button,
  Card,
  Confirm,
  DonutChart,
  Empty,
  Field,
  Filter,
  Header,
  Heading,
  Modal,
  Select,
  Tabs,
  accountBook,
  accounts,
  branches,
  cash,
  cents,
  date,
  dateKey,
  day,
  dispatch,
  exportCSV,
  extra,
  fromInput,
  go,
  localInput,
  matches,
  money,
  notify,
  number,
  percent,
  scoped,
  setExtra,
  short,
  str,
  submit,
  sum,
  trialBalance,
  usePhone,
  useRemember,
  useRoute,
  useStore,
} from '../../core'
import type { Account, Branch, Entry } from '../../core'
import {
  cashIn,
  cashOut,
  categories,
  closing,
  codeOf,
  commitments,
  decisions,
  periods,
  plan,
  previousMonth,
  purchaseBook,
  range,
  readBank,
  readExpense,
  results,
  salesBook,
  sheet,
  suggestions,
  tax,
} from './logic'
import type { Category, Period } from './logic'
import './contable.css'

const monthName = (key: string) =>
  date(Date.parse(key + '-15T12:00:00-04:00'), { month: 'long', year: 'numeric' })
const usd = (n: number) => n / 100
const fullDate = (n: number) => date(n, { day: '2-digit', month: '2-digit', year: 'numeric' })

function PeriodPick({ value, set }: { value: Period; set: (p: Period) => void }) {
  return (
    <Select aria-label="Periodo" value={value} onChange={(e) => set(e.target.value as Period)}>
      {Object.entries(periods).map(([k, v]) => (
        <option key={k} value={k}>
          {v}
        </option>
      ))}
    </Select>
  )
}

function Owner() {
  const s = useStore(),
    [period, set] = useRemember<Period>('contable.periodo', 'mes'),
    span = range(s, period),
    r = results(s, span),
    out = cashOut(s, span),
    promised = commitments(s),
    now = cash(s),
    free = now - sum(promised, (x) => x.value),
    keep = percent(r.net, r.sales)
  return (
    <div className="owner">
      <section className="gain">
        <div className="spread">
          <span>Lo que de verdad ganaste</span>
          <PeriodPick value={period} set={set} />
        </div>
        <h2>{money(r.net)}</h2>
        <p>
          {r.sales > 0
            ? r.net >= 0
              ? 'De cada $100 que vendiste te quedaron $' + keep + '.'
              : 'Vendiste menos de lo que costó operar.'
            : 'Aún no hay ventas en este periodo.'}
        </p>
        <div className="falls">
          <div>
            <span>Ventas</span>
            <i>
              <b style={{ width: '100%' }} />
            </i>
            <strong>{money(r.sales)}</strong>
          </div>
          {r.costs
            .filter((c) => c.amount)
            .map((c, i, all) => {
              const before = sum(all.slice(0, i), (x) => x.amount),
                n = Math.min(100, percent(c.amount, r.sales))
              return (
                <div key={c.account}>
                  <span>{c.account}</span>
                  <i>
                    <b
                      className="minus"
                      style={{
                        width: n + '%',
                        marginRight: Math.min(100 - n, percent(before, r.sales)) + '%',
                      }}
                    />
                  </i>
                  <strong>{money(-c.amount)}</strong>
                </div>
              )
            })}
          <div className="falls-end">
            <span>Te queda</span>
            <i>
              <b style={{ width: Math.max(0, keep) + '%' }} />
            </i>
            <strong>{money(r.net)}</strong>
          </div>
        </div>
      </section>
      <Card className="stack cash-card">
        <div>
          <small>Dinero en caja</small>
          <h2>{money(now)}</h2>
        </div>
        <div className="reserve" role="img" aria-label={'Libre ' + money(free)}>
          <i style={{ flex: Math.max(0, free) }} />
          {promised.map((x) => (
            <i key={x.label} className="held" style={{ flex: x.value }} />
          ))}
        </div>
        <div className="spread">
          <b>Libre para usar</b>
          <b className={free < 0 ? 'warn' : ''}>{money(free)}</b>
        </div>
        {promised.map((x) => (
          <a className="spread" key={x.label} href={x.href}>
            <span className="muted">{x.label}</span>
            <span>{money(x.value)}</span>
          </a>
        ))}
        <small>
          En {periods[period].toLowerCase()} entraron {money(cashIn(s, span))}.
        </small>
      </Card>
      <Card className="stack">
        <Heading title="A dónde se fue el dinero">
          <Button tone="ghost" onClick={() => go('contable', 'gastos')}>
            Ver gastos
          </Button>
        </Heading>
        {out.length ? (
          <>
            <DonutChart label="Salidas" data={out} format={money} />
            {out.map((x) => (
              <div className="spread" key={x.label}>
                <span>{x.label}</span>
                <b>
                  {money(x.value)}{' '}
                  <small className="inline">
                    {percent(
                      x.value,
                      sum(out, (y) => y.value),
                    )}{' '}
                    %
                  </small>
                </b>
              </div>
            ))}
          </>
        ) : (
          <Empty title="Sin salidas de caja" />
        )}
      </Card>
      <Card>
        <Heading title="Qué conviene decidir" />
        {decisions(s).map((d, i) => (
          <a className="decide" href={d.href} key={d.title}>
            <i>{i + 1}</i>
            <span className="grow">
              <b>{d.title}</b>
              <small>{d.why}</small>
            </span>
            <span className="link">
              {d.action}
              <ArrowRight />
            </span>
          </a>
        ))}
        {!decisions(s).length && <Empty title="Nada urgente por decidir" />}
      </Card>
    </div>
  )
}

const receipts = [
  {
    shop: 'Envíos Carabobo',
    lines: ['3 entregas locales', 'La Trigaleña'],
    total: 'Bs 1.350,00',
    text: 'Envíos Carabobo, 3 entregas La Trigaleña 1350 Bs',
  },
  {
    shop: 'Papelería Centro',
    lines: ['50 bolsas kraft', '1 rollo de etiquetas'],
    total: '$18,50',
    text: 'Papelería Centro, bolsas y etiquetas 18,50 $',
  },
]
const voices = [
  'Pagué 12 dólares de taxi para llevar mercancía a La Trigaleña',
  'Se fueron 4.500 bolívares en el internet de El Viñedo',
]
function ExpenseForm({ start = '', close }: { start?: string; close: () => void }) {
  const s = useStore(),
    fallback: Branch = s.scope === 'Todas' ? branches[0] : s.scope,
    [way, choose] = useState(start || 'foto'),
    [text, write] = useState(''),
    [photo, attach] = useState(''),
    [speaking, speak] = useState(-1),
    file = useRef<HTMLInputElement>(null)
  const read = readExpense(s, text, fallback)
  function play(i: number) {
    window.speechSynthesis?.cancel()
    if (speaking === i) return speak(-1)
    speak(i)
    write(voices[i])
    attach('')
    if (!('speechSynthesis' in window)) return speak(-1)
    const u = new SpeechSynthesisUtterance(voices[i])
    u.lang = 'es-MX'
    u.onend = u.onerror = () => speak(-1)
    speechSynthesis.speak(u)
  }
  return (
    <Modal
      title="Registrar gasto"
      close={() => {
        window.speechSynthesis?.cancel()
        close()
      }}
      wide
    >
      <div className="ways">
        {(
          [
            ['foto', 'Foto', Camera],
            ['audio', 'Audio', AudioLines],
            ['mano', 'A mano', PencilLine],
          ] as const
        ).map(([k, t, Icon]) => (
          <button
            key={k}
            type="button"
            aria-pressed={way === k}
            onClick={() => {
              choose(k)
              write('')
              attach('')
            }}
          >
            <Icon />
            {t}
          </button>
        ))}
      </div>
      {way === 'foto' && (
        <div className="receipts">
          {receipts.map((r) => (
            <button
              key={r.shop}
              type="button"
              className="ticket"
              aria-pressed={text === r.text}
              onClick={() => {
                attach('')
                write(r.text)
              }}
            >
              <b>{r.shop}</b>
              {r.lines.map((l) => (
                <small key={l}>{l}</small>
              ))}
              <strong>{r.total}</strong>
            </button>
          ))}
          <button type="button" className="ticket own" onClick={() => file.current!.click()}>
            {photo ? <img src={photo} alt="Recibo elegido" /> : <Upload />}
            <b>{photo ? 'Cambiar foto' : 'Subir mi recibo'}</b>
          </button>
          <input
            ref={file}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (!f) return
              write('')
              attach(URL.createObjectURL(f))
            }}
          />
        </div>
      )}
      {way === 'audio' && (
        <div className="stack">
          {voices.map((v, i) => (
            <button key={v} type="button" className="voice" aria-pressed={text === v} onClick={() => play(i)}>
              <span className="tile">{speaking === i ? <Square /> : <Play />}</span>
              <span className="grow">{v}</span>
            </button>
          ))}
          <label className="field">
            O escríbelo como lo dirías
            <input
              value={text}
              onChange={(e) => write(e.target.value)}
              placeholder="Compré bolsas por 15 dólares"
            />
          </label>
        </div>
      )}
      {(way === 'mano' || text || photo) && (
        <form
          key={way + text + photo}
          onSubmit={submit((d) => {
            const category = str(d, 'category') as Category
            if (
              dispatch(
                {
                  type: 'registrarAsiento',
                  value: {
                    memo: category + ' · ' + str(d, 'memo'),
                    amount: cents(str(d, 'amount')),
                    branch: str(d, 'branch') as Branch,
                    debit: category === 'Publicidad' ? 'Publicidad' : 'Gastos',
                    credit: 'Caja',
                  },
                },
                'Gasto registrado en caja',
              )
            ) {
              window.speechSynthesis?.cancel()
              close()
            }
          })}
        >
          {text && (
            <p className="understood">
              <Sparkles />
              {read.amount
                ? 'Entendí ' +
                  money(read.amount) +
                  (read.inBs ? ' (Bs ' + number(read.original) + ' a ' + number(s.settings.rate) + ')' : '') +
                  '. Confirma antes de guardar.'
                : 'No encontré el monto. Escríbelo abajo.'}
            </p>
          )}
          {photo && <p>Escribe el monto que aparece en el recibo y confirma.</p>}
          <div className="grid2">
            <Field
              label="Importe en USD"
              name="amount"
              type="number"
              step=".01"
              min=".01"
              required
              defaultValue={read.amount ? read.amount / 100 : ''}
            />
            <Select label="Tipo de gasto" name="category" defaultValue={read.category}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </div>
          <Field label="Concepto" name="memo" required maxLength={90} defaultValue={text} />
          <Select label="Sucursal" name="branch" defaultValue={read.branch}>
            {branches.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </Select>
          <Button type="submit" tone="primary">
            Confirmar gasto
          </Button>
        </form>
      )}
      {way !== 'mano' && <AIPrice />}
    </Modal>
  )
}

function Expenses({ add }: { add: (way: string) => void }) {
  const s = useStore(),
    [q, set] = useState(''),
    [period, choose] = useRemember<Period>('contable.periodo', 'mes'),
    [from, to] = range(s, period)
  const list = scoped(s, s.entries).filter(
    (e) =>
      e.credit === 'Caja' &&
      ['Gastos', 'Publicidad', 'Sueldos'].includes(e.debit) &&
      e.at >= from &&
      e.at < to &&
      matches(q, e.memo, e.debit),
  )
  return (
    <div className="two">
      <Card className="stack">
        <div className="spread toolbar">
          <Filter value={q} onChange={set} placeholder="Concepto o cuenta" />
          <PeriodPick value={period} set={choose} />
        </div>
        <AdaptiveList
          empty={<Empty title="Sin gastos en este periodo" />}
          desktop={{
            heads: ['Concepto', 'Cuenta', 'Sucursal', 'Fecha', 'Importe'],
            rows: list.map((e) => ({
              key: e.id,
              cells: [<b>{e.memo}</b>, e.debit, e.branch, short(e.at), <b>{money(e.amount)}</b>],
            })),
          }}
          rows={list.map((e) => ({
            key: e.id,
            title: e.memo,
            description: e.debit + ' · ' + date(e.at) + ' · ' + e.branch,
            value: money(e.amount),
          }))}
        />
        <div className="spread">
          <span>{list.length} gastos</span>
          <h2>{money(sum(list, (e) => e.amount))}</h2>
        </div>
      </Card>
      <section className="fast stack">
        <h2>Registra un gasto en segundos</h2>
        <button onClick={() => add('foto')}>
          <Camera />
          <span>
            <b>Foto del recibo</b>
            <small>Lee el monto y el concepto</small>
          </span>
        </button>
        <button onClick={() => add('audio')}>
          <AudioLines />
          <span>
            <b>Cuéntalo en un audio</b>
            <small>En dólares o bolívares</small>
          </span>
        </button>
        <button onClick={() => add('mano')}>
          <PencilLine />
          <span>
            <b>Escríbelo</b>
            <small>Monto, tipo y sucursal</small>
          </span>
        </button>
        <AIPrice />
      </section>
    </div>
  )
}

const reports = {
  diario: 'Diario',
  mayor: 'Mayor',
  comprobacion: 'Comprobación',
  resultados: 'Resultados',
  balance: 'Balance general',
  ventas: 'Libro de ventas',
  compras: 'Libro de compras',
  cuentas: 'Plan de cuentas',
}
type Report = keyof typeof reports
function EntryForm({ close }: { close: () => void }) {
  const s = useStore()
  return (
    <Modal title="Nuevo asiento" close={close}>
      <form
        onSubmit={submit((d) => {
          if (
            dispatch(
              {
                type: 'registrarAsiento',
                value: {
                  debit: str(d, 'debit') as Account,
                  credit: str(d, 'credit') as Account,
                  amount: cents(str(d, 'amount')),
                  memo: str(d, 'memo'),
                  branch: str(d, 'branch') as Branch,
                },
              },
              'Asiento registrado',
            )
          )
            close()
        })}
      >
        <div className="grid2">
          <Select label="Debe" name="debit" defaultValue="Gastos">
            {accounts.map((a) => (
              <option key={a} value={a}>
                {codeOf(a)} · {a}
              </option>
            ))}
          </Select>
          <Select label="Haber" name="credit" defaultValue="Caja">
            {accounts.map((a) => (
              <option key={a} value={a}>
                {codeOf(a)} · {a}
              </option>
            ))}
          </Select>
        </div>
        <Field label="Importe en USD" name="amount" type="number" step=".01" min=".01" required />
        <Field label="Concepto" name="memo" required />
        <Select label="Sucursal" name="branch" defaultValue={s.scope === 'Todas' ? branches[0] : s.scope}>
          {branches.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </Select>
        <Button type="submit" tone="primary">
          Registrar asiento
        </Button>
      </form>
    </Modal>
  )
}
const origin = (e: Entry) =>
  e.ref?.startsWith('P-')
    ? '#ventas/pedidos/' + e.ref
    : e.ref?.startsWith('OC')
      ? '#inventario/compras'
      : e.ref?.startsWith('N')
        ? '#equipo/nomina'
        : e.ref?.startsWith('AD')
          ? '#anuncios/campanas/' + e.ref
          : undefined

function Books({ kind, param }: { kind: Report; param?: string }) {
  const s = useStore(),
    [q, set] = useState(''),
    [period, choose] = useRemember<Period>('contable.periodo', 'mes'),
    [max, more] = useState(40),
    [adding, add] = useState(false),
    span = range(s, period),
    [from, to] = span
  const account = accounts.find((a) => a === decodeURIComponent(param ?? '')) ?? 'Caja'
  const inside = (e: Entry) => e.at >= from && e.at < to
  let heads: string[] = [],
    rows: { key: string; plain: (string | number)[]; href?: string; strong?: boolean }[] = [],
    foot: React.ReactNode = null
  if (kind === 'diario') {
    heads = ['Fecha', 'Asiento', 'Debe', 'Haber', 'Concepto', 'Importe']
    const list = scoped(s, s.entries).filter(
      (e) => inside(e) && matches(q, e.id, e.memo, e.debit, e.credit, e.ref ?? ''),
    )
    rows = list.map((e) => ({
      key: e.id,
      href: origin(e),
      plain: [short(e.at), e.id, e.debit, e.credit, e.memo, usd(e.amount)],
    }))
    const n = sum(list, (e) => e.amount)
    foot = (
      <span>
        Debe {money(n)} · Haber {money(n)}
      </span>
    )
  } else if (kind === 'mayor') {
    heads = ['Fecha', 'Concepto', 'Contrapartida', 'Debe', 'Haber', 'Saldo']
    let run = 0
    const list = [...accountBook(s, account)].sort(
      (a, b) => a.at - b.at || a.id.localeCompare(b.id, 'es', { numeric: true }),
    )
    const all = list.map((e) => {
      const debit = e.debit === account
      run += debit ? e.amount : -e.amount
      return {
        e,
        key: e.id,
        href: origin(e),
        plain: [
          short(e.at),
          e.memo,
          debit ? e.credit : e.debit,
          debit ? usd(e.amount) : '',
          debit ? '' : usd(e.amount),
          usd(run),
        ],
      }
    })
    rows = all.filter(({ e }) => inside(e) && matches(q, e.memo)).reverse()
    foot = (
      <span>
        Saldo de {account}: <b>{money(run)}</b>
      </span>
    )
  } else if (kind === 'comprobacion') {
    heads = ['Código', 'Cuenta', 'Debe', 'Haber', 'Saldo']
    const list = trialBalance(s),
      d = sum(list, (x) => x.debit),
      h = sum(list, (x) => x.credit)
    rows = list
      .filter((x) => matches(q, x.account))
      .map((x) => ({
        key: x.account,
        href: '#contable/reportes/mayor/' + encodeURIComponent(x.account),
        plain: [codeOf(x.account), x.account, usd(x.debit), usd(x.credit), usd(x.balance)],
      }))
    foot = (
      <span className="row">
        <Check />
        {d === h ? 'Cuadra: ' + money(d) + ' en cada lado' : 'No cuadra por ' + money(d - h)}
      </span>
    )
  } else if (kind === 'resultados') {
    heads = ['Cuenta', 'Importe', 'De cada $100']
    const r = results(s, span)
    rows = [
      { key: 'v', plain: ['Ventas', usd(r.sales), 100], strong: true },
      ...r.costs.map((c) => ({
        key: c.account,
        href: '#contable/reportes/mayor/' + encodeURIComponent(c.account),
        plain: [c.account, usd(-c.amount), percent(c.amount, r.sales)],
      })),
      { key: 'n', plain: ['Ganancia', usd(r.net), percent(r.net, r.sales)], strong: true },
    ]
  } else if (kind === 'balance') {
    heads = ['Grupo', 'Cuenta', 'Importe']
    const b = sheet(s)
    const block = (name: string, l: { account: string; amount: number }[], n: number) => [
      ...l.map((x) => ({ key: name + x.account, plain: [name, x.account, usd(x.amount)] })),
      { key: name, plain: ['Total ' + name.toLowerCase(), '', usd(n)], strong: true },
    ]
    rows = [
      ...block('Activo', b.assets, b.totals[0]),
      ...block('Pasivo', b.debts, b.totals[1]),
      ...block('Patrimonio', b.equity, b.totals[2]),
    ]
    foot = (
      <span className="row">
        <Check />
        {b.totals[0] === b.totals[1] + b.totals[2]
          ? 'Activo igual a pasivo más patrimonio'
          : 'Revisa la diferencia de ' + money(b.totals[0] - b.totals[1] - b.totals[2])}
      </span>
    )
  } else if (kind === 'cuentas') {
    heads = ['Código', 'Cuenta', 'Grupo', 'Saldo']
    const list = trialBalance(s)
    rows = plan.map((x) => ({
      key: x.code,
      href: '#contable/reportes/mayor/' + encodeURIComponent(x.account),
      plain: [x.code, x.account, x.group, usd(byIdAccount(list, x.account))],
    }))
    rows.sort((a, b) => String(a.plain[0]).localeCompare(String(b.plain[0])))
  } else {
    heads = ['Fecha', 'Documento', kind === 'ventas' ? 'Cliente' : 'Proveedor', 'Base', 'IVA', 'Total']
    const list = (kind === 'ventas' ? salesBook : purchaseBook)(s, span).filter((x) =>
      matches(q, x.id, x.client),
    )
    rows = list.map((x) => ({
      key: x.id,
      href: kind === 'ventas' ? '#facturacion/facturas/' + x.id : '#inventario/compras',
      plain: [
        fullDate(x.at),
        x.id + (x.void ? ' · Anulada' : ''),
        x.client,
        usd(x.base),
        usd(x.tax),
        usd(x.amount),
      ],
    }))
    foot = (
      <span>
        Base {money(sum(list, (x) => x.base))} · IVA {money(sum(list, (x) => x.tax))} · Total{' '}
        <b>{money(sum(list, (x) => x.amount))}</b>
      </span>
    )
  }
  const cell = (v: string | number, i: number) =>
    typeof v === 'number' ? (heads[i] === 'De cada $100' ? v : money(cents(v))) : v
  const dated = !['comprobacion', 'balance', 'cuentas'].includes(kind),
    shown = rows.slice(0, max)
  return (
    <div className="stack">
      <div className="reports" role="group" aria-label="Reporte">
        {Object.entries(reports).map(([k, v]) => (
          <a key={k} href={'#contable/reportes/' + k} aria-current={k === kind ? 'page' : undefined}>
            {v}
          </a>
        ))}
      </div>
      <Card className="stack">
        <div className="spread">
          <div className="row toolbar grow">
            {['diario', 'mayor', 'comprobacion', 'ventas', 'compras'].includes(kind) && (
              <Filter value={q} onChange={set} placeholder="Buscar" />
            )}
            {kind === 'mayor' && (
              <Select
                aria-label="Cuenta"
                value={account}
                onChange={(e) => go('contable', 'reportes', 'mayor', encodeURIComponent(e.target.value))}
              >
                {accounts.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </Select>
            )}
            {dated && <PeriodPick value={period} set={choose} />}
          </div>
          <div className="row">
            {kind === 'diario' && (
              <Button onClick={() => add(true)}>
                <Plus />
                Asiento
              </Button>
            )}
            <Button
              onClick={() => {
                exportCSV(kind, [heads, ...rows.map((r) => r.plain)])
                notify(reports[kind] + ' exportado')
              }}
            >
              <Download />
              CSV
            </Button>
          </div>
        </div>
        {foot && <div className="foot">{foot}</div>}
        <AdaptiveList
          empty={<Empty title="Sin movimientos en este periodo" />}
          desktop={{
            heads,
            rows: shown.map((r) => ({
              key: r.key,
              cells: r.plain.map((v, i) =>
                i ===
                  (kind === 'diario' || kind === 'ventas'
                    ? 1
                    : kind === 'balance'
                      ? -1
                      : ['comprobacion', 'mayor', 'cuentas'].includes(kind)
                        ? 1
                        : 0) && r.href ? (
                  <a className="link" href={r.href}>
                    {cell(v, i)}
                  </a>
                ) : r.strong ? (
                  <b>{cell(v, i)}</b>
                ) : (
                  cell(v, i)
                ),
              ),
            })),
          }}
          rows={shown.map((r) => {
            const texts = r.plain.map(cell),
              nums = r.plain.flatMap((v, i) => (typeof v === 'number' ? [i] : []))
            const last = kind === 'resultados' ? 1 : nums.at(-1)!
            const title =
              kind === 'diario'
                ? texts[4]
                : kind === 'mayor'
                  ? texts[1]
                  : kind === 'resultados'
                    ? texts[0]
                    : kind === 'balance'
                      ? texts[1] || texts[0]
                      : kind === 'ventas' || kind === 'compras'
                        ? texts[2]
                        : texts[1]
            const description =
              kind === 'diario'
                ? texts[2] + ' → ' + texts[3] + ' · ' + texts[0]
                : kind === 'mayor'
                  ? texts[0] + ' · ' + (texts[3] ? 'Debe ' + texts[3] : 'Haber ' + texts[4])
                  : kind === 'comprobacion'
                    ? 'Debe ' + texts[2] + ' · Haber ' + texts[3]
                    : kind === 'resultados'
                      ? texts[2] + ' de cada $100'
                      : kind === 'balance'
                        ? r.strong
                          ? ''
                          : texts[0]
                        : kind === 'cuentas'
                          ? texts[0] + ' · ' + texts[2]
                          : texts[1] + ' · IVA ' + texts[4]
            return { key: r.key, title, description, value: texts[last], href: r.href }
          })}
        />
        {rows.length > max && <Button onClick={() => more(max + 60)}>Ver más</Button>}
      </Card>
      {adding && <EntryForm close={() => add(false)} />}
    </div>
  )
}
const byIdAccount = (l: ReturnType<typeof trialBalance>, a: string) => l.find((x) => x.account === a)!.balance

function Reconcile() {
  const s = useStore(),
    [picked, pick] = useState(''),
    [loading, load] = useState(false),
    [text, write] = useState(''),
    pairs = suggestions(s),
    open = s.bank.filter((b) => !b.entry),
    done = s.bank.filter((b) => b.entry),
    parsed = readBank(text)
  const bank = open.find((b) => b.id === picked)
  const candidates = bank
    ? scoped(s, s.entries).filter(
        (e) =>
          !e.matched && bank.amount === (e.debit === 'Caja' ? e.amount : e.credit === 'Caja' ? -e.amount : 0),
      )
    : []
  return (
    <div className="stack">
      <section className="match-hero">
        <Landmark />
        <div className="grow">
          <h2>
            {done.length} de {s.bank.length} movimientos emparejados
          </h2>
          <p>
            {open.length
              ? pairs.length + ' ya tienen un asiento que coincide en monto y fecha.'
              : 'La caja del sistema coincide con tu banco.'}
          </p>
        </div>
        {pairs.length > 0 && (
          <Button
            onClick={() =>
              dispatch(
                pairs.map((p) => ({ type: 'conciliar', id: p.bank, entry: p.entry })),
                pairs.length + ' movimientos emparejados',
              )
            }
          >
            <Link2 />
            Emparejar {pairs.length}
          </Button>
        )}
        <Button onClick={() => load(true)}>
          <Upload />
          Cargar movimientos
        </Button>
      </section>
      <Card>
        {!s.bank.length && <Empty title="Carga los movimientos de tu banco" />}
        {[...open, ...done].map((b) => {
          const suggestion = pairs.find((p) => p.bank === b.id),
            e = s.entries.find((x) => x.id === (b.entry ?? suggestion?.entry))
          return (
            <div className={'pair ' + (b.entry ? 'tied' : '')} key={b.id}>
              <span>
                <small>Banco · {date(b.at)}</small>
                <b>{b.memo}</b>
                <strong>{money(b.amount)}</strong>
              </span>
              <i>{b.entry ? <Check /> : e ? <Link2 /> : <CircleAlert />}</i>
              <span>
                {e ? (
                  <>
                    <small>
                      Asiento {e.id} · {date(e.at)}
                    </small>
                    <b>{e.memo}</b>
                    <strong>{money(e.debit === 'Caja' ? e.amount : -e.amount)}</strong>
                  </>
                ) : (
                  <>
                    <small>Sin asiento que coincida</small>
                    <b>Búscalo o regístralo como gasto</b>
                  </>
                )}
              </span>
              {b.entry ? (
                <Badge>Emparejado</Badge>
              ) : (
                <div className="row">
                  {suggestion && (
                    <Button
                      tone="primary"
                      onClick={() =>
                        dispatch(
                          { type: 'conciliar', id: b.id, entry: suggestion.entry },
                          'Movimiento emparejado',
                        )
                      }
                    >
                      Es este
                    </Button>
                  )}
                  <Button onClick={() => pick(b.id)}>Buscar otro</Button>
                </div>
              )}
            </div>
          )
        })}
      </Card>
      {bank && (
        <Modal title={bank.memo + ' · ' + money(bank.amount)} close={() => pick('')}>
          {candidates.slice(0, 25).map((e) => (
            <button
              key={e.id}
              className="list-row"
              onClick={() => {
                if (dispatch({ type: 'conciliar', id: bank.id, entry: e.id }, 'Movimiento emparejado'))
                  pick('')
              }}
            >
              <span className="grow">
                <strong>{e.memo}</strong>
                <small>
                  {e.id} · {short(e.at)} · {e.branch}
                </small>
              </span>
              <b>{money(e.amount)}</b>
            </button>
          ))}
          {!candidates.length && (
            <>
              <Empty title="Ningún asiento tiene ese monto">
                Regístralo ahora y quedará emparejado con el banco.
              </Empty>
              <form
                onSubmit={submit((d) => {
                  const next = 'D-' + (s.seq + 1),
                    inflow = bank.amount > 0
                  if (
                    dispatch(
                      [
                        {
                          type: 'registrarAsiento',
                          value: {
                            debit: inflow ? 'Caja' : 'Gastos',
                            credit: inflow ? 'Capital' : 'Caja',
                            amount: Math.abs(bank.amount),
                            memo: str(d, 'memo'),
                            branch: s.scope === 'Todas' ? branches[0] : s.scope,
                          },
                        },
                        { type: 'conciliar', id: bank.id, entry: next },
                      ],
                      'Registrado y emparejado',
                    )
                  )
                    pick('')
                })}
              >
                <Field label="Concepto" name="memo" defaultValue={bank.memo} required />
                <Button type="submit" tone="primary">
                  Registrar {bank.amount > 0 ? 'entrada' : 'gasto'}
                </Button>
              </form>
            </>
          )}
        </Modal>
      )}
      {loading && (
        <Modal title="Cargar movimientos del banco" close={() => load(false)}>
          <p>Un movimiento por línea: fecha, concepto e importe en USD. Las salidas llevan signo menos.</p>
          <textarea
            rows={5}
            aria-label="Movimientos"
            value={text}
            onChange={(e) => write(e.target.value)}
            placeholder={fullDate(s.now) + ', Comisión bancaria, -2.50'}
          />
          <label className="btn">
            <Upload />
            Elegir archivo CSV
            <input
              type="file"
              accept=".csv,.txt,text/csv"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0]
                if (f) write(await f.text())
              }}
            />
          </label>
          <small>{parsed.length} movimientos reconocidos</small>
          <Button
            tone="primary"
            disabled={!parsed.length}
            onClick={() => {
              if (dispatch({ type: 'cargarBanco', lines: parsed }, parsed.length + ' movimientos cargados')) {
                write('')
                load(false)
              }
            }}
          >
            Cargar {parsed.length} movimientos
          </Button>
        </Modal>
      )}
    </div>
  )
}

type Duty = { name: string; due: number; done?: boolean }
function Taxes() {
  const s = useStore(),
    month = dateKey(s.now).slice(0, 7),
    [period, choose] = useState<Period>('mes'),
    t = tax(s, range(s, period)),
    list = [...extra<Duty[]>(s, 'contable', 'calendario', [])].sort((a, b) => a.due - b.due),
    [adding, add] = useState(false)
  const save = (value: Duty[], msg: string) => setExtra('contable', 'calendario', value, msg)
  return (
    <div className="two">
      <Card className="stack">
        <div className="spread">
          <h2>IVA de {period === 'mes' ? monthName(month) : periods[period].toLowerCase()}</h2>
          <PeriodPick value={period} set={choose} />
        </div>
        <div className="sum">
          <div>
            <small>Cobrado en ventas</small>
            <b>{money(t.debit)}</b>
          </div>
          <i>−</i>
          <div>
            <small>Pagado en compras</small>
            <b>{money(t.credit)}</b>
          </div>
          <i>=</i>
          <div className="sum-total">
            <small>{t.carry ? 'A tu favor' : 'Por apartar'}</small>
            <b>{money(t.carry || t.due)}</b>
          </div>
        </div>
        <p className="muted">
          Se calcula con {number(s.settings.tax)} % incluido en los precios. Este dinero pasa por tu caja,
          pero no es ganancia.
        </p>
        <div className="row">
          <a className="btn" href="#contable/reportes/ventas">
            Libro de ventas
          </a>
          <a className="btn" href="#contable/reportes/compras">
            Libro de compras
          </a>
        </div>
      </Card>
      <Card>
        <Heading title="Calendario">
          <Button onClick={() => add(true)}>
            <Plus />
            Agregar
          </Button>
        </Heading>
        {list.map((d, i) => {
          const n = Math.ceil((d.due - s.now) / day)
          return (
            <div className="duty" key={d.name + d.due}>
              <span className={'cal ' + (!d.done && n <= 5 ? 'soon' : '')}>
                <b>{date(d.due, { day: 'numeric' })}</b>
                <small>{date(d.due, { month: 'short' })}</small>
              </span>
              <span className="grow">
                <b>{d.name}</b>
                <small>
                  {d.done
                    ? 'Cumplido'
                    : n < 0
                      ? 'Venció hace ' + -n + ' días'
                      : n === 0
                        ? 'Vence hoy'
                        : 'Faltan ' + n + ' días'}
                </small>
              </span>
              <Button
                aria-pressed={!!d.done}
                onClick={() =>
                  save(
                    list.map((x, j) => (i === j ? { ...x, done: !x.done } : x)),
                    d.done ? 'Vuelve a estar pendiente' : 'Marcado como cumplido',
                  )
                }
              >
                {d.done ? 'Reabrir' : 'Cumplido'}
              </Button>
            </div>
          )
        })}
        {!list.length && <Empty title="Sin fechas anotadas" />}
        <small className="hint">Tu contador define las fechas que aplican a tu RIF.</small>
      </Card>
      {adding && (
        <Modal title="Nueva fecha" close={() => add(false)}>
          <form
            onSubmit={submit((d) => {
              if (
                save(
                  [...list, { name: str(d, 'name'), due: fromInput(str(d, 'due') + 'T12:00') }],
                  'Fecha agregada',
                )
              )
                add(false)
            })}
          >
            <Field label="Obligación" name="name" required placeholder="Declaración de IVA" />
            <Field
              label="Fecha"
              name="due"
              type="date"
              required
              defaultValue={localInput(s.now + 7 * day).slice(0, 10)}
            />
            <Button type="submit" tone="primary">
              Guardar fecha
            </Button>
          </form>
        </Modal>
      )}
    </div>
  )
}

function Close() {
  const s = useStore()
  let key = previousMonth(dateKey(s.now).slice(0, 7))
  const first = dateKey(Math.min(...s.entries.map((e) => e.at))).slice(0, 7),
    months: string[] = []
  while (key >= first) {
    months.push(key)
    key = previousMonth(key)
  }
  const [chosen, choose] = useState(months.find((m) => !s.closed.includes(m)) ?? months[0])
  if (!chosen) return <Empty title="Aún no hay meses por cerrar" />
  const { span, checks } = closing(s, chosen),
    r = results(s, span, 'Todas'),
    closed = s.closed.includes(chosen),
    ready = checks.every((c) => c.ok || c.soft)
  return (
    <div className="two">
      <Card className="stack">
        <div className="spread">
          <h2 className="cap">{monthName(chosen)}</h2>
          <Badge className={closed ? '' : 'amber'}>{closed ? 'Cerrado' : 'Abierto'}</Badge>
        </div>
        {checks.map((c) => (
          <a className="decide" key={c.title} href={c.href}>
            <span className={'tile ' + (c.ok ? '' : 'amber')}>{c.ok ? <Check /> : <CircleAlert />}</span>
            <span className="grow">
              <b>{c.title}</b>
              <small>{c.help}</small>
            </span>
          </a>
        ))}
        <div className="spread foot">
          <span>
            Ventas {money(r.sales)} · Ganancia <b>{money(r.net)}</b>
          </span>
          {!closed &&
            (ready ? (
              <Confirm
                label="Cerrar mes"
                action={() => dispatch({ type: 'cerrarMes', period: chosen }, 'Mes cerrado')}
              >
                Después de cerrar {monthName(chosen)} no se podrán registrar asientos con esa fecha.
              </Confirm>
            ) : (
              <small>Resuelve los puntos marcados para cerrar.</small>
            ))}
        </div>
      </Card>
      <Card>
        <Heading title="Meses" />
        {months.map((m) => (
          <button className="list-row" key={m} aria-pressed={m === chosen} onClick={() => choose(m)}>
            <span className="grow cap">
              <strong>{monthName(m)}</strong>
            </span>
            {s.closed.includes(m) ? <Lock /> : <Badge className="amber">Abierto</Badge>}
          </button>
        ))}
      </Card>
    </div>
  )
}

export default function Accounting() {
  const s = useStore(),
    accountant = s.role === 'Contador',
    phone = usePhone(),
    route = useRoute(),
    tab = route[1] === 'diario' ? 'reportes' : (route[1] ?? (accountant ? 'reportes' : 'resumen')),
    kind = (route[2] && route[2] in reports ? route[2] : 'diario') as Report,
    [way, spend] = useState('')
  const month = results(s, range(s, 'mes'))
  return (
    <div className="accounting">
      <Header
        title="Contable"
        subtitle={
          phone
            ? 'Este mes ' + money(month.net)
            : accountant
              ? 'Libros y reportes de Casa Lino'
              : 'Tu dinero, explicado'
        }
      >
        <Button tone="primary" onClick={() => spend('foto')}>
          <Plus />
          Registrar gasto
        </Button>
      </Header>
      <Tabs
        active={'contable/' + tab}
        items={{
          ...(accountant ? {} : { 'contable/resumen': 'Resumen' }),
          'contable/reportes': accountant ? 'Libros y reportes' : 'Vista del contador',
          'contable/gastos': 'Gastos',
          'contable/conciliar': 'Conciliar banco',
          'contable/impuestos': 'Impuestos',
          'contable/cierre': 'Cierre de mes',
          ...(accountant ? { 'contable/resumen': 'Vista del dueño' } : {}),
        }}
      />
      {tab === 'reportes' ? (
        <Books key={kind + route[3]} kind={kind} param={route[3]} />
      ) : tab === 'gastos' ? (
        <Expenses add={spend} />
      ) : tab === 'conciliar' ? (
        <Reconcile />
      ) : tab === 'impuestos' ? (
        <Taxes />
      ) : tab === 'cierre' ? (
        <Close />
      ) : (
        <Owner />
      )}
      {way && <ExpenseForm start={way} close={() => spend('')} />}
    </div>
  )
}
