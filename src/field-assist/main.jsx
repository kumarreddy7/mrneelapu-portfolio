import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../base.css'
import FieldAssist from './FieldAssist.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <FieldAssist />
  </StrictMode>,
)
