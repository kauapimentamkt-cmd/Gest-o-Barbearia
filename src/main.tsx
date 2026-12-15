import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './styles.css'
import { ShopLayout } from './shop'
import Home from './pages/Home'
import Book from './pages/Book'
import Mine from './pages/Mine'

function NoShop() {
  return (
    <div className="center" style={{ padding: 24 }}>
      <div>
        <h1 style={{ fontSize: 26, color: 'var(--ink)' }}>Agendamento online</h1>
        <p>Abra o link que a sua barbearia compartilhou.</p>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<NoShop />} />
        <Route path="/:slug" element={<ShopLayout />}>
          <Route index element={<Home />} />
          <Route path="agendar" element={<Book />} />
          <Route path="meus-horarios" element={<Mine />} />
        </Route>
        <Route path="*" element={<NoShop />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
