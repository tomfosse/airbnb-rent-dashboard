import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { MyMissionsPage } from './pages/MyMissionsPage'
import { RotationPage } from './pages/RotationPage'
import { TodayPage } from './pages/TodayPage'

const ControlPage = lazy(() =>
  import('./pages/ControlPage').then((page) => ({ default: page.ControlPage })),
)
const EarlyArrivalPage = lazy(() =>
  import('./pages/EarlyArrivalPage').then((page) => ({ default: page.EarlyArrivalPage })),
)
const HandoffPage = lazy(() =>
  import('./pages/HandoffPage').then((page) => ({ default: page.HandoffPage })),
)
const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((page) => ({ default: page.HistoryPage })),
)
const PlanningPage = lazy(() =>
  import('./pages/PlanningPage').then((page) => ({ default: page.PlanningPage })),
)

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<TodayPage />} />
          <Route path="pilotage" element={<ControlPage />} />
          <Route path="rotations/:rotationId" element={<RotationPage />} />
          <Route path="rotations/:rotationId/simulation" element={<EarlyArrivalPage />} />
          <Route path="interventions" element={<MyMissionsPage />} />
          <Route path="planning" element={<PlanningPage />} />
          <Route path="passation" element={<HandoffPage />} />
          <Route path="historique" element={<HistoryPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
