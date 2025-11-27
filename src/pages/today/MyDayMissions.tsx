import { ClipboardList } from 'lucide-react'
import { Link } from 'react-router-dom'
import { missionStatusLabels } from '../../domain/labels'
import { formatDay, formatHour, isBefore, isSameDay } from '../../lib/time'
import { missionsAssignedTo } from '../../store/selectors'
import { useRelais } from '../../store/useRelais'

const VISIBLE_MISSIONS = 5

export function MyDayMissions() {
  const { state, currentPerson } = useRelais()
  const now = state.clock
  const open = missionsAssignedTo(state, currentPerson.id).filter(
    ({ mission }) => mission.status !== 'done',
  )
  const visible = open.slice(0, VISIBLE_MISSIONS)

  return (
    <section className="control-panel my-missions" aria-labelledby="my-missions-title">
      <h2 id="my-missions-title">
        <ClipboardList size={18} aria-hidden="true" />
        Mes interventions
      </h2>
      {visible.length === 0 ? (
        <p className="my-missions__empty">Rien de prévu pour vous.</p>
      ) : (
        <ul>
          {visible.map(({ mission, property, arrival }) => {
            const timeZone = property.timeZone
            const ongoing =
              mission.status === 'accepted' &&
              mission.start &&
              mission.end &&
              !isBefore(now, mission.start) &&
              isBefore(now, mission.end)
            const when = mission.start
              ? `${isSameDay(mission.start, now, timeZone) ? '' : `${formatDay(mission.start, timeZone)}, `}${formatHour(mission.start, timeZone)}`
              : `avant ${formatHour(arrival.checkIn, timeZone)}`
            return (
              <li key={mission.id}>
                <span className="my-missions__when">{when}</span>
                <span className="my-missions__what">
                  <Link to={`/rotations/${mission.rotationId}`}>{mission.label}</Link>
                  <small>{property.name}</small>
                </span>
                {(ongoing || mission.status === 'proposed') && (
                  <span
                    className={`my-missions__status my-missions__status--${ongoing ? 'ongoing' : mission.status}`}
                  >
                    {ongoing ? 'En cours' : missionStatusLabels[mission.status]}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <Link to="/interventions" className="my-missions__all">
        {open.length > VISIBLE_MISSIONS
          ? `Voir les ${open.length} interventions`
          : 'Ouvrir mes interventions'}
      </Link>
    </section>
  )
}
