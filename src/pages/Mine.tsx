import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useShopData, Spinner } from '../shop'
import { supabase, getTokens, type MyAppointment } from '../lib/supabase'
import { brl, firstName } from '../lib/format'
import { dateOfISO, dayOfMonth, fmtDateLong, fmtTime, MONTHS } from '../lib/time'
import { errorMessage } from '../lib/errors'

const LABEL = { booked: ['Confirmado', 'ok'], completed: ['Concluído', ''], canceled: ['Cancelado', 'bad'], no_show: ['Não compareceu', 'bad'] } as const

export default function Mine() {
  const { shop } = useShopData()
  const tz = shop.timezone
  const [list, setList] = useState<MyAppointment[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)

  const load = useCallback(async () => {
    const tokens = getTokens()
    if (!tokens.length) return setList([])
    const { data, error } = await supabase.rpc('get_public_appointments', { p_tokens: tokens })
    if (error) { setErr(errorMessage(error)); setList([]); return }
    setList((data as MyAppointment[]).filter((a) => a.shop_slug === shop.slug))
  }, [shop.slug])
  useEffect(() => { load() }, [load])

  async function cancel(token: string) {
    const { data, error } = await supabase.rpc('cancel_public_appointment', { p_token: token })
    setConfirming(null)
    if (error) return setErr(errorMessage(error))
    if (!data) setErr('Esse horário não pode mais ser cancelado pelo link. Fale com a barbearia.')
    load()
  }

  if (list === null) return <Spinner />
  const now = new Date().toISOString()
  const upcoming = list.filter((a) => a.status === 'booked' && a.ends_at > now)
  const past = list.filter((a) => !upcoming.includes(a)).reverse()

  return (
    <>
      <div className="hd"><h1>Meus horários</h1><p>Cancele sem precisar ligar. Os horários ficam salvos neste aparelho.</p></div>
      {err && <div className="err" role="alert">{err}</div>}
      {!upcoming.length ? (
        <div className="card empty"><p>Você não tem horários marcados.</p><Link className="pill" to={`/${shop.slug}/agendar`} style={{ width: 'auto' }}>Agendar agora</Link></div>
      ) : (
        <section className="sec" style={{ paddingTop: 4 }}>
          <h2>Próximos<span>{upcoming.length}</span></h2>
          {upcoming.map((a) => {
            const d = dateOfISO(a.starts_at, tz)
            return (
              <div className="card" key={a.token} style={{ marginBottom: 12 }}>
                <div className="apt">
                  <div className="dt"><small>{MONTHS[Number(d.slice(5, 7)) - 1].toUpperCase()}</small><b>{dayOfMonth(d)}</b></div>
                  <div className="grow"><b>{a.services}</b><small>{fmtDateLong(d)} às {fmtTime(a.starts_at, tz)} · {firstName(a.barber_name)}</small></div>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  <span className="tag ok">Confirmado</span><span className="tag">{brl(a.total_cents)}</span>
                </div>
                <div className="acts">
                  {confirming === a.token ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <button className="pill gh" onClick={() => setConfirming(null)}>Manter</button>
                      <button className="pill red" onClick={() => cancel(a.token)}>Sim, cancelar</button>
                    </div>
                  ) : (
                    <button className="pill red" onClick={() => setConfirming(a.token)}>Cancelar horário</button>
                  )}
                </div>
              </div>
            )
          })}
        </section>
      )}
      {past.length > 0 && (
        <section className="sec">
          <h2>Anteriores</h2>
          <div className="card list">
            {past.map((a) => {
              const [label, cls] = LABEL[a.status]
              return (
                <div className="row" key={a.token}>
                  <div className="grow"><b>{a.services}</b><small>{fmtDateLong(dateOfISO(a.starts_at, tz))} · {firstName(a.barber_name)}</small></div>
                  <span className={`tag ${cls}`}>{label}</span>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}
