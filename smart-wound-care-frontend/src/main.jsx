import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './common/styles/variables.css'
import './common/styles/base.css'
import './common/styles/admin.css'
import './common/styles/ui-polish.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <App />
    </StrictMode>,
)