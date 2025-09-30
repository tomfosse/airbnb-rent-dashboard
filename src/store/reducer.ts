import type { Mission, RelaisState } from '../domain/types'

export type RelaisAction =
  | {
      type: 'mission/assign'
      missionId: string
      assigneeId: string
      start: string
      end: string
      due: string | null
      actorId: string
    }
  | { type: 'mission/accept'; missionId: string; actorId: string }
  | { type: 'mission/decline'; missionId: string; actorId: string }
  | { type: 'mission/complete'; missionId: string; actorId: string }
  | { type: 'demo/reset'; state: RelaisState }

function updateMission(state: RelaisState, missionId: string, patch: Partial<Mission>) {
  return {
    ...state,
    missions: state.missions.map((mission) =>
      mission.id === missionId ? { ...mission, ...patch } : mission,
    ),
  }
}

export function relaisReducer(state: RelaisState, action: RelaisAction): RelaisState {
  switch (action.type) {
    case 'mission/assign':
      return updateMission(state, action.missionId, {
        assigneeId: action.assigneeId,
        start: action.start,
        end: action.end,
        due: action.due,
        status: action.assigneeId === action.actorId ? 'accepted' : 'proposed',
      })
    case 'mission/accept':
      return updateMission(state, action.missionId, { status: 'accepted' })
    case 'mission/decline':
      return updateMission(state, action.missionId, {
        assigneeId: null,
        start: null,
        end: null,
        status: 'to_assign',
      })
    case 'mission/complete':
      return updateMission(state, action.missionId, { status: 'done' })
    case 'demo/reset':
      return action.state
  }
}
