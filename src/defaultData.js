let nextId = 1
const id = () => nextId++

function item(name, extraChips = []) {
  return {
    id: id(),
    name,
    chips: [...extraChips.map(k => ({ key: k, done: false })), { key: 'listo', done: false }],
  }
}

export const CHIP_LABELS = {
  comprado: 'comprado',
  lavado: 'lavado',
  listo: 'listo',
}

export const CHIP_COLORS = {
  comprado: '#e07b30',
  lavado: '#3a8fc7',
  listo: '#4caf82',
}

export const AVAILABLE_CHIPS = ['comprado', 'lavado']

export const DEFAULT_CATEGORIES = [
  {
    id: 'pantalones',
    name: 'Pantalones',
    calculated: false,
    items: [
      item('Jeans negro'),
      item('Casual negro nuevo'),
      item('Casual negro viejo'),
      item('Casual azul negro'),
      item('Casual beige'),
      item('Bluejean'),
    ],
  },
  {
    id: 'camisas',
    name: 'Camisas / Camisetas',
    calculated: false,
    items: [
      item('Camisa ocre'),
      item('Camiseta polo azul negra'),
      item('Camiseta tipo polo roja'),
      item('Camiseta Calvin Klein'),
    ],
  },
  {
    id: 'especial',
    name: 'Ropa Especial',
    calculated: false,
    items: [
      item('Calzoneta para piscina / playa'),
      item('Short para dormir'),
    ],
  },
  {
    id: 'zapatos',
    name: 'Zapatos',
    calculated: false,
    items: [
      item('Crocs', ['comprado']),
      item('Zapatos casuales'),
      item('Zapatos tenis negros', ['lavado']),
    ],
  },
  {
    id: 'calzoncillos',
    name: 'Calzoncillos',
    calculated: true,
    items: [],
  },
  {
    id: 'calcetines',
    name: 'Calcetines',
    calculated: true,
    items: [],
  },
  {
    id: 'aseo',
    name: 'Implementos de Aseo',
    calculated: false,
    items: [
      item('Gelatina'),
      item('Jabón'),
      item('Shampoo'),
      item('Peine'),
      item('Pasta dental'),
      item('Cepillo dental'),
    ],
  },
]

export const ICONS = {
  pantalones: '👖',
  camisas: '👕',
  especial: '🩱',
  zapatos: '👟',
  calzoncillos: '🩲',
  calcetines: '🧦',
  aseo: '🪥',
}
