import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './base.css'
import App from './App.jsx'

const root = document.getElementById('root')
const page = <StrictMode><App /></StrictMode>

// The built site already holds the page text. The development server does not.
if (root.firstElementChild) hydrateRoot(root, page)
else createRoot(root).render(page)
