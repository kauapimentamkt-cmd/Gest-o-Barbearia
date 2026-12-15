import { createContext, useContext, useEffect, useState } from 'react'
import { NavLink, Outlet, useMatch, useParams } from 'react-router-dom'
import { supabase, type Barber, type Hours, type PublicShop, type Service } from './lib/supabase'
import { initials } from './lib/format'

type Data = { shop: PublicShop; services: Service[]; barbers: Barber[]; hours: Hours[] }
const Ctx = createContext<Data | null>(null)
export const useShopData = () => {
  const v = useContext(Ctx)
  if (!v) throw new Error('fora da barbearia')
  return v
}

const ICONS: Record<string, string> = {
  inicio: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  agendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>',
  meus: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
}
const Icon = ({ n }: { n: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[n] }} />
)

export function Spinner() {
  return <div className="center"><span className="spin" aria-label="Carregando" /></div>
}

/** Carrega os dados públicos da barbearia pelo endereço do link. */
export function ShopLayout() {
  const { slug = '' } = useParams()
  const hideBar = !!useMatch('/:slug')
  const [data, setData] = useState<Data | null>(null)
  const [state, setState] = useState<'loading' | 'missing' | 'error' | 'ok'>('loading')

  useEffect(() => {
    let alive = true
    ;(async () => {
      setState('loading')
      const { data: shop, error } = await supabase
        .from('barbershops')
        .select('id,slug,name,tagline,address,whatsapp,timezone,booking_window_days')
        .eq('slug', slug)
        .maybeSingle()
      if (!alive) return
      if (error) return setState('error')
      if (!shop) return setState('missing')
      const [s, b, h] = await Promise.all([
        supabase.from('services').select('id,name,description,price_cents,duration_min').eq('barbershop_id', shop.id).eq('active', true).order('sort').order('name'),
        supabase.from('barbers').select('id,name,specialty').eq('barbershop_id', shop.id).eq('active', true).order('sort').order('name'),
        supabase.from('business_hours').select('weekday,opens,closes,break_start,break_end').eq('barbershop_id', shop.id),
      ])
      if (!alive) return
      if (s.error || b.error || h.error) return setState('error')
      setData({ shop: shop as PublicShop, services: s.data as Service[], barbers: b.data as Barber[], hours: h.data as Hours[] })
      document.title = `${shop.name} · Agendamento`
      setState('ok')
    })()
    return () => { alive = false }
  }, [slug])

  if (state === 'loading') return <Spinner />
  if (state === 'missing') return <div className="center" style={{ padding: 24 }}><div><h1 style={{ fontSize: 26, color: 'var(--ink)' }}>Página não encontrada</h1><p>Confira o link com a barbearia.</p></div></div>
  if (state === 'error' || !data) return <div className="center" style={{ padding: 24 }}><div><h1 style={{ fontSize: 26, color: 'var(--ink)' }}>Sem conexão</h1><p>Verifique sua internet e recarregue a página.</p></div></div>

  return (
    <Ctx.Provider value={data}>
      {!hideBar && <TopBar name={data.shop.name} />}
      <main className="wrap"><Outlet /></main>
      <nav className="tab" aria-label="Seções">
        <NavLink to={`/${slug}`} end><Icon n="inicio" /><span>Início</span></NavLink>
        <NavLink to={`/${slug}/agendar`}><Icon n="agendar" /><span>Agendar</span></NavLink>
        <NavLink to={`/${slug}/meus-horarios`}><Icon n="meus" /><span>Meus horários</span></NavLink>
      </nav>
    </Ctx.Provider>
  )
}

export function TopBar({ name, onBack }: { name: string; onBack?: () => void }) {
  return (
    <header className="bar">
      <div>
        {onBack && <button className="back" onClick={onBack} aria-label="Voltar">‹</button>}
        <span className="lg">{initials(name)}</span>
        <b>{name}</b>
      </div>
    </header>
  )
}
