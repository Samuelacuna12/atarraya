# API local de la demo

## Registro y navegación

La interfaz pública de los módulos sale de `../../core`. Mantén las reglas y los cálculos fuera del JSX. Los selectores del negocio reciben `State` como primer argumento salvo las funciones sobre un solo registro. El motor y las consultas puras se pueden importar por archivo sin DOM.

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

El índice ya declara los doce identificadores y sus grupos. La barra lateral y Más comparten el registro. Cada módulo nuevo solo necesita su carpeta, incluido su CSS. Enlaces directos que deben resolver las fichas.

| Área | Ruta |
| --- | --- |
| CRM | `#crm/bandeja/<client>`, `#crm/agenda/<task>` |
| Ventas | `#ventas/pedidos/<order>`, `#ventas/pendientes` |
| Inventario | `#inventario/productos/<product>[/<variante codificada>]` |
| Marketing | `#marketing/recompra/<order>` |
| Google | `#google/resenas/<review>` |
| Anuncios | `#anuncios/campanas/<ad>` |
| Equipo | `#equipo/personas/<person>` |
| Aplicación | `#aprobar/<approval>`, `#inicio/cierre/<AAAA-MM-DD>`, `#mas` |

Usa `go('ventas','pedidos',id)`, `replaceRoute('crm','clientes')` para sustituir una entrada y `back('ventas/pedidos')` para volver con un destino seguro si se abrió un enlace directo. Una ficha controlada por URL usa `<Modal side routed title="Ficha" close={() => back('equipo')}>…</Modal>`. Omite `routed` para hojas locales. `usePhone()` activa la navegación inferior. `useRemember('equipo.filtro.'+s.role,'')` conserva un valor al cambiar de pestaña.

`access[s.role]` controla la navegación. Dueño accede a las doce áreas y decide aprobaciones. Contador ve ventas, facturación, inventario, contable y equipo. Vendedor ve CRM, ventas, inventario, captación y páginas. Comprueba cada acción con `allowed` antes de ofrecerla. El motor repite la comprobación.

## Datos y operaciones

`core/types.ts` define `State`, `Action` y los registros. Trata el estado como inmutable. `dispatch(acción | acciones[], mensaje?)` confirma todo el lote o devuelve `false` y muestra el error. `getState()` devuelve el estado actualizado. Para pruebas usa `run(s, acción, ahora)` de `core/engine` y `seed(ahora)` de `core/seed`. `allowed(s.role, acción)` comprueba permisos. Guarda solo valores serializables. `extra` almacena datos auxiliares en `s.extras[module + '.' + key]`.

- `guardar` crea o sustituye por ID un registro completo en `clients, products, tasks, people, magnets, pages, assets, ads, promos, reviews, payrolls`. Usa un ID estable y único por colección.
- `crearPedido`, `editarPedido`, `etapa`, `emitirFactura`, `registrarPago`, `notaFiscal`, `anularPedido`, `repetirPedido`, `abonarSaldo`. El pago final dispara los movimientos. Una línea usa `{sku: producto.id + ':' + variante, qty}`.
- `comprar`, `recibirCompra`, `pagarCompra`, `moverInventario`, `producir`, `registrarAsiento`, `conciliar`, `cerrarMes`.
- `mensaje`, `abrirChat`, `consentimiento`, `crearTarea`, `agente`, `seguimiento`, `espera`, `avisarEspera`, `sumarSello`, `premio`, `responderIman`, `visita`, `comprarPagina`, `perfilGoogle`, `invertir`.
- `solicitar` crea una decisión. `aprobar` y `rechazar` reciben el ID de la solicitud. `comprar` con `approval: true` solicita la compra e impide recibirla hasta que se apruebe. La referencia apunta a la compra, nómina, pieza, anuncio, reseña, promoción o pedido (cobro y recompra).

```ts
dispatch({ type: 'solicitar', kind: 'Pieza', ref: pieza.id, title: pieza.name })
dispatch({ type: 'registrarPago', id: pedido.id,
  parts: [{ method: 'Pago Móvil', amount: 3500, reference: 'PM-42' }] })
```

`vista` recibe `role` o `scope`, `ajustes` recibe un parche en `value`, `archivar` usa `id` de cliente y `archived`. `leer` marca actividad. `leerAviso` recibe el ID del aviso o `*`. `preferencias` recibe un parche de `muted`, `restStart`, `restEnd`, `summary` o `system` para el papel activo. El almacén envía `reloj` al avanzar el tiempo. `availableAlertKinds(s.role)`, `visibleAlerts(s)`, `alertGroups(s,tipo?,true | false | 'read')`, `resting(s)` y `counters(s)` aplican los filtros. Los avisos salen de las transacciones. Para confirmaciones de interfaz usa `notify`.

## Lectura e interfaz

Dinero en centavos USD enteros, incluso en pagos mixtos. Convierte en la entrada con `cents`. Usa `money`, `bolivars` y la tasa de la factura para históricos. Fechas en milisegundos, zona de Valencia. Usa `day`, `dateKey`, `short`, `localInput`, `fromInput`.

