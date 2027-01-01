import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '../base.css'
import Aura from './Aura.jsx'

const root = document.getElementById('root')
const page = <StrictMode><Aura /></StrictMode>

// The built site already holds the page text. The development server does not.
if (root.firstElementChild) hydrateRoot(root, page)
else createRoot(root).render(page)
