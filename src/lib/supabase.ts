import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string
if (!url || !key) throw new Error('Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env')

// Página pública: nunca há login aqui, então não guardamos sessão.
export const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

export type PublicShop = {
  id: string
  slug: string
  name: string
  tagline: string | null
  address: string | null
  whatsapp: string | null
  timezone: string
  booking_window_days: number
}
export type Barber = { id: string; name: string; specialty: string | null }
export type Service = { id: string; name: string; description: string | null; price_cents: number; duration_min: number }
export type Hours = { weekday: number; opens: string; closes: string; break_start: string | null; break_end: string | null }
export type MyAppointment = {
  token: string
  starts_at: string
  ends_at: string
  status: 'booked' | 'completed' | 'canceled' | 'no_show'
  total_cents: number
  barber_name: string
  services: string
  shop_slug: string
  shop_name: string
}

// "Meus horários": os comprovantes ficam só neste navegador.
const KEY = 'gb_tokens'
export function getTokens(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(-20) : []
  } catch {
    return []
  }
}
export function addToken(t: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...getTokens().filter((x) => x !== t), t].slice(-20)))
  } catch {
    /* navegador sem armazenamento: o horário continua marcado, só não aparece em Meus horários */
  }
}
