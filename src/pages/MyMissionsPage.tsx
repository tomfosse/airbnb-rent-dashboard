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
  const [next, ...later] = open
  const doneToday = assigned.filter(({ mission, property }) => {
    const finishedAt = mission.doneAt ?? mission.end
    return (
      mission.status === 'done' &&
      finishedAt !== null &&
      dateInputValue(finishedAt, property.timeZone) === today
    )
  })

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
        <>
          <section aria-labelledby="next-title" className="missions__next">
            <h2 id="next-title">Prochaine intervention</h2>
            <MissionCard assignment={next} highlighted />
          </section>
          {later.length > 0 && (
            <section aria-labelledby="later-title" className="missions__done">
              <h2 id="later-title">Ensuite</h2>
              <ul className="missions__list">
                {later.map((assignment) => (
                  <li key={assignment.mission.id}>
                    <MissionCard assignment={assignment} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {doneToday.length > 0 && (
        <section aria-labelledby="done-title" className="missions__done">
          <h2 id="done-title">Terminées aujourd’hui</h2>
          <ul className="missions__list">
            {doneToday.map((assignment) => (
              <li key={assignment.mission.id}>
                <MissionCard assignment={assignment} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  )
}
