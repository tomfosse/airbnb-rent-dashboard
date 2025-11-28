import { describe, expect, it } from 'vitest'
import { createDemoState } from '../data/demo'
import { compareArrivals, upcomingArrivals } from './selectors'

describe('upcomingArrivals', () => {
  it('lists at risk arrivals first, then the others by arrival time', () => {
    const state = createDemoState()
    const nora = state.people[0]
    const names = upcomingArrivals(state, nora)
      .sort(compareArrivals)
      .map((view) => view.property.name)

    expect(names).toEqual([
      'Studio Panier',
      'Studio Vieux-Port',
      'Loft Prado',
      'Maison Endoume',
      'Appartement Joliette',
      'Studio Noailles',
      'Appartement Cours Julien',
      'Terrasse Vallon des Auffes',
    ])
  })

  it('only shows the properties assigned to a co-host', () => {
    const state = createDemoState()
    const yanis = state.people.find((person) => person.id === 'yanis')!
    const propertyIds = upcomingArrivals(state, yanis).map((view) => view.property.id)

    expect(propertyIds.sort()).toEqual(['loft-prado', 'studio-panier'])
  })
})
