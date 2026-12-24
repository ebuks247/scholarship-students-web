import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router'
// Stands in for Georgia on phones that do not have it. Browsers skip the download when Georgia is there.
import '@fontsource/gelasio/400.css'
import '@fontsource/gelasio/400-italic.css'
import '@fontsource/gelasio/700.css'
import './styles.css'
import { isDemo } from './lib/api.ts'
import { Layout } from './ui.tsx'
import { Home } from './pages/Home.tsx'
import { Package, Scholarships } from './pages/Scholarships.tsx'
import { About, GetInvolved, NotFound, Privacy, Programmes, Skills } from './pages/Info.tsx'
import { Apply, ApplyIndex } from './pages/Apply.tsx'
import { StatusCheck } from './pages/StatusCheck.tsx'
import { Staff } from './pages/Staff.tsx'

// The demo is one file with no server behind it, so its addresses stay in memory.
const Router = isDemo ? MemoryRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="scholarships" element={<Scholarships />} />
          <Route path="scholarships/:id" element={<Package />} />
          <Route path="skills" element={<Skills />} />
          <Route path="programmes" element={<Programmes />} />
          <Route path="get-involved" element={<GetInvolved />} />
          <Route path="about" element={<About />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="apply" element={<ApplyIndex />} />
          <Route path="apply/:id" element={<Apply />} />
          <Route path="status" element={<StatusCheck />} />
          <Route path="staff" element={<Staff />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  </StrictMode>,
)
