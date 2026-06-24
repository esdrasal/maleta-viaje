import { useState, useEffect, useRef } from 'react'
import { DEFAULT_CATEGORIES, ICONS } from './defaultData'
import './App.css'

const STORAGE_KEY = 'maleta_v1'
let _nextId = 1000

function uid() {
  return ++_nextId
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return null
}

function save(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

function calcUnits(days) {
  return days + Math.floor(days / 3)
}

export default function App() {
  const [days, setDays] = useState(() => load()?.days ?? 7)
  const [categories, setCategories] = useState(() => load()?.categories ?? DEFAULT_CATEGORIES)
  const [calzoncillosPacked, setCalzoncillosPacked] = useState(() => load()?.calzoncillosPacked ?? 0)
  const [calcetinesPacked, setCalcetinesPacked] = useState(() => load()?.calcetinesPacked ?? 0)
  const [editingItem, setEditingItem] = useState(null)
  const [addingTo, setAddingTo] = useState(null)
  const [newItemName, setNewItemName] = useState('')
  const [newCatName, setNewCatName] = useState('')
  const [showAddCat, setShowAddCat] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const editRef = useRef(null)
  const addRef = useRef(null)

  const units = calcUnits(days)

  useEffect(() => {
    save({ days, categories, calzoncillosPacked, calcetinesPacked })
  }, [days, categories, calzoncillosPacked, calcetinesPacked])

  useEffect(() => {
    if (editingItem && editRef.current) editRef.current.focus()
  }, [editingItem])

  useEffect(() => {
    if (addingTo !== null && addRef.current) addRef.current.focus()
  }, [addingTo])

  function toggleItem(catId, itemId) {
    setCategories(cats =>
      cats.map(c =>
        c.id === catId
          ? { ...c, items: c.items.map(i => i.id === itemId ? { ...i, packed: !i.packed } : i) }
          : c
      )
    )
  }

  function deleteItem(catId, itemId) {
    setCategories(cats =>
      cats.map(c =>
        c.id === catId ? { ...c, items: c.items.filter(i => i.id !== itemId) } : c
      )
    )
  }

  function renameItem(catId, itemId, name) {
    setCategories(cats =>
      cats.map(c =>
        c.id === catId
          ? { ...c, items: c.items.map(i => i.id === itemId ? { ...i, name } : i) }
          : c
      )
    )
  }

  function addItem(catId) {
    const name = newItemName.trim()
    if (!name) { setAddingTo(null); return }
    setCategories(cats =>
      cats.map(c =>
        c.id === catId ? { ...c, items: [...c.items, { id: uid(), name, packed: false }] } : c
      )
    )
    setNewItemName('')
    setAddingTo(null)
  }

  function deleteCategory(catId) {
    setCategories(cats => cats.filter(c => c.id !== catId))
  }

  function addCategory() {
    const name = newCatName.trim()
    if (!name) { setShowAddCat(false); return }
    const newId = 'cat_' + uid()
    setCategories(cats => [...cats, { id: newId, name, calculated: false, items: [] }])
    setNewCatName('')
    setShowAddCat(false)
  }

  function reset() {
    setCategories(cats => cats.map(c => ({ ...c, items: c.items.map(i => ({ ...i, packed: false })) })))
    setCalzoncillosPacked(0)
    setCalcetinesPacked(0)
    setConfirmReset(false)
  }

  function restoreDefaults() {
    setCategories(DEFAULT_CATEGORIES)
    setDays(7)
    setCalzoncillosPacked(0)
    setCalcetinesPacked(0)
    setConfirmReset(false)
  }

  const regularItems = categories.flatMap(c => c.calculated ? [] : c.items)
  const totalItems = regularItems.length + units * 2
  const packedItems = regularItems.filter(i => i.packed).length + calzoncillosPacked + calcetinesPacked
  const progress = totalItems === 0 ? 0 : Math.round((packedItems / totalItems) * 100)

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-top">
          <h1>✈️ Maleta</h1>
          <button className="btn-reset-icon" onClick={() => setConfirmReset(true)} title="Opciones de reset">↺</button>
        </div>

        <div className="days-row">
          <label>Días de viaje</label>
          <div className="days-control">
            <button onClick={() => setDays(d => Math.max(1, d - 1))}>−</button>
            <span className="days-num">{days}</span>
            <button onClick={() => setDays(d => d + 1)}>+</button>
          </div>
        </div>

        <div className="progress-bar-wrap">
          <div className="progress-bar" style={{ width: `${progress}%` }} />
        </div>
        <div className="progress-label">{packedItems} / {totalItems} empacados &mdash; {progress}%</div>
      </header>

      <main className="app-body">
        {categories.map(cat => (
          <section key={cat.id} className="category">
            <div className="cat-header">
              <span className="cat-icon">{ICONS[cat.id] ?? '📦'}</span>
              <h2>{cat.name}</h2>
              <button
                className="btn-icon btn-danger"
                onClick={() => deleteCategory(cat.id)}
                title="Eliminar categoría"
              >✕</button>
            </div>

            {cat.calculated ? (
              <div className="calculated-row">
                <span className="calc-info">
                  {days} días + {Math.floor(days / 3)} extra = <strong>{units}</strong>
                </span>
                <div className="counter">
                  <button
                    onClick={() => cat.id === 'calzoncillos'
                      ? setCalzoncillosPacked(p => Math.max(0, p - 1))
                      : setCalcetinesPacked(p => Math.max(0, p - 1))}
                  >−</button>
                  <span className={
                    (cat.id === 'calzoncillos' ? calzoncillosPacked : calcetinesPacked) >= units
                      ? 'counter-num done' : 'counter-num'
                  }>
                    {cat.id === 'calzoncillos' ? calzoncillosPacked : calcetinesPacked} / {units}
                  </span>
                  <button
                    onClick={() => cat.id === 'calzoncillos'
                      ? setCalzoncillosPacked(p => Math.min(units, p + 1))
                      : setCalcetinesPacked(p => Math.min(units, p + 1))}
                  >+</button>
                </div>
              </div>
            ) : (
              <>
                <ul className="items-list">
                  {cat.items.map(item => (
                    <li key={item.id} className={item.packed ? 'item packed' : 'item'}>
                      <label className="item-label">
                        <input
                          type="checkbox"
                          checked={item.packed}
                          onChange={() => toggleItem(cat.id, item.id)}
                        />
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
                          <span
                            className="item-name"
                            onDoubleClick={() => setEditingItem(item.id)}
                          >{item.name}</span>
                        )}
                      </label>
                      <button
                        className="btn-icon btn-danger"
                        onClick={() => deleteItem(cat.id, item.id)}
                      >✕</button>
                    </li>
                  ))}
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
    </div>
  )
}
