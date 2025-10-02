import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { RelaisProvider } from './store/RelaisProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RelaisProvider>
      <App />
    </RelaisProvider>
  </StrictMode>,
)
