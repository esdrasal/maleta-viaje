let nextId = 1
const id = () => nextId++

export const DEFAULT_CATEGORIES = [
  {
    id: 'pantalones',
    name: 'Pantalones',
    calculated: false,
    items: [
      { id: id(), name: 'Jeans negro', packed: false },
      { id: id(), name: 'Casual negro nuevo', packed: false },
      { id: id(), name: 'Casual negro viejo', packed: false },
      { id: id(), name: 'Casual azul negro', packed: false },
      { id: id(), name: 'Casual beige', packed: false },
      { id: id(), name: 'Bluejean', packed: false },
    ],
  },
  {
    id: 'camisas',
    name: 'Camisas / Camisetas',
    calculated: false,
    items: [
      { id: id(), name: 'Camisa ocre', packed: false },
      { id: id(), name: 'Camiseta polo azul negra', packed: false },
      { id: id(), name: 'Camiseta tipo polo roja', packed: false },
      { id: id(), name: 'Camiseta Calvin Klein', packed: false },
    ],
  },
  {
    id: 'especial',
    name: 'Ropa Especial',
    calculated: false,
    items: [
      { id: id(), name: 'Calzoneta para piscina / playa', packed: false },
      { id: id(), name: 'Short para dormir', packed: false },
    ],
  },
  {
    id: 'zapatos',
    name: 'Zapatos',
    calculated: false,
    items: [
      { id: id(), name: 'Crocs (comprar)', packed: false },
      { id: id(), name: 'Zapatos casuales', packed: false },
      { id: id(), name: 'Zapatos tenis negros (lavarlos)', packed: false },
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
      { id: id(), name: 'Gelatina', packed: false },
      { id: id(), name: 'Jabón', packed: false },
      { id: id(), name: 'Shampoo', packed: false },
      { id: id(), name: 'Peine', packed: false },
      { id: id(), name: 'Pasta dental', packed: false },
      { id: id(), name: 'Cepillo dental', packed: false },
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
