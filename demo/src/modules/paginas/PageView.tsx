import { useEffect, useState } from 'react'
import { Check, MapPin, Minus, Plus, Star } from 'lucide-react'
import {
  Field,
  PieceView,
  ProductArt,
  bolivars,
  branches,
  byId,
  dispatch,
  getState,
  money,
  pieceOf,
  stock,
  str,
  submit,
  useStore,
} from '../../core'
import type { Action, Branch, Client, Page, Section } from '../../core'
import { sectionsOf, sizesOf } from './logic'

const rank = (v: string) => ['XS', 'S', 'M', 'L', 'XL', 'XXL'].indexOf(v.split(' · ')[0])
/** La página que ve el cliente. En vista previa se puede recorrer, pero no crea pedidos. */
export function PageView({ page, preview = false }: { page: Page; preview?: boolean }) {
  const s = useStore(),
    p = byId(s.products, page.product),
    free = (v: string) => stock(s, p.id + ':' + v),
    left = p.variants.reduce((n, v) => n + Math.max(0, free(v)), 0),
    [variant, choose] = useState(''),
    [buying, buy] = useState(false),
    [qty, count] = useState(1),
    [done, finish] = useState(''),
    list = sectionsOf(page),
    asset = s.assets.find((a) => a.id === page.asset && a.approved)
  useEffect(() => {
    choose('')
    buy(false)
    finish('')
  }, [page.product])
  const sku = p.id + ':' + variant,
    max = variant ? Math.max(0, ...branches.map((b) => stock(s, sku, b))) : 0
  function order(d: FormData) {
    if (preview) return finish('P-0000')
    const st = getState(),
      phone = str(d, 'phone'),
      known = st.clients.find((c) => c.phone.replace(/\D/g, '') === phone.replace(/\D/g, '')),
      actions: Action[] = [],
      client: Client = known ?? {
        id: 'C' + (st.seq + 500),
        name: str(d, 'name'),
        phone,
        instagram: '',
        branch: (str(d, 'branch') || branches[0]) as Branch,
        owner: st.people[2].id,
        tags: ['Página de venta'],
        size: variant.split(' · ')[0],
        tastes: '',
        consent: d.get('consent') === 'on',
        origin: page.name,
        interest: p.id,
        unread: true,
      }
    if (!known) actions.push({ type: 'guardar', collection: 'clients', value: client })
    if (left > 0) {
      actions.push({
        type: 'comprarPagina',
        id: page.id,
        client: client.id,
        branch: str(d, 'branch') as Branch,
        sku,
        qty,
      })
      actions.push({
        type: 'mensaje',
        value: {
          client: client.id,
          kind: 'Cliente',
          channel: 'WhatsApp',
          text: 'Compré ' + qty + ' ' + p.name + ' ' + variant + ' en la página «' + page.name + '».',
        },
      })
    } else actions.push({ type: 'espera', client: client.id, sku: p.id + ':' + (variant || p.variants[0]) })
    if (dispatch(actions)) finish(left > 0 ? getState().orders[0].id : 'aviso')
  }
  const purchase = done ? (
    <div className="pg-done" role="status">
      <Check />
      <h3>{done === 'aviso' ? 'Te avisamos apenas vuelva' : 'Pedido recibido'}</h3>
      <p>
        {done === 'aviso'
          ? 'Quedaste en la lista de espera de ' + p.name + '.'
          : 'Te escribimos por WhatsApp para coordinar el pago y la entrega.'}
      </p>
      {done !== 'aviso' && done !== 'P-0000' && <small>Pedido {done}</small>}
    </div>
  ) : buying ? (
    <form className="pg-form" onSubmit={submit(order)}>
      <h3>{left > 0 ? money(p.price * qty) + ' · ' + variant : 'Te avisamos'}</h3>
      <Field label="Tu nombre" name="name" required autoComplete={preview ? 'off' : 'name'} />
      <Field
        label="Tu WhatsApp"
        name="phone"
        type="tel"
        required
        autoComplete={preview ? 'off' : 'tel'}
        minLength={7}
      />
      {left > 0 && (
        <fieldset className="pg-branches">
          <legend>¿Dónde retiras?</legend>
          {branches.map((b, i) => {
            const ok = stock(s, sku, b) >= qty
            return (
              <label key={b} className={ok ? '' : 'off'}>
                <input
                  type="radio"
                  name="branch"
                  value={b}
                  required
                  disabled={!ok}
                  defaultChecked={ok && (i === 0 || stock(s, sku, branches[0]) < qty)}
                />
                {b}
              </label>
            )
          })}
        </fieldset>
      )}
      <Field
        label="Acepto que me escriban por WhatsApp"
        type="checkbox"
        name="consent"
        required={left <= 0}
      />
      <button className="pg-buy">{left > 0 ? 'Confirmar pedido' : 'Avísame'}</button>
      <button type="button" className="pg-back" onClick={() => buy(false)}>
        Volver
      </button>
    </form>
  ) : (
    <div className="pg-choose">
      <div className="pg-price">
        <strong>{money(p.price)}</strong>
        <span>{bolivars(p.price, s.settings.rate)}</span>
      </div>
      {left > 0 ? (
        <>
          <div className="pg-sizes" role="group" aria-label="Talla y color">
            {[...p.variants]
              .sort((a, b) => rank(a) - rank(b))
              .map((v) => (
                <button
                  key={v}
                  type="button"
                  disabled={free(v) <= 0}
                  aria-pressed={variant === v}
                  onClick={() => {
                    choose(v)
                    count(1)
                  }}
                >
                  <b>{v.split(' · ')[0]}</b>
                  <small>{free(v) > 0 ? v.split(' · ')[1] : 'Agotada'}</small>
                </button>
              ))}
          </div>
          {variant && (
            <div className="pg-qty">
              <button type="button" aria-label="Quitar una" disabled={qty < 2} onClick={() => count(qty - 1)}>
                <Minus />
              </button>
              <b aria-live="polite">{qty}</b>
              <button
                type="button"
                aria-label="Sumar una"
                disabled={qty >= max}
                onClick={() => count(qty + 1)}
              >
                <Plus />
              </button>
              <small>{free(variant) === 1 ? 'Queda 1' : 'Quedan ' + free(variant)}</small>
            </div>
          )}
          <button type="button" className="pg-buy" disabled={!variant} onClick={() => buy(true)}>
            {variant ? 'Comprar por ' + money(p.price * qty) : 'Elige tu talla'}
          </button>
        </>
      ) : (
        <>
          <p>Se agotó por ahora.</p>
          <button type="button" className="pg-buy" onClick={() => buy(true)}>
            Avísame cuando vuelva
          </button>
        </>
      )}
    </div>
  )
  function render(x: Section) {
    const lines = x.text.split('\n').filter((l) => l.trim())
    switch (x.kind) {
      case 'Portada':
        return (
          <section key={x.id} className="pg-cover">
            <div>
              <h1>{x.title || p.name}</h1>
              {x.text && <p>{x.text}</p>}
              <button
                type="button"
                className="pg-go"
                onClick={(e) => {
                  e.currentTarget
                    .closest('.pg')!
                    .querySelector('.pg-shop')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }}
              >
                {left > 0 ? money(p.price) + ' · Ver tallas' : 'Agotado · Avísame'}
              </button>
            </div>
            <div className="pg-image">
              {asset ? (
                <PieceView piece={pieceOf(s, asset)} format={asset.format} scale={0.6} />
              ) : (
                <ProductArt p={p} variant={variant || p.variants[0]} size={420} />
              )}
            </div>
          </section>
        )
      case 'Precio':
        return (
          <section key={x.id} className="pg-shop">
            <div>
              <ProductArt p={p} variant={variant || p.variants[0]} size={220} />
            </div>
            <div>
              <h2>{x.title || p.name}</h2>
              {x.text && <p>{x.text}</p>}
              {purchase}
            </div>
          </section>
        )
      case 'Beneficios':
        return (
          <section key={x.id}>
            <h2>{x.title}</h2>
            <ul className="pg-list">
              {lines.map((l, i) => (
                <li key={i}>
                  <Check />
                  {l}
                </li>
              ))}
            </ul>
          </section>
        )
      case 'Opiniones': {
        const good = s.reviews.filter((r) => r.stars >= 4).slice(0, 3)
        return good.length ? (
          <section key={x.id}>
            <h2>{x.title}</h2>
            <div className="pg-reviews">
              {good.map((r) => (
                <blockquote key={r.id}>
                  <span aria-label={r.stars + ' estrellas'}>
                    {Array.from({ length: r.stars }, (_, i) => (
                      <Star key={i} />
                    ))}
                  </span>
                  <p>{r.text}</p>
                  <cite>{r.author}</cite>
                </blockquote>
              ))}
            </div>
          </section>
        ) : null
      }
      case 'Preguntas':
        return (
          <section key={x.id}>
            <h2>{x.title}</h2>
            <div className="pg-faq">
              {lines
                .filter((_, i) => i % 2 === 0)
                .map((q, i) => (
                  <details key={i}>
                    <summary>{q}</summary>
                    <p>{lines[i * 2 + 1]}</p>
                  </details>
                ))}
            </div>
          </section>
        )
      default:
        return (
          <section key={x.id} className={x.kind === 'Entrega' ? 'pg-delivery' : ''}>
            {x.kind === 'Entrega' && <MapPin />}
            <div>
              {x.title && <h2>{x.title}</h2>}
              <p>{x.text}</p>
            </div>
          </section>
        )
    }
  }
  return (
    <div className="pg-wrap">
      <article className={'pg pg-' + (page.theme ?? 'Claro').toLowerCase() + ' sizes-' + sizesOf(p).length}>
        <header>{s.google.name}</header>
        {list.map(render)}
        <footer>
          <b>{s.google.name}</b>
          <span>{s.google.address}</span>
          <span>{s.google.hours}</span>
        </footer>
      </article>
    </div>
  )
}
