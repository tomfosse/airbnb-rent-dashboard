import { formatHour, formatLongDay, minutesBetween } from '../lib/time'
import { canManageProperty } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { AirbnbFeed } from './control/AirbnbFeed'
import { ControlFigures } from './control/ControlFigures'
import { ListingsTable } from './control/ListingsTable'
import { TeamDayBoard } from './control/TeamDayBoard'
import './ControlPage.css'

export function ControlPage() {
  const { state, currentPerson } = useRelais()
  const properties = state.properties.filter((property) =>
    canManageProperty(currentPerson, property.id),
  )
  const sinceSync = minutesBetween(state.airbnb.lastSyncAt, state.clock)

  return (
    <section className="control">
      <header className="control__header">
        <div>
          <h1>Pilotage</h1>
          <p className="control__summary">
            {formatLongDay(state.clock, 'Europe/Paris')} à {formatHour(state.clock, 'Europe/Paris')}
            , {properties.length} annonces Airbnb
          </p>
        </div>
        <p className="control__sync">
          <span className="control__sync-dot" aria-hidden="true" />
          Airbnb synchronisé à {formatHour(state.airbnb.lastSyncAt, 'Europe/Paris')}
          <span className="control__sync-age">
            {sinceSync < 1 ? 'à l’instant' : `il y a ${sinceSync} min`}
          </span>
        </p>
      </header>
      <ControlFigures properties={properties} />
      <TeamDayBoard properties={properties} />
      <div className="control__columns">
        <ListingsTable properties={properties} />
        <AirbnbFeed properties={properties} />
      </div>
    </section>
  )
}
