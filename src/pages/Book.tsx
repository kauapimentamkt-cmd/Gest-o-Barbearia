import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useShopData, Spinner } from '../shop'
import { supabase, addToken } from '../lib/supabase'
import { brl, formatPhone, initials, onlyDigits, firstName } from '../lib/format'
import { addDays, dateOfISO, dayOfMonth, fmtDateLong, fmtTime, MONTHS, todayStr, weekdayOf, WEEKDAYS } from '../lib/time'
import { errorMessage } from '../lib/errors'

type Done = { token: string; starts_at: string; total_cents: number; barber_name: string; services: string }

export default function Book() {
  const { shop, services, barbers, hours } = useShopData()
  const tz = shop.timezone
  const today = todayStr(tz)
  const openWeekdays = useMemo(() => new Set(hours.map((h) => h.weekday)), [hours])
  const days = useMemo(() => Array.from({ length: Math.min(shop.booking_window_days, 30) + 1 }, (_, i) => addDays(today, i)), [today, shop.booking_window_days])

  const [step, setStep] = useState(0)
  const [sel, setSel] = useState<string[]>(services[0] ? [services[0].id] : [])
  const [barber, setBarber] = useState<string | null>(null)
  const [day, setDay] = useState(() => days.find((d) => openWeekdays.has(weekdayOf(d))) ?? today)
  const [slots, setSlots] = useState<string[] | null>(null)
  const [time, setTime] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [done, setDone] = useState<Done | null>(null)

  const chosen = services.filter((s) => sel.includes(s.id))
  const total = chosen.reduce((a, s) => a + s.price_cents, 0)
  const dur = chosen.reduce((a, s) => a + s.duration_min, 0)

  // Horários livres vêm do servidor, que conhece a agenda real de cada barbeiro.
  useEffect(() => {
    if (step !== 2 || !sel.length) return
    let alive = true
    setSlots(null)
    supabase
      .rpc('get_availability', { p_slug: shop.slug, p_date: day, p_service_ids: sel, p_barber_id: barber })
      .then(({ data, error }) => {
        if (!alive) return
        if (error) { setErr(errorMessage(error)); setSlots([]); return }
        const uniq = [...new Set((data as { starts_at: string }[]).map((r) => new Date(r.starts_at).toISOString()))]
        setSlots(uniq)
        setErr(null)
      })
    return () => { alive = false }
  }, [step, day, sel, barber, shop.slug])

  async function confirm() {
    if (!time) return
    setBusy(true)
    setErr(null)
    const { data, error } = await supabase.rpc('book_appointment', {
      p_slug: shop.slug, p_service_ids: sel, p_starts_at: time, p_barber_id: barber, p_name: name, p_phone: phone,
    })
    setBusy(false)
    if (error) {
      setErr(errorMessage(error))
      if (/slot_/.test(error.message)) { setTime(null); setStep(2) }
      return
    }
    const r = data as { token: string; starts_at: string; total_cents: number; barber_name: string }
    addToken(r.token)
    setDone({ ...r, services: chosen.map((s) => s.name).join(' + ') })
    window.scrollTo(0, 0)
  }

  function reset() {
    setDone(null); setStep(0); setTime(null); setSel(services[0] ? [services[0].id] : [])
  }

  if (!services.length || !barbers.length)
    return <div className="card empty" style={{ marginTop: 24 }}><p>O agendamento online ainda não está disponível. Fale com a barbearia pelo WhatsApp.</p></div>

  if (done) {
    const d = dateOfISO(done.starts_at, tz)
    return (
      <>
        <div className="done"><div className="ck">✓</div><h1>Horário marcado</h1><p>Guarde esta tela ou veja em Meus horários.</p></div>
        <div className="card" style={{ marginTop: 16 }}>
          <div className="apt">
            <div className="dt"><small>{MONTHS[Number(d.slice(5, 7)) - 1].toUpperCase()}</small><b>{dayOfMonth(d)}</b></div>
            <div className="grow"><b>{done.services}</b><small>{fmtDateLong(d)} às {fmtTime(done.starts_at, tz)} · {firstName(done.barber_name)}</small></div>
            <span className="pr">{brl(done.total_cents)}</span>
          </div>
        </div>
        <p className="note" style={{ textAlign: 'center', margin: '14px 0 18px' }}>Pagamento na barbearia: PIX, cartão ou dinheiro.</p>
        <div style={{ display: 'grid', gap: 10 }}>
          <Link className="pill" to={`/${shop.slug}/meus-horarios`}>Ver meus horários</Link>
          <button className="pill gh" onClick={reset}>Fazer outro agendamento</button>
        </div>
      </>
    )
  }

  const okStep = step === 0 ? sel.length > 0 : step === 1 ? true : step === 2 ? !!time : name.trim().length >= 2 && onlyDigits(phone).length >= 10
  const titles = [['Serviços', 'Escolha um ou mais.'], ['Barbeiro', 'Com quem você quer cortar?'], ['Dia e horário', 'Só aparecem horários livres.'], ['Seus dados', 'Para confirmar seu horário.']]
  const groups: [string, (h: number) => boolean][] = [['Manhã', (h) => h < 12], ['Tarde', (h) => h >= 12 && h < 17], ['Fim do dia', (h) => h >= 17]]
  const hourOf = (iso: string) => Number(fmtTime(iso, tz).slice(0, 2))

  return (
    <>
      <div className="hd" style={{ paddingBottom: 10 }}>
        <div className="prog">{[0, 1, 2, 3].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
        <p className="stp">
          {step > 0 && <button style={{ color: 'var(--ac)', marginRight: 10 }} onClick={() => { setStep(step - 1); setErr(null) }}>‹ Voltar</button>}
          Etapa {step + 1} de 4
        </p>
        <h1 style={{ marginTop: 6 }}>{titles[step][0]}</h1>
        <p>{titles[step][1]}</p>
      </div>
      {err && <div className="err" role="alert">{err}</div>}

      {step === 0 && services.map((s) => (
        <button key={s.id} className={`opt ${sel.includes(s.id) ? 'on' : ''}`} aria-pressed={sel.includes(s.id)}
          onClick={() => { setSel(sel.includes(s.id) ? sel.filter((x) => x !== s.id) : [...sel, s.id]); setTime(null) }}>
          <span className="chk">✓</span>
          <div className="grow"><b>{s.name}</b><small>{s.duration_min} min{s.description ? ` · ${s.description}` : ''}</small></div>
          <span className="pr">{brl(s.price_cents)}</span>
        </button>
      ))}

      {step === 1 && [{ id: null, name: 'Sem preferência', specialty: 'Primeiro horário livre' }, ...barbers].map((b) => (
        <button key={b.id ?? 'any'} className={`opt ${barber === b.id ? 'on' : ''}`} aria-pressed={barber === b.id} onClick={() => { setBarber(b.id); setTime(null) }}>
          <span className="av" style={{ width: 40, height: 40, fontSize: 13 }}>{b.id ? initials(b.name) : '✦'}</span>
          <div className="grow"><b>{b.name}</b><small>{b.specialty || 'Barbeiro'}</small></div>
          <span className="chk">✓</span>
        </button>
      ))}

      {step === 2 && (
        <>
          <div className="days" role="tablist" aria-label="Dia">
            {days.map((d) => (
              <button key={d} role="tab" aria-selected={d === day} disabled={!openWeekdays.has(weekdayOf(d))} className={d === day ? 'on' : ''} onClick={() => { setDay(d); setTime(null) }}>
                <small>{d === today ? 'Hoje' : WEEKDAYS[weekdayOf(d)]}</small>{dayOfMonth(d)}
              </button>
            ))}
          </div>
          {slots === null ? <Spinner /> : !slots.length ? (
            <div className="card empty" style={{ marginTop: 12 }}><p>Nenhum horário livre neste dia. Tente outro dia{barber ? ' ou outro barbeiro' : ''}.</p></div>
          ) : groups.map(([label, test]) => {
            const list = slots.filter((s) => test(hourOf(s)))
            return list.length ? (
              <div key={label}>
                <p className="per">{label}</p>
                <div className="hrs">
                  {list.map((s) => <button key={s} className={s === time ? 'on' : ''} aria-pressed={s === time} onClick={() => setTime(s)}>{fmtTime(s, tz)}</button>)}
                </div>
              </div>
            ) : null
          })}
        </>
      )}

      {step === 3 && (
        <>
          <div className="card">
            <div className="fld"><label htmlFor="nome">Nome</label><input id="nome" autoComplete="name" maxLength={80} placeholder="Como podemos te chamar?" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="fld" style={{ margin: 0 }}><label htmlFor="zap">WhatsApp</label><input id="zap" inputMode="tel" autoComplete="tel" placeholder="(24) 99999-0000" value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} /></div>
          </div>
          <section className="sec">
            <h2>Resumo</h2>
            <div className="card list">
              {chosen.map((s) => <div className="row" key={s.id}><span className="grow">{s.name}</span><b>{brl(s.price_cents)}</b></div>)}
              <div className="row"><span className="grow">Barbeiro</span><b>{barber ? firstName(barbers.find((b) => b.id === barber)?.name ?? '') : 'Primeiro livre'}</b></div>
              <div className="row"><span className="grow">Quando</span><b>{time ? `${fmtDateLong(day)}, ${fmtTime(time, tz)}` : ''}</b></div>
            </div>
            <p className="note" style={{ marginTop: 10 }}>O pagamento é feito na barbearia.</p>
          </section>
        </>
      )}

      <div style={{ height: 84 }} />
      <div className="foot">
        <div>
          <div className="sum"><b>{brl(total)}</b>{dur} min{time && step >= 2 ? ` · ${fmtTime(time, tz)}` : ''}</div>
          <button className="pill" disabled={!okStep || busy} onClick={() => (step < 3 ? (setStep(step + 1), setErr(null), window.scrollTo(0, 0)) : confirm())}>
            {step < 3 ? 'Continuar' : busy ? 'Confirmando…' : 'Confirmar'}
          </button>
        </div>
      </div>
    </>
  )
}
