import { useState, useEffect, useRef } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { auth, db, googleProvider } from './firebase'
import { DEFAULT_CATEGORIES, ICONS, CHIP_LABELS, CHIP_COLORS, AVAILABLE_CHIPS } from './defaultData'
import './App.css'

const LS_KEY = 'maleta_v2'
let _nextId = 1000
function uid() { return ++_nextId }

function newItem(name) {
  return { id: uid(), name, chips: [{ key: 'listo', done: false }] }
}

function isItemDone(item) {
  return item.chips.every(c => c.done)
}

function calcUnits(days) {
  return days + Math.floor(days / 3)
}

const DEFAULT_STATE = {
  days: 7,
  categories: DEFAULT_CATEGORIES,
  calzoncillosPacked: 0,
  calcetinesPacked: 0,
  reservation: '',
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return null
}

export default function App() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()

  const [user, setUser] = useState(undefined)
  const [syncing, setSyncing] = useState(false)
  const [authError, setAuthError] = useState(null)

  const [editingReservation, setEditingReservation] = useState(false)
  const reservationRef = useRef(null)

  const [days, setDays] = useState(DEFAULT_STATE.days)
  const [categories, setCategories] = useState(DEFAULT_STATE.categories)
  const [calzoncillosPacked, setCalzoncillosPacked] = useState(0)
  const [calcetinesPacked, setCalcetinesPacked] = useState(0)
  const [reservation, setReservation] = useState('')
  const [dataReady, setDataReady] = useState(false)

  const [editingItem, setEditingItem] = useState(null)
  const [addingTo, setAddingTo] = useState(null)
  const [newItemName, setNewItemName] = useState('')
  const [newCatName, setNewCatName] = useState('')
  const [showAddCat, setShowAddCat] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [chipSheet, setChipSheet] = useState(null)

  const editRef = useRef(null)
  const addRef = useRef(null)
  const saveTimeoutRef = useRef(null)
  const firestoreUnsubRef = useRef(null)

  useEffect(() => {
    if (editingItem && editRef.current) editRef.current.focus()
  }, [editingItem])

  useEffect(() => {
    if (addingTo !== null && addRef.current) addRef.current.focus()
  }, [addingTo])

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, u => {
      setUser(u)
      if (!u) {
        if (firestoreUnsubRef.current) { firestoreUnsubRef.current(); firestoreUnsubRef.current = null }
        const local = loadLocal()
        const s = local ?? DEFAULT_STATE
        setDays(s.days)
        setCategories(s.categories)
        setCalzoncillosPacked(s.calzoncillosPacked ?? 0)
        setCalcetinesPacked(s.calcetinesPacked ?? 0)
        setReservation(s.reservation ?? '')
        setDataReady(true)
      }
    })
    return unsub
  }, [])

  useEffect(() => {
    if (!user) return
    setSyncing(true)
    const ref = doc(db, 'users', user.uid)
    const unsub = onSnapshot(ref, snap => {
      if (snap.exists()) {
        const d = snap.data()
        setDays(d.days ?? 7)
        setCategories(d.categories ?? DEFAULT_CATEGORIES)
        setCalzoncillosPacked(d.calzoncillosPacked ?? 0)
        setCalcetinesPacked(d.calcetinesPacked ?? 0)
        setReservation(d.reservation ?? '')
      } else {
        const local = loadLocal()
        const s = local ?? DEFAULT_STATE
        setDoc(ref, s)
      }
      setDataReady(true)
      setSyncing(false)
    })
    firestoreUnsubRef.current = unsub
    return () => { unsub(); firestoreUnsubRef.current = null }
  }, [user])

  function saveState(state) {
    localStorage.setItem(LS_KEY, JSON.stringify(state))
    if (!user) return
    clearTimeout(saveTimeoutRef.current)
    saveTimeoutRef.current = setTimeout(() => {
      setDoc(doc(db, 'users', user.uid), state).catch(() => {})
    }, 800)
  }

  function updateState(patch) {
    const next = {
      days,
      categories,
      calzoncillosPacked,
      calcetinesPacked,
      reservation,
      ...patch,
    }
    if ('days' in patch) setDays(patch.days)
    if ('categories' in patch) setCategories(patch.categories)
    if ('calzoncillosPacked' in patch) setCalzoncillosPacked(patch.calzoncillosPacked)
    if ('calcetinesPacked' in patch) setCalcetinesPacked(patch.calcetinesPacked)
    if ('reservation' in patch) setReservation(patch.reservation)
    saveState(next)
  }

  async function handleLogin() {
    setAuthError(null)
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (e) {
      setAuthError('No se pudo iniciar sesión. Intenta de nuevo.')
    }
  }

  function handleLogout() {
    signOut(auth)
    setDataReady(false)
  }

  function toggleChip(catId, itemId, chipKey) {
    const next = categories.map(c =>
      c.id !== catId ? c : {
        ...c,
        items: c.items.map(i =>
          i.id !== itemId ? i : {
            ...i,
            chips: i.chips.map(ch => ch.key === chipKey ? { ...ch, done: !ch.done } : ch),
          }
        ),
      }
    )
    updateState({ categories: next })
  }

  function deleteItem(catId, itemId) {
    const next = categories.map(c =>
      c.id === catId ? { ...c, items: c.items.filter(i => i.id !== itemId) } : c
    )
    updateState({ categories: next })
  }

  function renameItem(catId, itemId, name) {
    const next = categories.map(c =>
      c.id === catId
        ? { ...c, items: c.items.map(i => i.id === itemId ? { ...i, name } : i) }
        : c
    )
    updateState({ categories: next })
  }

  function addItem(catId) {
    const name = newItemName.trim()
    if (!name) { setAddingTo(null); return }
    const next = categories.map(c =>
      c.id === catId ? { ...c, items: [...c.items, newItem(name)] } : c
    )
    updateState({ categories: next })
    setNewItemName('')
    setAddingTo(null)
  }

  function deleteCategory(catId) {
    updateState({ categories: categories.filter(c => c.id !== catId) })
  }

  function addCategory() {
    const name = newCatName.trim()
    if (!name) { setShowAddCat(false); return }
    updateState({ categories: [...categories, { id: 'cat_' + uid(), name, calculated: false, items: [] }] })
    setNewCatName('')
    setShowAddCat(false)
  }

  function toggleItemChipConfig(catId, itemId, chipKey) {
    const next = categories.map(c =>
      c.id !== catId ? c : {
        ...c,
        items: c.items.map(i => {
          if (i.id !== itemId) return i
          const has = i.chips.some(ch => ch.key === chipKey)
          let chips
          if (has) {
            chips = i.chips.filter(ch => ch.key !== chipKey)
          } else {
            const listo = i.chips.find(ch => ch.key === 'listo')
            const rest = i.chips.filter(ch => ch.key !== 'listo')
            chips = [...rest, { key: chipKey, done: false }, listo]
          }
          return { ...i, chips }
        }),
      }
    )
    updateState({ categories: next })
  }

  function reset() {
    const next = categories.map(c => ({
      ...c,
      items: c.items.map(i => ({ ...i, chips: i.chips.map(ch => ({ ...ch, done: false })) })),
    }))
    updateState({ categories: next, calzoncillosPacked: 0, calcetinesPacked: 0 })
    setConfirmReset(false)
  }

  function restoreDefaults() {
    updateState({ categories: DEFAULT_CATEGORIES, days: 7, calzoncillosPacked: 0, calcetinesPacked: 0 })
    setConfirmReset(false)
  }

  const units = calcUnits(days)
  const regularItems = categories.flatMap(c => c.calculated ? [] : c.items)
  const totalItems = regularItems.length + units * 2
  const packedItems = regularItems.filter(isItemDone).length + calzoncillosPacked + calcetinesPacked
  const progress = totalItems === 0 ? 0 : Math.round((packedItems / totalItems) * 100)

  const chipSheetData = chipSheet
    ? categories.flatMap(c => c.items).find(i => i.id === chipSheet.itemId)
    : null

  if (user === undefined) {
    return <div className="app loading"><span>Cargando...</span></div>
  }

  if (!user) {
    return (
      <div className="app login-screen">
        <div className="login-box">
          <div className="login-icon">✈️</div>
          <h1>Maleta</h1>
          <p>Inicia sesión para sincronizar tu lista entre todos tus dispositivos.</p>
          {authError && <p className="auth-error">{authError}</p>}
          <button className="btn-google" onClick={handleLogin}>
            <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
              <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" fill="#4285F4"/>
              <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" fill="#34A853"/>
              <path d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707s.102-1.167.282-1.707V4.961H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.039l3.007-2.332z" fill="#FBBC05"/>
              <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z" fill="#EA4335"/>
            </svg>
            Continuar con Google
          </button>
        </div>
      </div>
    )
  }

  if (!dataReady) {
    return <div className="app loading"><span>Sincronizando...</span></div>
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-top">
          <h1>✈️ Maleta</h1>
          <div className="header-right">
            {syncing && <span className="sync-dot" title="Sincronizando..." />}
            <img
              src={user.photoURL}
              alt={user.displayName}
              className="user-avatar"
              onClick={handleLogout}
              title="Cerrar sesión"
            />
            <button className="btn-reset-icon" onClick={() => setConfirmReset(true)}>↺</button>
          </div>
        </div>

        <div className="days-row">
          <label>Días de viaje</label>
          <div className="days-control">
            <button onClick={() => updateState({ days: Math.max(1, days - 1) })}>−</button>
            <span className="days-num">{days}</span>
            <button onClick={() => updateState({ days: days + 1 })}>+</button>
          </div>
        </div>

        <div className="reservation-row" onClick={() => { setEditingReservation(true); setTimeout(() => reservationRef.current?.focus(), 50) }}>
          <span className="reservation-label">✈ Reserva</span>
          {editingReservation ? (
            <input
              ref={reservationRef}
              className="reservation-input"
              value={reservation}
              placeholder="Ej: ABC123"
              onChange={e => updateState({ reservation: e.target.value.toUpperCase() })}
              onBlur={() => setEditingReservation(false)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') e.target.blur() }}
            />
          ) : (
            <span className={`reservation-value${!reservation ? ' reservation-empty' : ''}`}>
              {reservation || 'Agregar número de reserva'}
            </span>
          )}
        </div>

        <div className="progress-bar-wrap">
          <div className="progress-bar" style={{ width: `${progress}%` }} />
        </div>
        <div className="progress-label">{packedItems} / {totalItems} listos &mdash; {progress}%</div>
      </header>

      <main className="app-body">
        {categories.map(cat => (
          <section key={cat.id} className="category">
            <div className="cat-header">
              <span className="cat-icon">{ICONS[cat.id] ?? '📦'}</span>
              <h2>{cat.name}</h2>
              <button className="btn-icon btn-danger" onClick={() => deleteCategory(cat.id)}>✕</button>
            </div>

            {cat.calculated ? (
              <div className="calculated-row">
                <span className="calc-info">
                  {days} días + {Math.floor(days / 3)} extra = <strong>{units}</strong>
                </span>
                <div className="counter">
                  <button onClick={() =>
                    cat.id === 'calzoncillos'
                      ? updateState({ calzoncillosPacked: Math.max(0, calzoncillosPacked - 1) })
                      : updateState({ calcetinesPacked: Math.max(0, calcetinesPacked - 1) })
                  }>−</button>
                  <span className={
                    (cat.id === 'calzoncillos' ? calzoncillosPacked : calcetinesPacked) >= units
                      ? 'counter-num done' : 'counter-num'
                  }>
                    {cat.id === 'calzoncillos' ? calzoncillosPacked : calcetinesPacked} / {units}
                  </span>
                  <button onClick={() =>
                    cat.id === 'calzoncillos'
                      ? updateState({ calzoncillosPacked: Math.min(units, calzoncillosPacked + 1) })
                      : updateState({ calcetinesPacked: Math.min(units, calcetinesPacked + 1) })
                  }>+</button>
                </div>
              </div>
            ) : (
              <>
                <ul className="items-list">
                  {cat.items.map(item => {
                    const done = isItemDone(item)
                    return (
                      <li key={item.id} className={done ? 'item done' : 'item'}>
                        <div className="item-main">
                          {editingItem === item.id ? (
                            <input
                              ref={editRef}
                              className="item-edit-input"
                              defaultValue={item.name}
                              onBlur={e => { renameItem(cat.id, item.id, e.target.value || item.name); setEditingItem(null) }}
                              onKeyDown={e => {
                                if (e.key === 'Enter') e.target.blur()
                                if (e.key === 'Escape') setEditingItem(null)
                              }}
                            />
                          ) : (
                            <span className="item-name" onDoubleClick={() => setEditingItem(item.id)}>
                              {item.name}
                            </span>
                          )}
                          <div className="item-actions">
                            <button
                              className="btn-icon btn-config"
                              onClick={() => setChipSheet({ itemId: item.id, catId: cat.id })}
                            >⚙</button>
                            <button className="btn-icon btn-danger" onClick={() => deleteItem(cat.id, item.id)}>✕</button>
                          </div>
                        </div>
                        <div className="chips-row">
                          {item.chips.map(chip => (
                            <button
                              key={chip.key}
                              className={`chip${chip.done ? ' chip-done' : ''}`}
                              style={chip.done
                                ? { background: CHIP_COLORS[chip.key], borderColor: CHIP_COLORS[chip.key] }
                                : { borderColor: CHIP_COLORS[chip.key], color: CHIP_COLORS[chip.key] }}
                              onClick={() => toggleChip(cat.id, item.id, chip.key)}
                            >
                              {chip.done ? '✓ ' : ''}{CHIP_LABELS[chip.key]}
                            </button>
                          ))}
                        </div>
                      </li>
                    )
                  })}
                </ul>

                {addingTo === cat.id ? (
                  <div className="add-item-row">
                    <input
                      ref={addRef}
                      className="add-input"
                      placeholder="Nombre del artículo..."
                      value={newItemName}
                      onChange={e => setNewItemName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') addItem(cat.id)
                        if (e.key === 'Escape') { setAddingTo(null); setNewItemName('') }
                      }}
                    />
                    <button className="btn-sm" onClick={() => addItem(cat.id)}>✓</button>
                    <button className="btn-sm btn-danger" onClick={() => { setAddingTo(null); setNewItemName('') }}>✕</button>
                  </div>
                ) : (
                  <button className="btn-add-item" onClick={() => setAddingTo(cat.id)}>+ Agregar artículo</button>
                )}
              </>
            )}
          </section>
        ))}

        {showAddCat ? (
          <div className="add-cat-row">
            <input
              className="add-input"
              placeholder="Nombre de la categoría..."
              value={newCatName}
              autoFocus
              onChange={e => setNewCatName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') addCategory()
                if (e.key === 'Escape') { setShowAddCat(false); setNewCatName('') }
              }}
            />
            <button className="btn-sm" onClick={addCategory}>✓</button>
            <button className="btn-sm btn-danger" onClick={() => { setShowAddCat(false); setNewCatName('') }}>✕</button>
          </div>
        ) : (
          <button className="btn-add-cat" onClick={() => setShowAddCat(true)}>+ Nueva categoría</button>
        )}
      </main>

      {chipSheet && chipSheetData && (
        <div className="modal-overlay" onClick={() => setChipSheet(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>{chipSheetData.name}</h3>
            <p className="modal-sub">Pasos antes de "listo"</p>
            {AVAILABLE_CHIPS.map(key => {
              const active = chipSheetData.chips.some(ch => ch.key === key)
              return (
                <button
                  key={key}
                  className={`btn-full chip-toggle${active ? ' active' : ''}`}
                  style={active ? { borderColor: CHIP_COLORS[key], color: CHIP_COLORS[key] } : {}}
                  onClick={() => toggleItemChipConfig(chipSheet.catId, chipSheet.itemId, key)}
                >
                  {active ? '✓ ' : '+ '}{CHIP_LABELS[key]}
                </button>
              )
            })}
            <button className="btn-full btn-ghost" onClick={() => setChipSheet(null)}>Cerrar</button>
          </div>
        </div>
      )}

      {confirmReset && (
        <div className="modal-overlay" onClick={() => setConfirmReset(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>¿Qué quieres hacer?</h3>
            <button className="btn-full" onClick={reset}>↺ Desmarcar todo</button>
            <button className="btn-full btn-danger" onClick={restoreDefaults}>🗑 Restaurar lista original</button>
            <button className="btn-full btn-ghost" onClick={() => setConfirmReset(false)}>Cancelar</button>
          </div>
        </div>
      )}

      {needRefresh && (
        <div className="update-banner">
          <span>Nueva versión disponible</span>
          <button onClick={() => updateServiceWorker(true)}>Actualizar</button>
        </div>
      )}
    </div>
  )
}
