import type { Mission, RelaisState, StepTemplate } from '../domain/types'

export const steps: StepTemplate[] = [
  { kind: 'cleaning', label: 'Ménage', required: true, durationMinutes: 90 },
  { kind: 'inspection', label: 'Contrôle du logement', required: true, durationMinutes: 15 },
  { kind: 'access', label: 'Accès voyageur vérifié', required: true, durationMinutes: 10 },
]

function mission(
  id: string,
  rotationId: string,
  order: number,
  patch: Partial<Mission> = {},
): Mission {
  const step = steps[order]
  return {
    id,
    rotationId,
    kind: step.kind,
    label: step.label,
    required: step.required,
    order,
    assigneeId: null,
    start: null,
    end: null,
    due: null,
    status: 'to_assign',
    instructions: '',
    ...patch,
  }
}

export function workspace(): RelaisState {
  return {
    clock: '2025-03-14T08:00:00.000Z',
    people: [
      {
        id: 'claire',
        name: 'Claire Dumas',
        role: 'host',
        phone: '06 10 20 30 40',
        propertyIds: ['canal', 'halles'],
      },
      {
        id: 'hugo',
        name: 'Hugo Lemaire',
        role: 'cohost',
        phone: '06 11 22 33 44',
        propertyIds: ['canal'],
      },
      { id: 'ines', name: 'Inès Morel', role: 'cleaner', phone: '06 12 23 34 45', propertyIds: [] },
      {
        id: 'paul',
        name: 'Paul Girard',
        role: 'cleaner',
        phone: '06 13 24 35 46',
        propertyIds: [],
      },
    ],
    properties: [
      {
        id: 'canal',
        name: 'Studio Canal',
        address: '12 quai de Jemmapes, 75010 Paris',
        timeZone: 'Europe/Paris',
        airbnbListingId: '10000001',
        photoUrl: null,
        nightlyRate: 90,
        capacity: 2,
        bedrooms: 0,
        surface: 26,
        checkInFrom: '16:00',
        checkOutBefore: '10:00',
        access: 'Boîte à clés à gauche de la porte, code 1234.',
        wifi: { network: 'Canal', password: 'canal-wifi' },
        steps,
      },
      {
        id: 'halles',
        name: 'Appartement Halles',
        address: '5 rue Montorgueil, 75001 Paris',
        timeZone: 'Europe/Paris',
        airbnbListingId: '10000002',
        photoUrl: null,
        nightlyRate: 120,
        capacity: 4,
        bedrooms: 2,
        surface: 54,
        checkInFrom: '15:00',
        checkOutBefore: '11:00',
        access: 'Digicode 4567, deuxième étage.',
        wifi: { network: 'Halles', password: 'halles-wifi' },
        steps,
      },
    ],
    bookings: [
      {
        id: 'B-1',
        airbnbCode: 'HMAAAA1111',
        propertyId: 'canal',
        guestName: 'Alice Martin',
        guests: 2,
        checkIn: '2025-03-10T15:00:00.000Z',
        checkOut: '2025-03-14T09:00:00.000Z',
        status: 'confirmed',
      },
      {
        id: 'B-2',
        airbnbCode: 'HMBBBB2222',
        propertyId: 'canal',
        guestName: 'Ben Ortiz',
        guests: 2,
        checkIn: '2025-03-14T15:00:00.000Z',
        checkOut: '2025-03-17T09:00:00.000Z',
        status: 'confirmed',
      },
      {
        id: 'B-3',
        airbnbCode: 'HMCCCC3333',
        propertyId: 'halles',
        guestName: 'Chloé Petit',
        guests: 3,
        checkIn: '2025-03-15T14:00:00.000Z',
        checkOut: '2025-03-18T10:00:00.000Z',
        status: 'confirmed',
      },
    ],
    rotations: [
      { id: 'rot-canal', propertyId: 'canal', arrivalId: 'B-2', departureId: 'B-1' },
      { id: 'rot-halles', propertyId: 'halles', arrivalId: 'B-3' },
    ],
    missions: [
      mission('m-1', 'rot-canal', 0, {
        assigneeId: 'ines',
        start: '2025-03-14T09:15:00.000Z',
        end: '2025-03-14T10:45:00.000Z',
        status: 'accepted',
      }),
      mission('m-2', 'rot-canal', 1, {
        assigneeId: 'hugo',
        start: '2025-03-14T11:00:00.000Z',
        end: '2025-03-14T11:15:00.000Z',
        status: 'proposed',
      }),
      mission('m-3', 'rot-canal', 2),
      mission('m-4', 'rot-halles', 0),
      mission('m-5', 'rot-halles', 1),
      mission('m-6', 'rot-halles', 2),
    ],
    incidents: [
      {
        id: 'inc-1',
        rotationId: 'rot-canal',
        kind: 'access',
        note: 'La boîte à clés ne s’ouvre plus.',
        blocking: true,
        ownerId: 'claire',
        reportedBy: 'ines',
        reportedAt: '2025-03-14T07:30:00.000Z',
        closedAt: null,
        closedBy: null,
      },
    ],
    history: [
      {
        id: 'evt-1',
        rotationId: 'rot-canal',
        action: 'incident_reported',
        actorId: 'ines',
        at: '2025-03-14T07:30:00.000Z',
        summary: 'Accès bloqué signalé par Inès Morel',
        after: 'Bloquant',
      },
    ],
    handoffNotes: [],
    airbnb: {
      lastSyncAt: '2025-03-14T07:55:00.000Z',
      events: [
        {
          id: 'ev-2',
          kind: 'guest_message',
          at: '2025-03-14T07:40:00.000Z',
          propertyId: 'canal',
          bookingId: 'B-2',
          summary: 'Ben Ortiz demande s’il peut déposer ses bagages à 13 h',
        },
        {
          id: 'ev-1',
          kind: 'payout_sent',
          at: '2025-03-11T06:00:00.000Z',
          propertyId: 'canal',
          bookingId: 'B-1',
          summary: 'Versement de 349 € pour le séjour d’Alice Martin',
        },
      ],
      pending: {
        events: [
          {
            id: 'ev-3',
            kind: 'reservation_created',
            at: '2025-03-14T07:58:00.000Z',
            propertyId: 'halles',
            bookingId: 'B-4',
            summary: 'Nouvelle réservation de Dan Weiss pour deux nuits',
          },
        ],
        bookings: [
          {
            id: 'B-4',
            airbnbCode: 'HMDDDD4444',
            propertyId: 'halles',
            guestName: 'Dan Weiss',
            guests: 2,
            checkIn: '2025-03-20T14:00:00.000Z',
            checkOut: '2025-03-22T10:00:00.000Z',
            status: 'confirmed',
          },
        ],
      },
    },
  }
}
