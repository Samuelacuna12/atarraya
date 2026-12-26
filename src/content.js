export const scenes = [
  ['Llega un mensaje.', 'Un cliente pregunta por un producto en WhatsApp o Instagram.'],
  [
    'Se vuelve venta.',
    'El asistente responde con tus precios y tu existencia real. Tú apruebas lo importante.',
  ],
  ['Se cobra.', 'El cliente recibe el monto en dólares o bolívares, con la tasa del día.'],
  ['Se factura.', 'La venta pasa a la factura sin volver a escribir nada.'],
  ['El inventario baja solo.', 'Y si algo se está acabando, te avisa antes.'],
  ['Las cuentas cuadran.', 'Ves lo que ganaste de verdad, no solo lo que vendiste.'],
  [
    'El cliente vuelve.',
    'Atarraya le escribe cuando le toca comprar otra vez. Y la línea empieza de nuevo.',
  ],
]

export const modules = [
  [
    'CRM',
    'Reúne WhatsApp e Instagram en una sola bandeja y recuerda a cada cliente.',
    'Sabes quién es, qué compró y qué le prometiste.',
    'Dejas de perder ventas por mensajes sin responder.',
  ],
  [
    'Ventas',
    'Un asistente con IA responde, cotiza y da seguimiento.',
    'Atiende aunque estés ocupado o durmiendo.',
    'Más conversaciones terminan en compra.',
  ],
  [
    'Facturación',
    'Convierte el pedido del chat en cobro y factura.',
    'Manejas dólares, bolívares y pagos mixtos sin sacar cuentas.',
    'Menos errores y menos trabajo repetido.',
  ],
  [
    'Inventario',
    'Descuenta cada venta y te dice qué reponer y cuánto cuesta.',
    'Compras a tiempo y con la caja a la vista.',
    'Menos productos agotados y menos dinero dormido.',
  ],
  [
    'Contable',
    'Registra ventas y gastos, también con una foto o un audio.',
    'Tu contador recibe todo ordenado.',
    'Decides con tu ganancia real.',
  ],
  [
    'Equipo y nómina',
    'Organiza tareas, metas, comisiones y nómina.',
    'Cada persona sabe qué hacer y cuánto lleva.',
    'Pagas lo justo, con cuentas claras.',
  ],
  [
    'Marketing',
    'Crea promociones, tarjetas de premio y recordatorios de recompra.',
    'Tus clientes vuelven sin que los persigas.',
    'Más ventas con los clientes que ya tienes.',
  ],
  [
    'Captación',
    'Crea cotizadores, pruebas y diagnósticos con tu marca.',
    'Llega gente interesada y con contexto.',
    'Hablas menos con curiosos y más con compradores.',
  ],
  [
    'Anuncios en Meta',
    'Analiza tu negocio, arma la campaña y vigila el gasto.',
    'Apruebas antes de invertir y siempre hay un tope.',
    'Sabes qué anuncio dejó ganancia.',
  ],
  [
    'Imágenes y videos',
    'Convierte la foto de un producto en piezas para tus redes.',
    'Publicas con tu marca sin empezar de cero.',
    'Tu negocio se ve profesional todos los días.',
  ],
  [
    'Páginas de venta',
    'Crea una página con precio, existencia y compra directa.',
    'Se actualiza sola cuando cambia tu inventario.',
    'Del anuncio a la compra en menos pasos.',
  ],
  [
    'Google',
    'Mejora tu perfil, tu catálogo y tu presencia en búsquedas.',
    'Te encuentra quien ya está buscando lo que vendes.',
    'Dependes menos de las redes.',
  ],
]

export const groups = [
  ['Vender', [0, 1, 7, 10]],
  ['Cobrar y controlar', [2, 3, 4]],
  ['Atraer clientes', [6, 8, 9, 11]],
  ['Tu equipo', [5]],
]

export const steps = [
  ['Conocemos tu negocio.', 'Vemos cómo vendes, cobras y llevas tus cuentas.'],
  ['Pasamos tus datos.', 'Productos, clientes y precios, desde Excel, tu sistema actual o tu cuaderno.'],
  ['Lo activamos contigo.', 'Empezamos con tus primeros módulos y tu equipo aprende usándolos.'],
  ['Mejoramos cada mes.', 'Revisamos qué funcionó y qué conviene conectar después.'],
]

export const questions = [
  [
    '¿Ya puedo usar Atarraya?',
    'Puedes entrar ahora a una versión de prueba con datos de ejemplo. Estamos construyendo los módulos por etapas.',
  ],
  [
    '¿Tengo que contratar los 12 módulos?',
    'No. Empiezas con 3 módulos, desde $69 al mes más IVA, y sumas otros cuando los necesites.',
  ],
  [
    '¿La IA se cobra aparte?',
    'Sí. Los chatbots, la creación de imágenes, la edición de videos y otras funciones con IA tienen un costo adicional. Es mucho más económico que contratar a una persona capacitada para cada tarea. Estamos definiendo los precios finales y los conocerás antes de activar cualquier función.',
  ],
  [
    '¿La IA decide por mí?',
    'No. Ella propone y adelanta trabajo. Los pagos, los descuentos y el dinero de tus anuncios los apruebas tú.',
  ],
  [
    '¿Sirve si vendo en dólares y bolívares?',
    'Sí. Está pensada para trabajar con las dos monedas y la tasa del día.',
  ],
  ['¿Qué pasa con mis datos actuales?', 'Te ayudamos a pasarlos para que no empieces de cero.'],
]

// El plan mínimo es de 3 módulos.
export const minimum = 3
export const prices = [0, 0, 0, 69, 86, 103, 119, 129, 139, 149, 159, 169, 179]
