import { ClipboardCheck } from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { dateInputValue, formatDay } from '../lib/time'
import { missionsAssignedTo } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { MissionCard } from './missions/MissionCard'
import './MyMissionsPage.css'

export function MyMissionsPage() {
  const { state, currentPerson } = useRelais()
  const today = dateInputValue(state.clock, 'Europe/Paris')
  const assigned = missionsAssignedTo(state, currentPerson.id)
  const open = assigned.filter(({ mission }) => mission.status !== 'done')
  const doneToday = assigned.filter(
    ({ mission, property }) =>
      mission.status === 'done' &&
      mission.end !== null &&
      dateInputValue(mission.end, property.timeZone) === today,
  )

  return (
    <section className="missions">
      <header className="missions__header">
        <p className="missions__date">{formatDay(state.clock, 'Europe/Paris')}</p>
        <h1>Mes interventions</h1>
      </header>

      {open.length === 0 ? (
        <EmptyState icon={<ClipboardCheck size={22} />} title="Aucune intervention à venir">
          Les missions qui vous sont proposées apparaîtront ici.
        </EmptyState>
      ) : (
        <ul className="missions__list">
          {open.map((item) => (
            <li key={item.mission.id}>
              <MissionCard item={item} />
            </li>
          ))}
        </ul>
      )}

      {doneToday.length > 0 && (
        <section aria-labelledby="done-title" className="missions__done">
          <h2 id="done-title">Terminées aujourd’hui</h2>
          <ul className="missions__list">
            {doneToday.map((item) => (
              <li key={item.mission.id}>
                <MissionCard item={item} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  )
}
