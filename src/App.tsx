import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { MyMissionsPage } from './pages/MyMissionsPage'
import { RotationPage } from './pages/RotationPage'
import { TodayPage } from './pages/TodayPage'

const EarlyArrivalPage = lazy(() =>
  import('./pages/EarlyArrivalPage').then((page) => ({ default: page.EarlyArrivalPage })),
)
const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((page) => ({ default: page.HistoryPage })),
)
const ListingPage = lazy(() =>
  import('./pages/ListingPage').then((page) => ({ default: page.ListingPage })),
)
const ListingsPage = lazy(() =>
  import('./pages/ListingsPage').then((page) => ({ default: page.ListingsPage })),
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
          <Route path="rotations/:rotationId" element={<RotationPage />} />
          <Route path="rotations/:rotationId/simulation" element={<EarlyArrivalPage />} />
          <Route path="interventions" element={<MyMissionsPage />} />
          <Route path="annonces" element={<ListingsPage />} />
          <Route path="annonces/:propertyId" element={<ListingPage />} />
          <Route path="planning" element={<PlanningPage />} />
          <Route path="historique" element={<HistoryPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
