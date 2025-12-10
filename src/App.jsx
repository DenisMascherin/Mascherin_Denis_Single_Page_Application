"use client"

import { useState, useEffect } from "react"
import "./App.css"

const API_URL = "http://localhost:8000"

function App() {
  const [orders, setOrders] = useState([])
  const [dishes, setDishes] = useState([])
  const [tables, setTables] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [showNewOrder, setShowNewOrder] = useState(false)
  const [newOrder, setNewOrder] = useState({ tableId: "", dishes: [] })

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 5000)
    return () => clearInterval(interval)
  }, [])

  const loadData = async () => {
    try {
      const [ordersRes, dishesRes, tablesRes] = await Promise.all([
        fetch(`${API_URL}/orders`, { mode: "cors" }),
        fetch(`${API_URL}/dishes`, { mode: "cors" }),
        fetch(`${API_URL}/tables`, { mode: "cors" }),
      ])

      if (!ordersRes.ok || !dishesRes.ok || !tablesRes.ok) {
        throw new Error("Errore nel caricamento dei dati.")
      }

      const ordersData = await ordersRes.json()
      const dishesData = await dishesRes.json()
      const tablesData = await tablesRes.json()

      const ordersWithDetails = await Promise.all(
        ordersData.map(async (order) => {
          const detailRes = await fetch(`${API_URL}/orders/${order.id}`, { mode: "cors" })
          return await detailRes.json()
        }),
      )

      setOrders(ordersWithDetails)
      setDishes(dishesData)
      setTables(tablesData)
      setLoading(false)
    } catch (error) {
      // Questo è il blocco che intercetta il "Failed to Fetch" se il server è giù
      alert("Impossibile connettersi al backend. Verifica che sia attivo su http://localhost:8000")
      setLoading(false)
    }
  }

  const calculateTotal = (orderDishes) => {
    if (!orderDishes || orderDishes.length === 0) {
      return 0
    }

    const total = orderDishes.reduce((sum, orderDish) => {
      const dish = dishes.find((d) => d.id === orderDish.id)
      if (dish) {
        return sum + dish.prezzo * orderDish.qty
      }
      return sum
    }, 0)

    return total
  }

  const deleteOrder = async (orderId) => {
    if (!window.confirm("Sei sicuro di voler chiudere questo conto?")) return

    try {
      const response = await fetch(`${API_URL}/orders/${orderId}`, {
        method: "DELETE",
        mode: "cors",
      })

      if (response.status === 204 || response.ok) {
        setSelectedOrder(null)
        await loadData()
      } else {
        const errorText = await response.text()
        throw new Error(`Errore ${response.status}: ${errorText}`)
      }
    } catch (error) {
      alert("Errore durante la chiusura del conto. Verifica la connessione al backend.")
    }
  }

  const createOrder = async () => {
    if (!newOrder.tableId) {
      alert("Seleziona un tavolo")
      return
    }
    
    const dishesToSend = newOrder.dishes.filter(d => d.qty > 0);

    if (dishesToSend.length === 0) {
      alert("Aggiungi almeno un piatto")
      return
    }

    try {
      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "application/json" },
        // newOrder contiene tableId come stringa e dishes come array {id, qty} (CORRETTO)
        body: JSON.stringify({...newOrder, dishes: dishesToSend}),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Errore ${response.status}: ${errorText}`)
      }

      setShowNewOrder(false)
      setNewOrder({ tableId: "", dishes: [] })
      await loadData()
    } catch (error) {
      alert("Errore durante la creazione dell'ordine: " + error.message)
    }
  }

  const updateOrder = async (orderId, updatedDishes) => {
    try {
      const dishesToSend = updatedDishes.filter(d => d.qty > 0);
      
      if (dishesToSend.length === 0 && !window.confirm("Stai rimuovendo tutti i piatti. Vuoi eliminare l'ordine invece di aggiornarlo come vuoto?")) {
        setSelectedOrder(null);
        return;
      }

      const payload = { dishes: dishesToSend } 

      const response = await fetch(`${API_URL}/orders/${orderId}`, {
        method: "PUT",
        mode: "cors",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Errore ${response.status}: ${errorText}`)
      }

      setSelectedOrder(null)
      await loadData()
    } catch (error) {
      alert("Errore durante l'aggiornamento dell'ordine: " + error.message)
    }
  }

  const addDishToNewOrder = (dishId) => {
    const existingDish = newOrder.dishes.find((d) => d.id === dishId)
    if (existingDish) {
      setNewOrder({
        ...newOrder,
        dishes: newOrder.dishes.map((d) => (d.id === dishId ? { ...d, qty: d.qty + 1 } : d)),
      })
    } else {
      setNewOrder({
        ...newOrder,
        dishes: [...newOrder.dishes, { id: dishId, qty: 1 }],
      })
    }
  }

  const removeDishFromNewOrder = (dishId) => {
    setNewOrder({
      ...newOrder,
      dishes: newOrder.dishes.filter((d) => d.id !== dishId),
    })
  }

  const getTableName = (tableId) => {
    // tableId è una stringa qui, ma gli ID delle tabelle nel DB sono numeri.
    // Dobbiamo convertire tableId a numero per trovare il nome:
    const tableIdNumber = parseInt(tableId, 10);
    const table = tables.find((t) => t.id === tableIdNumber) // Corretto il confronto con il numero
    return table ? table.nome : `ID: ${tableId}`
  }

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Caricamento dati...</p>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <h1>Gestione Ordini</h1>
          <button className="btn btn-primary" onClick={() => setShowNewOrder(true)}>
            + NUOVO ORDINE
          </button>
        </div>
      </header>

      <main className="main-content">
        <div className="orders-grid">
          {orders.length === 0 ? (
            <div className="empty-state">
              <p>Nessun ordine attivo al momento.</p>
              <button className="btn btn-primary" onClick={() => setShowNewOrder(true)}>
                CREA IL PRIMO ORDINE
              </button>
            </div>
          ) : (
            orders.map((order) => {
              const total = calculateTotal(order.dishes)

              return (
                <div key={order.id} className="order-card">
                  <div className="order-header">
                    <h3>Tavolo {getTableName(order.tableId)}</h3>
                    <span className="order-id">ORDINE #{order.id.slice(0, 8).toUpperCase()}</span>
                  </div>

                  <div className="order-dishes">
                    <h4>DETTAGLI PIATTI</h4>
                    {order.dishes && order.dishes.length > 0 ? (
                      <ul className="dishes-list">
                        {order.dishes.map((orderDish, idx) => {
                          const dish = dishes.find((d) => d.id === orderDish.id)
                          if (!dish) return null

                          return (
                            <li key={idx} className="dish-item">
                              <div className="dish-info">
                                <span className="dish-name">{dish.nome}</span>
                                <span className="dish-qty">x{orderDish.qty}</span>
                              </div>
                              <div className="dish-prices">
                                <span className="dish-unit-price">€{dish.prezzo.toFixed(2)}</span>
                                <span className="dish-total-price">€{(dish.prezzo * orderDish.qty).toFixed(2)}</span>
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    ) : (
                      <p className="no-dishes">Nessun piatto ordinato</p>
                    )}
                  </div>

                  <div className="order-footer">
                    <div className="order-total">
                      <span>TOTALE:</span>
                      <span className="total-amount">€{total.toFixed(2)}</span>
                    </div>
                    <div className="order-actions">
                      <button className="btn btn-secondary btn-small" onClick={() => setSelectedOrder(order)}>
                        Modifica
                      </button>
                      <button className="btn btn-danger btn-small" onClick={() => deleteOrder(order.id)}>
                        Chiudi Conto
                      </button>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {orders.length > 0 && (
          <div className="grand-total-container">
            <div className="grand-total-card">
              <span className="grand-total-label">TOTALE GENERALE ATTUALE:</span>
              <span className="grand-total-amount">
                €{orders.reduce((sum, order) => sum + calculateTotal(order.dishes), 0).toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </main>

      {showNewOrder && (
        <div className="modal-overlay" onClick={() => setShowNewOrder(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>NUOVO ORDINE</h2>
              <button className="close-btn" onClick={() => setShowNewOrder(false)}>
                ×
              </button>
            </div>

            <div className="modal-content">
              <div className="form-group">
                <label>SELEZIONA TAVOLO:</label>
                <select
                  value={newOrder.tableId}
                  onChange={(e) => setNewOrder({ ...newOrder, tableId: e.target.value })}
                  className="select-input"
                >
                  <option value="">-- Scegli un tavolo --</option>
                  {tables.map((table) => (
                    <option key={table.id} value={String(table.id)}>
                      {table.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>PIATTI SELEZIONATI:</label>
                {newOrder.dishes.length > 0 ? (
                  <ul className="selected-dishes">
                    {newOrder.dishes.map((orderDish) => {
                      const dish = dishes.find((d) => d.id === orderDish.id)
                      return (
                        <li key={orderDish.id} className="selected-dish-item">
                          <span>
                            {dish?.nome} x{orderDish.qty}
                          </span>
                          <button
                            className="btn btn-small btn-danger"
                            onClick={() => removeDishFromNewOrder(orderDish.id)}
                          >
                            Rimuovi
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="empty-selection">Nessun piatto selezionato nell'ordine.</p>
                )}
              </div>

              <div className="form-group">
                <label>MENU (AGGIUNGI PIATTI):</label>
                <div className="dishes-grid">
                  {dishes.map((dish) => (
                    <div key={dish.id} className="dish-card">
                      <div className="dish-card-header">
                        <h4>{dish.nome}</h4>
                        <span className="dish-price">€{dish.prezzo.toFixed(2)}</span>
                      </div>
                      <p className="dish-description">{dish.descrizione}</p>
                      <div className="dish-card-footer">
                        <span className="dish-category">{dish.categoria}</span>
                        <button className="btn btn-small btn-primary" onClick={() => addDishToNewOrder(dish.id)}>
                          + AGGIUNGI
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <div className="order-total">
                  <span>TOTALE:</span>
                  <span className="total-amount">€{calculateTotal(newOrder.dishes).toFixed(2)}</span>
              </div>
              <button className="btn btn-secondary" onClick={() => setShowNewOrder(false)}>
                ANNULLA
              </button>
              <button className="btn btn-primary" onClick={createOrder}>
                CREA ORDINE
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>MODIFICA ORDINE - TAVOLO {getTableName(selectedOrder.tableId)}</h2>
              <button className="close-btn" onClick={() => setSelectedOrder(null)}>
                ×
              </button>
            </div>

            <div className="modal-content">
              <EditOrderForm
                order={selectedOrder}
                dishes={dishes}
                calculateTotal={calculateTotal}
                onSave={(updatedDishes) => updateOrder(selectedOrder.id, updatedDishes)}
                onCancel={() => setSelectedOrder(null)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function EditOrderForm({ order, dishes, calculateTotal, onSave, onCancel }) {
  const [editedDishes, setEditedDishes] = useState([...order.dishes])

  const updateQuantity = (dishId, newQty) => {
    if (newQty <= 0) {
      setEditedDishes(editedDishes.filter((d) => d.id !== dishId))
    } else {
      setEditedDishes(editedDishes.map((d) => (d.id === dishId ? { ...d, qty: newQty } : d)))
    }
  }

  const addDish = (dishId) => {
    const existingDish = editedDishes.find((d) => d.id === dishId)
    if (existingDish) {
      updateQuantity(dishId, existingDish.qty + 1)
    } else {
      setEditedDishes([...editedDishes, { id: dishId, qty: 1 }])
    }
  }

  const currentTotal = calculateTotal(editedDishes);

  return (
    <>
      <div className="form-group">
        <label>PIATTI NELL'ORDINE:</label>
        {editedDishes.length > 0 ? (
          <ul className="edit-dishes-list">
            {editedDishes.map((orderDish) => {
              const dish = dishes.find((d) => d.id === orderDish.id)
              if (!dish) return null

              return (
                <li key={orderDish.id} className="edit-dish-item">
                  <span className="dish-name">{dish.nome}</span>
                  <div className="quantity-controls">
                    <button 
                        className="btn btn-small btn-secondary" 
                        onClick={() => updateQuantity(orderDish.id, orderDish.qty - 1)}
                        title={orderDish.qty === 1 ? "Clicca per rimuovere" : "Rimuovi 1"}
                    >
                      -
                    </button>
                    <span className="quantity">{orderDish.qty}</span>
                    <button 
                        className="btn btn-small btn-primary" 
                        onClick={() => updateQuantity(orderDish.id, orderDish.qty + 1)}
                    >
                      +
                    </button>
                  </div>
                  <span className="dish-subtotal">€{(dish.prezzo * orderDish.qty).toFixed(2)}</span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="empty-selection">Nessun piatto nell'ordine</p>
        )}
      </div>

      <div className="form-group">
        <label>AGGIUNGI ALTRI PIATTI DAL MENU:</label>
        <div className="dishes-grid">
          {dishes.map((dish) => (
            <div key={dish.id} className="dish-card">
              <div className="dish-card-header">
                <h4>{dish.nome}</h4>
                <span className="dish-price">€{dish.prezzo.toFixed(2)}</span>
              </div>
              <p className="dish-description">{dish.descrizione}</p>
              <div className="dish-card-footer">
                <span className="dish-category">{dish.categoria}</span>
                <button className="btn btn-small btn-primary" onClick={() => addDish(dish.id)}>
                  + AGGIUNGI
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="modal-footer">
        <div className="order-total">
            <span>TOTALE CORRENTE:</span>
            <span className="total-amount">€{currentTotal.toFixed(2)}</span>
        </div>
        <button className="btn btn-secondary" onClick={onCancel}>
          ANNULLA
        </button>
        <button className="btn btn-primary" onClick={() => onSave(editedDishes)}>
          SALVA MODIFICHE
        </button>
      </div>
    </>
  )
}

export default App