Consulta `scoped`, `byId`, `stock`, `lots`, `restock`, `dormant`, `total`, `due`, `paid`, `invoice`, `balance` (debe menos haber), `cash`, `profit`, `adProfit`, `adStatus`, `pageStatus`, `library`, `audience`, `stamps`, `credit`, `customerValue`, `purchaseHistory`, `availableReminders`, `trialBalance`, `accountBook`, `payrollEstimate`, `payrollLines` y `payrollTotal`. Pasa la sucursal explícita a `stock` y `balance` para consultar una sede.

Usa `Header`, `Heading`, `Tabs`, `Card`, `Table` (heads y rows con key y cells), `Row`, `Empty`, `Button`, `IconButton`, `Field`, `Select`, `Filter`, `Badge`, `Modal` (side para panel), `Confirm`, `Avatar`, `ProductArt`, `OrderForm` y `PayForm`. Navega con enlaces hash o `go(...segmentos)`.

Consultas adicionales · `findRecords(s,q,id => nombre)`, `answer(s,pregunta)`, `simulate(s,productoId,pregunta)`, `inbox(s,seccion,q,filtro)`, `deadline(s,tarea)`, `filteredOrders(s,seccion,q,etapa)`, `approvalInfo(s,solicitud)`, `reached(s,personaId)`, `receiptStatus`, `productOf`, `label`, `variant`, `subtotal`, `paid`, `receivable` y `cost(pedido)`.

## Componentes compartidos

Fragmentos independientes. Las funciones y estados de cada ejemplo pertenecen al módulo que los usa. La cabecera acepta una acción principal y agrupa las secundarias en el teléfono.

```tsx
<Header title="Equipo" more={<Button onClick={filtrar}>Filtros</Button>}>
  <Button tone="primary" onClick={crear}>Nueva tarea</Button>
</Header>
<BottomSheet title="Opciones" close={cerrar}><Button onClick={editar}>Editar</Button></BottomSheet>
<form onSubmit={submit(guardar)}>
  <Steps phoneOnly labels={['Datos','Revisión']}>
    <Field label="Nombre" name="name" required />
    <Button type="submit">Guardar</Button>
  </Steps>
</form>
<SwipeActions label="Aprobar" onAction={aprobar}><Row title={solicitud.title}/></SwipeActions>
<AdaptiveList rows={[{key:p.id,title:p.name,description:p.category,
  value:money(p.price),icon:<ProductArt p={p} variant={p.variants[0]}/>,onClick:abrir}]}/>
<BarChart label="Ventas" data={serie} format={money} onSelect={seleccionarIndice}/>
<LineChart label="Ganancia" data={serie} format={money}/>
<DonutChart label="Origen" data={[{label:'Tienda',value:3},{label:'Web',value:1}]}/>
<Chat messages={[{id:'1',mine:false,text:'Hola'}]} onSend={enviarTexto}/>
<PhoneFrame><VistaPrevia/></PhoneFrame>
<EditorTools><Button onClick={agregarBloque}>Agregar bloque</Button></EditorTools>
<PrintDocument invoice><h2>{factura.id}</h2>{lineas}</PrintDocument>
<DatePicker label="Fecha" name="due" required/>
<ClientPicker name="client" defaultValue={cliente.id}/>
<ProductPicker name="product" defaultValue={p.id}/>
<AIPrice/>
<Notification/>
```

Cada hijo directo de `Steps` es un paso. Agrupa campos con un fragmento y pon el envío en el último. `AdaptiveList` acepta `desktop={{heads,rows}}` para la tabla y `action: {label,onAction}` dentro de cada fila para deslizar. Las series usan `{label:string,value:number}[]`. `PrintDocument` con `invoice` añade el pie fiscal al imprimir. Coloca `AIPrice` junto a cada activación de IA. La raíz ya monta una instancia de `Notification`.

```ts
notify('Cambios guardados')
notify('Revisa el importe', true)
exportCSV('diario', [['Concepto','Centavos'], ...s.entries.map(e => [e.memo,e.amount])])
await exportPNG('pieza', canvas)
```

## Verificación

Desde la raíz ejecuta `npm run dev` (5211), `npm run typecheck`, `npm test` y `npm run build`.

Para instalación y caché usa la compilación con `npm run preview -- --port 5211 --strictPort` en localhost o sirve el resultado por HTTPS. El trabajador de `demo/` incluye los módulos descubiertos al compilar y sus recursos importados. Los archivos estáticos adicionales sin importar requieren inclusión en `demo/pwa.js`. Los avisos del sistema se emiten desde una sesión abierta con permiso explícito.

## Añadidos de los módulos

- Una ruta `#<módulo>/publico/...` se dibuja a pantalla completa, sin menús. La usan Captación, Páginas de venta, Marketing y Google.
- El CSS de cada módulo queda cargado al abrirlo. Usa siempre un prefijo propio: `cap-`, `pgs-`, `pg-`, `mkt-`, `ads-`, `img-`, `goo-`, `eq-`.
- `Metrics`, `Meter`, `Segment`, `QR`, `copyText`, `matches`, `AIPrice` y `Confirm` con `tone` son compartidos.
- `pieceOf`, `PieceView`, `drawPiece`, `drawFrame`, `formats` y `looks` dibujan toda imagen o video con la marca guardada en `imagenes.marca`. `drawPiece` no altera el producto.
- Guardar una pieza la deja sin aprobar y guardar una reseña deja su respuesta sin publicar. Ambas pasan por `solicitar` y `aprobar`.
