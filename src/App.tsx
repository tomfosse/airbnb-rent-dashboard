import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { MyMissionsPage } from './pages/MyMissionsPage'
import { RotationPage } from './pages/RotationPage'
import { TodayPage } from './pages/TodayPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<TodayPage />} />
          <Route path="rotations/:rotationId" element={<RotationPage />} />
          <Route path="interventions" element={<MyMissionsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
