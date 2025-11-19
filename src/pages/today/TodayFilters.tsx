import { readinessLabels } from '../../domain/readiness'
import type { Readiness } from '../../domain/readiness'
import type { Property } from '../../domain/types'

export interface ArrivalFilters {
  propertyId: string
  status: Readiness | 'all'
}

const statuses: Readiness[] = ['at_risk', 'to_organize', 'planned', 'ready']

interface TodayFiltersProps {
  properties: Property[]
  filters: ArrivalFilters
  onChange: (filters: ArrivalFilters) => void
}

export function TodayFilters({ properties, filters, onChange }: TodayFiltersProps) {
  return (
    <div className="today-filters" role="group" aria-label="Filtrer les arrivées">
      <label>
        Logement
        <select
          name="property"
          autoComplete="off"
          value={filters.propertyId}
          onChange={(event) => onChange({ ...filters, propertyId: event.target.value })}
        >
          <option value="all">Tous les logements</option>
          {properties.map((property) => (
            <option key={property.id} value={property.id}>
              {property.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Statut
        <select
          name="status"
          autoComplete="off"
          value={filters.status}
          onChange={(event) =>
            onChange({ ...filters, status: event.target.value as ArrivalFilters['status'] })
          }
        >
          <option value="all">Tous les statuts</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {readinessLabels[status]}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
