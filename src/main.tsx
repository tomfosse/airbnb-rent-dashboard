import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { CrashScreen } from './components/CrashScreen.tsx'
import './styles/tokens.css'
import './styles/base.css'
import { RelaisProvider } from './store/RelaisProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CrashScreen>
      <RelaisProvider>
        <App />
      </RelaisProvider>
    </CrashScreen>
  </StrictMode>,
)
