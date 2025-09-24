import type { Booking, Person, Property, RelaisState, StepTemplate } from '../domain/types'

export const DEMO_DAY = '2025-10-17'

const oct = (day: number, time: string) => `2025-10-${String(day).padStart(2, '0')}T${time}:00+02:00`

const standardSteps: StepTemplate[] = [
  { kind: 'cleaning', label: 'Ménage', required: true, durationMinutes: 90 },
  { kind: 'inspection', label: 'Contrôle du logement', required: true, durationMinutes: 15 },
  { kind: 'access', label: 'Accès voyageur vérifié', required: true, durationMinutes: 10 },
]

const people: Person[] = [
  {
    id: 'nora',
    name: 'Nora Benali',
    role: 'host',
    phone: '06 12 48 90 31',
    propertyIds: ['studio-panier', 'loft-prado', 'cours-julien', 'vallon-auffes'],
  },
  {
    id: 'yanis',
    name: 'Yanis Ferhat',
    role: 'cohost',
    phone: '06 71 05 22 84',
    propertyIds: ['studio-panier', 'loft-prado'],
  },
  {
    id: 'lucie',
    name: 'Lucie Marchetti',
    role: 'cleaner',
    phone: '07 66 13 40 52',
    propertyIds: [],
  },
  {
    id: 'malik',
    name: 'Malik Haddad',
    role: 'cleaner',
    phone: '06 33 91 76 08',
    propertyIds: [],
  },
]

const properties: Property[] = [
  {
    id: 'studio-panier',
    name: 'Studio Panier',
    address: '8 rue du Refuge, 13002 Marseille',
    timeZone: 'Europe/Paris',
    steps: standardSteps,
  },
  {
    id: 'loft-prado',
    name: 'Loft Prado',
    address: '141 avenue du Prado, 13008 Marseille',
    timeZone: 'Europe/Paris',
    steps: standardSteps,
  },
  {
    id: 'cours-julien',
    name: 'Appartement Cours Julien',
    address: '27 rue des Trois Rois, 13006 Marseille',
    timeZone: 'Europe/Paris',
    steps: standardSteps,
  },
  {
    id: 'vallon-auffes',
    name: 'Terrasse Vallon des Auffes',
    address: '4 traverse du Vallon, 13007 Marseille',
    timeZone: 'Europe/Paris',
    steps: [
      ...standardSteps,
      { kind: 'baby_bed', label: 'Lit bébé installé', required: false, durationMinutes: 15 },
    ],
  },
]

const bookings: Booking[] = [
  {
    id: 'RL-4812',
    propertyId: 'studio-panier',
    guestName: 'Thomas Girard',
    guests: 2,
    checkIn: oct(13, '16:00'),
    checkOut: oct(17, '11:00'),
    status: 'confirmed',
  },
  {
    id: 'RL-4830',
    propertyId: 'studio-panier',
    guestName: 'Ana Ribeiro',
    guests: 2,
    checkIn: oct(17, '16:00'),
    checkOut: oct(20, '10:00'),
    status: 'confirmed',
  },
  {
    id: 'RL-4795',
    propertyId: 'loft-prado',
    guestName: 'Julien Morel',
    guests: 2,
    checkIn: oct(14, '15:00'),
    checkOut: oct(17, '10:00'),
    status: 'confirmed',
  },
  {
    id: 'RL-4837',
    propertyId: 'loft-prado',
    guestName: 'Hannah Weber',
    guests: 3,
    checkIn: oct(17, '15:00'),
    checkOut: oct(21, '11:00'),
    status: 'confirmed',
  },
  {
    id: 'RL-4841',
    propertyId: 'cours-julien',
    guestName: 'Mehdi Saïdi',
    guests: 4,
    checkIn: oct(17, '18:00'),
    checkOut: oct(19, '11:00'),
    status: 'confirmed',
  },
  {
    id: 'RL-4806',
    propertyId: 'vallon-auffes',
    guestName: 'Famille Lambert',
    guests: 5,
    checkIn: oct(12, '16:00'),
    checkOut: oct(17, '10:30'),
    status: 'confirmed',
  },
  {
    id: 'RL-4844',
    propertyId: 'vallon-auffes',
    guestName: 'Sofia Conti',
    guests: 3,
    checkIn: oct(18, '09:00'),
    checkOut: oct(22, '10:00'),
    status: 'confirmed',
  },
]

const seed: RelaisState = {
  clock: oct(17, '09:40'),
  people,
  properties,
  bookings,
  rotations: [],
  missions: [],
  incidents: [],
}

export function createDemoState(): RelaisState {
  return structuredClone(seed)
}
