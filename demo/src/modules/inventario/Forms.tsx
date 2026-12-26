import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import {
  useStore,
  Steps,
  usePhone,
  ProductArt,
  dispatch,
  go,
  Button,
  IconButton,
  Field,
  Select,
  Modal,
  Badge,
  Table,
  Filter,
  submit,
  str,
  notify,
  stock,
  lots,
  productOf,
  label,
  matches,
  money,
  cents,
  branches,
  SkuOptions,
  sum,
} from '../../core'
import type { Product, Branch, Line, Action } from '../../core'

export function Editor({ p, close }: { p?: Product; close: () => void }) {
  const s = useStore(),
    [recipe, set] = useState<Line[]>(p?.recipe ?? [])
  function save(d: FormData) {
    const value: Product = {
      id: p?.id ?? 'L' + (101 + s.products.length),
      name: str(d, 'name'),
      price: cents(str(d, 'price')),
      cost: cents(str(d, 'cost')),
      min: +str(d, 'min'),
      target: +str(d, 'target'),
      days: +str(d, 'days'),
      supplier: str(d, 'supplier'),
      color: str(d, 'color'),
      category: str(d, 'category'),
      variants: str(d, 'variants')
        .split(',')
        .map((x) => x.trim()),
      recipe,
    }
    if (dispatch({ type: 'guardar', collection: 'products', value }, 'Producto guardado')) {
      close()
      go('inventario', 'productos', value.id)
    }
  }
  return (
    <Modal title={p ? 'Editar producto' : 'Nuevo producto'} close={close} wide>
      <form onSubmit={submit(save)}>
        <Steps phoneOnly labels={['Producto', 'Precio y reposición', 'Variantes']}>
          <div className="grid2">
            <Field required label="Nombre" name="name" maxLength={72} defaultValue={p?.name} />
            <Select label="Categoría" name="category" defaultValue={p?.category}>
              {[...new Set(s.products.map((x) => x.category)), 'Accesorios'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            <Field name="supplier" label="Proveedor" required defaultValue={p?.supplier} />
            <Field name="color" type="color" label="Color principal" defaultValue={p?.color ?? '#90a1cc'} />
          </div>
          <div className="grid2">
            <Field
              name="price"
              type="number"
              label="Precio en USD"
              step=".01"
              min=".01"
              required
              defaultValue={p && p.price / 100}
            />
            <Field
              name="cost"
              type="number"
              label="Costo en USD"
              step=".01"
              min=".01"
              required
              defaultValue={p && p.cost / 100}
            />
            <Field
              name="min"
              type="number"
              label="Mínimo entre tiendas"
              min={0}
              required
              defaultValue={p?.min ?? 4}
            />
            <Field
              name="target"
              type="number"
              label="Meta de reposición"
              min={1}
              required
              defaultValue={p?.target ?? 12}
            />
          </div>
          <>
            <Field
              label="Tallas y colores separados por comas"
              name="variants"
              required
              defaultValue={p?.variants.join(', ') ?? 'M · Blanco, S · Blanco, L · Blanco'}
            />
            <Field
              name="days"
              type="number"
              label="Días hasta la recompra"
              min={1}
              required
              defaultValue={p?.days ?? 30}
            />
            {s.settings.recipes && (
              <>
                <h3>Receta por unidad</h3>
                {recipe.map((l, i) => (
                  <div key={i} className="row">
                    <Select
                      className="grow"
                      aria-label="Componente"
                      value={l.sku}
                      onChange={(e) =>
                        set(recipe.map((x, j) => (j === i ? { ...x, sku: e.target.value } : x)))
                      }
                    >
                      <SkuOptions />
                    </Select>
                    <input
                      className="qty"
                      inputMode="numeric"
                      type="number"
                      min={1}
                      required
                      aria-label="Cantidad del componente"
                      value={l.qty}
                      onChange={(e) =>
                        set(recipe.map((x, j) => (i === j ? { ...x, qty: +e.target.value } : x)))
                      }
                    />
                    <IconButton
                      label="Quitar componente"
                      onClick={() => set(recipe.filter((_, j) => i !== j))}
                    >
                      <Trash2 />
                    </IconButton>
                  </div>
                ))}
                <Button
                  onClick={() => {
                    const item = s.products.find((x) => x.id !== p?.id)!
                    set([...recipe, { sku: item.id + ':' + item.variants[0], qty: 1 }])
                  }}
                >
                  <Plus />
                  Agregar componente
                </Button>
              </>
            )}
            <Button type="submit" tone="primary">
              Guardar producto
            </Button>
          </>
        </Steps>
      </form>
    </Modal>
  )
}
export function MoveForm({
  close,
  initial,
  kind = 'Entrada',
}: {
  close: () => void
  initial?: string
  kind?: string
}) {
  const s = useStore(),
    [sku, choose] = useState(initial ?? s.products[0].id + ':' + s.products[0].variants[0]),
    [type, set] = useState(kind),
    [branch, assign] = useState<Branch>(s.scope === 'Todas' ? branches[0] : s.scope)
  const to = branches.find((b) => b !== branch)!,
    p = productOf(s, sku)
  function save(d: FormData) {
    const qty = +str(d, 'qty'),
      lot = str(d, 'lot'),
      reason = type + ' · ' + str(d, 'reason')
    const action: Action =
      type === 'Producción'
        ? { type: 'producir', sku, qty, lot, branch }
        : {
            type: 'moverInventario',
            lines: [{ sku, qty: type === 'Salida' ? -qty : qty }],
            branch,
            reason,
            lot,
            to: type === 'Traslado' ? to : undefined,
          }
    if (dispatch(action, 'Movimiento guardado')) close()
  }
  return (
    <Modal title="Registrar movimiento" close={close}>
      <form onSubmit={submit(save)}>
        <Select label="Producto y variante" value={sku} onChange={(e) => choose(e.target.value)}>
          <SkuOptions />
        </Select>
        <Select label="Movimiento" value={type} onChange={(e) => set(e.target.value)}>
          {[
            'Entrada',
            'Salida',
            'Traslado',
            ...(s.settings.recipes && p.recipe?.length ? ['Producción'] : []),
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
        <Select label="Sucursal" value={branch} onChange={(e) => assign(e.target.value as Branch)}>
          {branches.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </Select>
        <small>
          {stock(s, sku, branch)} disponibles {type === 'Traslado' ? ' · Destino ' + to : ''}
        </small>
        {s.settings.lots &&
          (type === 'Salida' || type === 'Traslado' ? (
            <Select label="Lote de origen" name="lot" required>
              {lots(s, sku, branch).map((l) => (
                <option key={l.lot} value={l.lot}>
                  {l.lot} · {l.qty} unidades
                </option>
              ))}
            </Select>
          ) : (
            <Field name="lot" required label="Lote" />
          ))}
        {type === 'Producción' &&
          p.recipe?.map((l, i) => (
            <small key={i}>
              {label(s, l.sku)} · {l.qty} por unidad · {stock(s, l.sku, branch)} disponibles
            </small>
          ))}
        <Field label="Cantidad" name="qty" type="number" required min={1} defaultValue={1} />
        {type !== 'Producción' && (
          <Field label="Motivo" name="reason" required placeholder="Conteo de bodega" />
        )}
        <Button type="submit" tone="primary">
          Confirmar movimiento
        </Button>
      </form>
    </Modal>
  )
}
export function PurchaseForm({ close, initial }: { close: () => void; initial?: Line[] }) {
  const s = useStore(),
    [branch, choose] = useState<Branch>(s.scope === 'Todas' ? branches[0] : s.scope)
  const [lines, set] = useState<Line[]>(
    initial ?? [{ sku: s.products[0].id + ':' + s.products[0].variants[0], qty: 1 }],
  )
  const amount = sum(lines, (l) => productOf(s, l.sku).cost * l.qty)
  function save() {
    const groups = new Map<string, Line[]>()
    for (const l of lines) {
      const supplier = productOf(s, l.sku).supplier
      groups.set(supplier, [...(groups.get(supplier) ?? []), l])
    }
    if (
      dispatch(
        [...groups].map(([supplier, lines]) => ({
          type: 'comprar',
          approval: true,
          supplier,
          lines,
          branch,
        })),
        'Pedido al proveedor',
      )
    ) {
      close()
      go('inventario', 'compras')
    }
  }
  return (
    <Modal title="Pedido al proveedor" close={close} wide>
      <form onSubmit={submit(save)}>
        <Select label="Recibir en" value={branch} onChange={(e) => choose(e.target.value as Branch)}>
          {branches.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </Select>
        {lines.map((l, i) => (
          <div className="stack inset purchase-line" key={i}>
            <div className="row">
              <Select
                className="grow"
                aria-label={'Variante ' + (i + 1)}
                value={l.sku}
                onChange={(e) => set(lines.map((x, j) => (i === j ? { ...x, sku: e.target.value } : x)))}
              >
                <SkuOptions />
              </Select>
              <input
                type="number"
                className="qty"
                inputMode="numeric"
                required
                min={1}
                aria-label={'Cantidad ' + (i + 1)}
                value={l.qty || ''}
                onChange={(e) => set(lines.map((x, j) => (i === j ? { ...x, qty: +e.target.value } : x)))}
              />
              {lines.length > 1 && (
                <IconButton label="Quitar línea" onClick={() => set(lines.filter((_, j) => i !== j))}>
                  <Trash2 />
                </IconButton>
              )}
            </div>
            <div className="spread">
              <div className="row grow">
                <ProductArt p={productOf(s, l.sku)} variant={l.sku} size={36} />
                <small className="grow">
                  {l.sku.split(':')[1]} · {productOf(s, l.sku).supplier}
                </small>
              </div>
              <strong>{money(productOf(s, l.sku).cost * l.qty)}</strong>
            </div>
          </div>
        ))}
        <Button onClick={() => set([...lines, { ...lines[0], qty: 1 }])}>
          <Plus />
          Agregar variante
        </Button>
        <small>
          Se solicita una aprobación por proveedor. Al recibir la compra se actualizan la existencia y la
          cuenta por pagar.
        </small>
        <div className="spread">
          <h2>{money(amount)}</h2>
          <Button tone="primary" type="submit">
            Solicitar compra
          </Button>
        </div>
      </form>
    </Modal>
  )
}
export function Count({ close }: { close: () => void }) {
  const s = useStore(),
    [branch, choose] = useState<Branch>(s.scope === 'Todas' ? branches[0] : s.scope),
    [q, write] = useState(''),
    [counts, set] = useState<Record<string, string>>({}),
    phone = usePhone(),
    [index, setIndex] = useState(0),
    [seconds, tick] = useState(300)
  useEffect(() => {
    const timer = setInterval(() => tick((n) => Math.max(n - 1, 0)), 1000)
    return () => clearInterval(timer)
  }, [])
  const lines = s.products.flatMap((p) => p.variants.map((v) => p.id + ':' + v))
  const valid = lines.filter((k) => matches(q, label(s, k))),
    sku = valid[index],
    qty = sku ? stock(s, sku, branch) : 0
  const count = +(counts[sku] || qty)
  const changes = Object.entries(counts)
    .filter(([, v]) => v !== '')
    .map(([sku, v]) => ({ sku, qty: +v - stock(s, sku, branch) }))
    .filter((l) => l.qty !== 0)
  return (
    <Modal title="Conteo de 5 minutos" close={close} wide>
      <div className="spread">
        <Badge>
          {seconds
            ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
            : 'Tiempo cumplido · Puedes terminar el conteo'}
        </Badge>
        <Select
          aria-label="Sucursal"
          value={branch}
          onChange={(e) => {
            choose(e.target.value as Branch)
            set({})
          }}
        >
          {branches.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </Select>
      </div>
      <Filter
        value={q}
        onChange={(v) => {
          write(v)
          setIndex(0)
        }}
        placeholder="Filtrar producto o talla"
      />
      <form
        onSubmit={submit(() => {
          if (!Object.values(counts).some((v) => v !== ''))
            return notify('Cuenta al menos una variante.', true)
          if (!changes.length) {
            notify('Todo coincide')
            close()
            return
          }
          if (
            dispatch(
              { type: 'moverInventario', branch, lines: changes, reason: 'Ajuste por conteo' },
              'Conteo registrado',
            )
          )
            close()
        })}
      >
        {phone &&
          (sku ? (
            <div className="count-one stack">
              <div className="row">
                <ProductArt p={productOf(s, sku)} variant={sku} size={65} />
                <div className="grow">
                  <h3>{label(s, sku)}</h3>
                  <small>
                    Sistema · {qty} {qty === 1 ? 'unidad' : 'unidades'}
                  </small>
                </div>
              </div>
              <div className="count-dial">
                <Button
                  aria-label="Restar unidad"
                  onClick={() => set({ ...counts, [sku]: String(Math.max(0, count - 1)) })}
                >
                  −
                </Button>
                <input
                  aria-label="Conteo físico"
                  inputMode="numeric"
                  type="number"
                  min={0}
                  placeholder={String(qty)}
                  value={counts[sku] ?? ''}
                  onChange={(e) => set({ ...counts, [sku]: e.target.value })}
                />
                <Button
                  aria-label="Sumar unidad"
                  onClick={() => set({ ...counts, [sku]: String(count + 1) })}
                >
                  +
                </Button>
              </div>
              <div className="spread">
                <Button disabled={!index} onClick={() => setIndex(index - 1)}>
                  Anterior
                </Button>
                <small>
                  {index + 1} / {valid.length}
                </small>
                <Button
                  onClick={() => {
                    set({ ...counts, [sku]: String(count) })
                    if (index < valid.length - 1) setIndex(index + 1)
                  }}
                >
                  {index === valid.length - 1 ? 'Contar' : 'Siguiente'}
                </Button>
              </div>
            </div>
          ) : (
            <p>Sin variantes con este filtro.</p>
          ))}
        <Button type="submit" tone="primary">
          Confirmar conteo · {changes.length} {changes.length === 1 ? 'diferencia' : 'diferencias'}
        </Button>
        {!phone && (
          <Table
            heads={['Variante', 'Sistema', 'Conteo físico']}
            rows={lines
              .filter((k) => matches(q, label(s, k)))
              .map((k) => ({
                key: k,
                cells: [
                  label(s, k),
                  stock(s, k, branch),
                  <input
                    type="number"
                    className="qty"
                    inputMode="numeric"
                    aria-label={label(s, k)}
                    min={0}
                    value={counts[k] ?? ''}
                    onChange={(e) => set({ ...counts, [k]: e.target.value })}
                  />,
                ],
              }))}
          />
        )}
      </form>
    </Modal>
  )
}
