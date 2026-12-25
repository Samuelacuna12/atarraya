# API local de la demo

## Registro

Crea `demo/src/modules/<id>/index.tsx` con un componente React sin props y exportación por defecto. `modules/index.ts` lo descubre mediante `import.meta.glob` y lo carga al abrir `#<id>/<sección>/<registro>`. Si falta la entrada se muestra una consulta del almacén. Importa solo desde `../../core` y tu propia carpeta. Limita el CSS al contenedor del módulo.

Identificadores disponibles · `crm`, `ventas`, `captacion`, `paginas`, `facturacion`, `inventario`, `contable`, `marketing`, `anuncios`, `imagenes`, `google`, `equipo`.

```tsx
import { useStore, useRoute, Header, Card, Row, money, stock } from '../../core'

export default function Catalogo() {
  const s = useStore()
  const [, seccion = 'catalogo'] = useRoute()
  return <>
    <Header title="Catálogo" subtitle={seccion} />
    <Card>{s.products.map(p =>
      <Row key={p.id} title={p.name} description={money(p.price)}
           href={'#inventario/productos/' + p.id}>
        {stock(s, p.id, s.scope)}
      </Row>
    )}</Card>
  </>
}
```

## Datos y operaciones

`core/types.ts` define `State`, `Action` y los registros. Trata el estado como inmutable. `dispatch(acción | acciones[], mensaje?)` confirma todo el lote o devuelve `false` y muestra el error. `getState()` devuelve el estado actualizado. Para pruebas usa `run(s, acción, ahora)` de `core/engine` y `seed(ahora)` de `core/seed`. `allowed(s.role, acción)` comprueba permisos. Guarda solo valores serializables. `extra` almacena datos auxiliares en `s.extras[module + '.' + key]`.

- `guardar` crea o sustituye por ID un registro completo en `clients, products, tasks, people, magnets, pages, assets, ads, promos, reviews, payrolls`. Usa un ID estable y único por colección.
- `crearPedido`, `editarPedido`, `etapa`, `emitirFactura`, `registrarPago`, `notaFiscal`, `anularPedido`, `repetirPedido`, `abonarSaldo`. El pago final dispara los movimientos. Una línea usa `{sku: producto.id + ':' + variante, qty}`.
- `comprar`, `recibirCompra`, `pagarCompra`, `moverInventario`, `producir`, `registrarAsiento`, `conciliar`, `cerrarMes`.
- `mensaje`, `abrirChat`, `consentimiento`, `crearTarea`, `agente`, `seguimiento`, `espera`, `avisarEspera`, `sumarSello`, `premio`, `responderIman`, `visita`, `comprarPagina`, `perfilGoogle`, `invertir`.
- `solicitar` crea una decisión. `aprobar` y `rechazar` reciben el ID de la solicitud. La referencia apunta a la nómina, pieza, anuncio, reseña, promoción o pedido (cobro y recompra).

```ts
dispatch({ type: 'solicitar', kind: 'Pieza', ref: pieza.id, title: pieza.name })
dispatch({ type: 'registrarPago', id: pedido.id,
  parts: [{ method: 'Pago Móvil', amount: 3500, reference: 'DEMO-42' }] })
```

## Lectura e interfaz

Dinero en centavos USD enteros, incluso en pagos mixtos. Convierte en la entrada con `cents`. Usa `money`, `bolivars` y la tasa de la factura para históricos. Fechas en milisegundos, zona de Valencia. Usa `day`, `dateKey`, `short`, `localInput`, `fromInput`.

Consulta `scoped`, `byId`, `stock`, `lots`, `restock`, `dormant`, `total`, `due`, `paid`, `invoice`, `balance` (debe menos haber), `cash`, `profit`, `adProfit`, `adStatus`, `pageStatus`, `library`, `audience`, `stamps`, `credit`, `customerValue`, `purchaseHistory`, `availableReminders`, `trialBalance`, `accountBook`, `payrollEstimate`, `payrollLines` y `payrollTotal`. Pasa la sucursal explícita a `stock` y `balance` para consultar una sede.

Usa `Header`, `Heading`, `Tabs`, `Card`, `Table` (heads y rows con key y cells), `Row`, `Empty`, `Button`, `IconButton`, `Field`, `Select`, `Filter`, `Badge`, `Modal` (side para panel), `Confirm`, `Avatar`, `ProductArt`, `OrderForm` y `PayForm`. Navega con enlaces hash o `go(...segmentos)`.

Desde la raíz ejecuta `npm run dev` (5211), `npm run typecheck`, `npm test` y `npm run build`.
