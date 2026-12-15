import { Fragment } from 'react'
import { useNavigate } from 'react-router-dom'
import { useShopData } from '../shop'
import { brl, formatPhone, initials, firstName } from '../lib/format'
import { hhmm, todayStr, weekdayOf, WEEKDAYS_LONG } from '../lib/time'

function openNow(hours: { weekday: number; opens: string; closes: string; break_start: string | null; break_end: string | null }[], tz: string) {
  const now = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())
  const h = hours.find((x) => x.weekday === weekdayOf(todayStr(tz)))
  if (!h) return { open: false, text: 'Fechado hoje' }
  const inBreak = h.break_start && now >= hhmm(h.break_start) && now < hhmm(h.break_end)
  if (now >= hhmm(h.opens) && now < hhmm(h.closes) && !inBreak) return { open: true, text: `fecha às ${hhmm(h.closes)}` }
  if (now < hhmm(h.opens)) return { open: false, text: `abre às ${hhmm(h.opens)}` }
  if (inBreak) return { open: false, text: `volta às ${hhmm(h.break_end)}` }
  return { open: false, text: 'Fechado agora' }
}

export default function Home() {
  const { shop, services, barbers, hours } = useShopData()
  const nav = useNavigate()
  const status = openNow(hours, shop.timezone)
  const minPrice = services.length ? Math.min(...services.map((s) => s.price_cents)) : null
  const openDays = [...hours].sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7))
  const canBook = services.length > 0 && barbers.length > 0

  return (
    <>
      <header className="hero">
        <div className="mono">{initials(shop.name)}</div>
        <p className="ey">{shop.tagline || 'Barbearia'}</p>
        <h1>{shop.name}</h1>
        <p className="st">
          {status.open ? <span className="open">Aberto agora</span> : <span className="closed">Fechado</span>}
          <span>·</span>
          <span>{status.text}</span>
        </p>
        <div className="bt">
          <button className="pill" disabled={!canBook} onClick={() => nav(`/${shop.slug}/agendar`)}>Agendar horário</button>
          <button className="pill gl" onClick={() => document.getElementById('servicos')?.scrollIntoView({ behavior: 'smooth' })}>Ver serviços</button>
        </div>
      </header>

      <div className="card meta">
        <div><b>{barbers.length}</b><small>{barbers.length === 1 ? 'barbeiro' : 'barbeiros'}</small></div>
        <div><b>{minPrice === null ? '—' : brl(minPrice, false)}</b><small>a partir de</small></div>
        <div><b>{services.length}</b><small>serviços</small></div>
      </div>

      <section className="sec" id="servicos">
        <h2>Serviços</h2>
        {services.length ? (
          <div className="card list">
            {services.map((s) => (
              <div className="row" key={s.id}>
                <div className="grow"><b>{s.name}</b><small>{s.duration_min} min{s.description ? ` · ${s.description}` : ''}</small></div>
                <span className="pr">{brl(s.price_cents, s.price_cents % 100 !== 0)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="card empty"><p>A barbearia ainda está cadastrando os serviços.</p></div>
        )}
      </section>

      {barbers.length > 0 && (
        <section className="sec">
          <h2>Equipe<span>{barbers.length} {barbers.length === 1 ? 'barbeiro' : 'barbeiros'}</span></h2>
          <div className="shelf">
            {barbers.map((b) => (
              <div className="card brb" key={b.id}>
                <div className="ring"><span>{initials(b.name)}</span></div>
                <b>{firstName(b.name)}</b>
                <small>{b.specialty || 'Barbeiro'}</small>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="sec">
        <h2>Informações</h2>
        <div className="card list">
          {shop.address && <div className="row"><div className="grow"><b>Endereço</b><small>{shop.address}</small></div><a href={`https://maps.google.com/?q=${encodeURIComponent(shop.address)}`} target="_blank" rel="noreferrer">Mapa</a></div>}
          {shop.whatsapp && <div className="row"><div className="grow"><b>WhatsApp</b><small>{formatPhone(shop.whatsapp)}</small></div><a href={`https://wa.me/55${shop.whatsapp}`} target="_blank" rel="noreferrer">Conversar</a></div>}
          <div className="row">
            <div className="grow">
              <b style={{ marginBottom: 8 }}>Horário de funcionamento</b>
              <div className="hours">
                {openDays.length ? openDays.map((h) => (
                  <Fragment key={h.weekday}><span>{WEEKDAYS_LONG[h.weekday]}</span><span>{hhmm(h.opens)} às {hhmm(h.closes)}</span></Fragment>
                )) : <span>Não informado</span>}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
