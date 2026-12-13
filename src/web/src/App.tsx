import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { CalendarPage } from './pages/CalendarPage.tsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/calendar" replace />} />
        <Route path="/calendar" element={<CalendarPage />} />
      </Routes>
    </BrowserRouter>
  )
}
