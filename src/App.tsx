import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { EarlyArrivalPage } from './pages/EarlyArrivalPage'
import { HandoffPage } from './pages/HandoffPage'
import { HistoryPage } from './pages/HistoryPage'
import { MyMissionsPage } from './pages/MyMissionsPage'
import { PlanningPage } from './pages/PlanningPage'
import { RotationPage } from './pages/RotationPage'
import { TodayPage } from './pages/TodayPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<TodayPage />} />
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
