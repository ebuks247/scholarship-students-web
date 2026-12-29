import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router'
import '@fontsource-variable/inter/opsz.css'
import './styles.css'
import { Layout } from './ui.tsx'
import { Home } from './pages/Home.tsx'
import { Contact } from './pages/Contact.tsx'
import { EduLoan } from './pages/EduLoan.tsx'
import { Package, Scholarships } from './pages/Scholarships.tsx'
import { About, GetInvolved, NotFound, Privacy, Programmes, Skills } from './pages/Info.tsx'
import { Apply, ApplyIndex } from './pages/Apply.tsx'
import { StatusCheck } from './pages/StatusCheck.tsx'
import { Paid } from './pages/Paid.tsx'
import { loadSite } from './site.ts'

// Staff pages are fetched only when someone opens them.
const Admin = lazy(() => import('./pages/admin/Admin.tsx'))

// The demo is one file, so its addresses stay in memory. The preview lives in a folder of its web address.
const oneFile = import.meta.env.MODE === 'demo'
const routes = (
  <Routes>
    <Route path="admin/*" element={<Suspense fallback={null}><Admin /></Suspense>} />
    <Route path="staff" element={<Navigate replace to="/admin" />} />
    <Route element={<Layout />}>
      <Route index element={<Home />} />
      <Route path="about" element={<About />} />
      <Route path="scholarships" element={<Scholarships />} />
      <Route path="scholarships/:id" element={<Package />} />
      <Route path="edu-loan" element={<EduLoan />} />
      <Route path="skills" element={<Skills />} />
      <Route path="programmes" element={<Programmes />} />
      <Route path="get-involved" element={<GetInvolved />} />
      <Route path="contact" element={<Contact />} />
      <Route path="privacy" element={<Privacy />} />
      <Route path="apply" element={<ApplyIndex />} />
      <Route path="apply/:id" element={<Apply />} />
      <Route path="status" element={<StatusCheck />} />
      <Route path="paid" element={<Paid />} />
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes>
)

await loadSite()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {oneFile ? <MemoryRouter>{routes}</MemoryRouter> : <BrowserRouter basename={import.meta.env.BASE_URL}>{routes}</BrowserRouter>}
  </StrictMode>,
)
