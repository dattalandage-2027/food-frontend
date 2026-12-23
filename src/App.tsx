import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowRight, CalendarDays, Check, ChevronRight, Clock3, MapPin, Minus, Plus, Search, ShoppingBag, Star, UtensilsCrossed, X } from "lucide-react";
import { api } from "./api";
import type { CartItem, CheckoutDetails, ContactDetails, MenuItem, ReservationDetails, Restaurant } from "./types";

type Mode = "delivery" | "dineout";

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function App() {
  const [mode, setMode] = useState<Mode>("delivery");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [reservationFor, setReservationFor] = useState<Restaurant | null>(null);
  const [contact, setContact] = useState<ContactDetails>({ name: "", email: "" });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactMessage, setContactMessage] = useState("");

  useEffect(() => {
    setLoading(true);
    const load = mode === "delivery" ? api.restaurants : api.dineoutRestaurants;
    load().then(setRestaurants).catch((error) => setMessage(error.message)).finally(() => setLoading(false));
  }, [mode]);

  const filteredRestaurants = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return restaurants;
    return restaurants.filter((restaurant) => `${restaurant.name} ${restaurant.cuisine} ${restaurant.address}`.toLowerCase().includes(term));
  }, [query, restaurants]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  async function openMenu(restaurant: Restaurant) {
    setSelectedRestaurant(restaurant);
    setMenu([]);
    try {
      setMenu(await api.menu(restaurant.id));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load menu");
    }
  }

  function addItem(item: MenuItem) {
    setCart((current) => {
      const existing = current.find((candidate) => candidate.id === item.id);
      return existing
        ? current.map((candidate) => candidate.id === item.id ? { ...candidate, quantity: candidate.quantity + 1 } : candidate)
        : [...current, { ...item, quantity: 1 }];
    });
  }

  function changeQuantity(id: string, delta: number) {
    setCart((current) => current.map((item) => item.id === id ? { ...item, quantity: item.quantity + delta } : item).filter((item) => item.quantity > 0));
  }

  async function submitContact(event: FormEvent) {
    event.preventDefault();
    setContactSubmitting(true);
    setContactMessage("");
    try {
      await api.submitContact(contact);
      setContact({ name: "", email: "" });
      setContactMessage("Thanks! Your details were saved.");
    } catch (error) {
      setContactMessage(error instanceof Error ? error.message : "Could not save your details.");
    } finally {
      setContactSubmitting(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Plateful home"><span className="brand-mark"><UtensilsCrossed size={20} /></span>plateful<span>.</span></a>
        <nav aria-label="Main navigation"><a href="#restaurants">Restaurants</a><button className="nav-link" onClick={() => setMode("dineout")}>Dineout</button></nav>
        <button className="cart-button" onClick={() => cartCount ? setCheckoutOpen(true) : setMessage("Your cart is waiting for something delicious.")}>
          <ShoppingBag size={19} /><span>Cart</span>{cartCount > 0 && <b>{cartCount}</b>}
        </button>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">BENGALURU, WE'RE HUNGRY</p>
            <h1>Good food.<br /><em>Zero fuss.</em></h1>
            <p className="hero-subtitle">Discover neighbourhood favourites, order your comfort food, or book a table for tonight.</p>
            <div className="mode-switch" role="tablist" aria-label="Service mode">
              <button className={mode === "delivery" ? "active" : ""} onClick={() => setMode("delivery")}><ShoppingBag size={17} /> Delivery</button>
              <button className={mode === "dineout" ? "active" : ""} onClick={() => setMode("dineout")}><CalendarDays size={17} /> Dineout</button>
            </div>
            <label className="search-box"><MapPin size={20} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search food, restaurants or neighbourhoods" /><Search size={20} /></label>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-image" />
            <div className="floating-card rating-card"><span>People love it</span><strong><Star size={16} fill="currentColor" /> 4.8 average</strong></div>
            <div className="floating-card time-card"><Clock3 size={19} /><span><strong>Fast delivery</strong>at your door</span></div>
          </div>
        </section>

        <section className="trust-strip"><span>CURATED RESTAURANTS</span><span>•</span><span>LIVE ORDER TRACKING</span><span>•</span><span>SAFE & EASY CHECKOUT</span><span>•</span><span>REAL HUMAN SUPPORT</span></section>

        <section className="restaurants-section" id="restaurants">
          <div className="section-heading">
            <div><p className="eyebrow">{mode === "delivery" ? "HANDPICKED FOR YOU" : "TABLES WORTH BOOKING"}</p><h2>{mode === "delivery" ? "What's good nearby" : "Make a night of it"}</h2></div>
            <button className="text-button">Explore all <ArrowRight size={17} /></button>
          </div>
          {message && <div className="notice" role="status">{message}<button onClick={() => setMessage("")} aria-label="Dismiss"><X size={16} /></button></div>}
          {loading ? <div className="loading-grid">{[1, 2, 3, 4].map((item) => <div className="skeleton" key={item} />)}</div> : (
            <div className="restaurant-grid">
              {filteredRestaurants.map((restaurant) => (
                <article className="restaurant-card" key={restaurant.id}>
                  <div className="restaurant-image" style={{ backgroundImage: `url(${restaurant.image})` }}><span className="offer-badge">{restaurant.offer}</span></div>
                  <div className="restaurant-content">
                    <div className="restaurant-title"><h3>{restaurant.name}</h3><span><Star size={13} fill="currentColor" /> {restaurant.rating}</span></div>
                    <p>{restaurant.cuisine}</p><p className="meta"><Clock3 size={14} /> {restaurant.deliveryTime}<span />{currency.format(restaurant.priceForTwo)} for two</p>
                    <button className="card-action" onClick={() => mode === "delivery" ? openMenu(restaurant) : setReservationFor(restaurant)}>
                      {mode === "delivery" ? "View menu" : "Reserve a table"}<ChevronRight size={17} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="dineout-banner">
          <div><p className="eyebrow">PLATEFUL DINEOUT</p><h2>Plans taste better<br />with <em>30% off.</em></h2><p>Book a table, enjoy your meal, and pay at the restaurant. Simple.</p><button onClick={() => setMode("dineout")}>Find a table <ArrowRight size={17} /></button></div>
        </section>

        <section className="contact-section" id="contact">
          <div><p className="eyebrow">STAY IN TOUCH</p><h2>Leave your details.</h2><p>Share your name and email with Plateful.</p></div>
          <form onSubmit={submitContact}>
            <label htmlFor="contact-name">Name</label>
            <input id="contact-name" required minLength={2} maxLength={100} value={contact.name} onChange={(event) => setContact({ ...contact, name: event.target.value })} />
            <label htmlFor="contact-email">Email</label>
            <input id="contact-email" required type="email" maxLength={254} value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} />
            <button type="submit" className="primary-button" disabled={contactSubmitting}>{contactSubmitting ? "Saving…" : "Submit"}</button>
            {contactMessage && <p className="contact-message" role="status">{contactMessage}</p>}
          </form>
        </section>
      </main>

      <footer><a className="brand" href="#top"><span className="brand-mark"><UtensilsCrossed size={18} /></span>plateful<span>.</span></a><p>Made for people who take food seriously, not themselves.</p><span>© 2026 Plateful</span></footer>

      {selectedRestaurant && (
        <div className="drawer-backdrop" onClick={() => setSelectedRestaurant(null)}>
          <aside className="menu-drawer" onClick={(event) => event.stopPropagation()} aria-label={`${selectedRestaurant.name} menu`}>
            <button className="close-button" onClick={() => setSelectedRestaurant(null)} aria-label="Close menu"><X /></button>
            <div className="drawer-hero" style={{ backgroundImage: `url(${selectedRestaurant.image})` }} />
            <div className="drawer-heading"><p className="eyebrow">ORDER FROM</p><h2>{selectedRestaurant.name}</h2><p>{selectedRestaurant.cuisine} · {selectedRestaurant.deliveryTime}</p></div>
            <div className="menu-list">{menu.map((item) => <div className="menu-item" key={item.id}><img src={item.image} alt="" /><div><span className={item.vegetarian ? "veg-dot" : "nonveg-dot"} /><h3>{item.name}</h3><p>{item.description}</p><strong>{currency.format(item.price)}</strong></div><button onClick={() => addItem(item)}>ADD <Plus size={14} /></button></div>)}</div>
          </aside>
        </div>
      )}

      {cartCount > 0 && <div className="cart-dock"><div><ShoppingBag /><span><strong>{cartCount} {cartCount === 1 ? "item" : "items"}</strong>{currency.format(subtotal)}</span></div><button onClick={() => setCheckoutOpen(true)}>View cart <ArrowRight size={16} /></button></div>}

      {checkoutOpen && <CheckoutModal cart={cart} subtotal={subtotal} onQuantity={changeQuantity} onClose={() => setCheckoutOpen(false)} onSuccess={(text) => { setCart([]); setCheckoutOpen(false); setMessage(text); }} />}
      {reservationFor && <ReservationModal restaurant={reservationFor} onClose={() => setReservationFor(null)} onSuccess={(text) => { setReservationFor(null); setMessage(text); }} />}
    </div>
  );
}

function CheckoutModal({ cart, subtotal, onQuantity, onClose, onSuccess }: { cart: CartItem[]; subtotal: number; onQuantity: (id: string, delta: number) => void; onClose: () => void; onSuccess: (message: string) => void }) {
  const [details, setDetails] = useState<CheckoutDetails>({ customerName: "", email: "", address: "" });
  const [submitting, setSubmitting] = useState(false);
  const deliveryFee = subtotal >= 499 ? 0 : 49;

  async function submit(event: FormEvent) {
    event.preventDefault(); setSubmitting(true);
    try {
      const result = await api.checkout(details, cart.map((item) => ({ menuItemId: item.id, quantity: item.quantity })));
      onSuccess(`Order ${result.orderId.slice(0, 8)} confirmed. Dummy payment of ${currency.format(result.total)} succeeded.`);
    } catch (error) { alert(error instanceof Error ? error.message : "Checkout failed"); }
    finally { setSubmitting(false); }
  }

  return <div className="modal-backdrop"><div className="modal"><button className="close-button" onClick={onClose}><X /></button><p className="eyebrow">YOUR ORDER</p><h2>Almost there.</h2><div className="cart-lines">{cart.map((item) => <div className="cart-line" key={item.id}><span>{item.name}</span><div><button onClick={() => onQuantity(item.id, -1)}><Minus size={13} /></button><b>{item.quantity}</b><button onClick={() => onQuantity(item.id, 1)}><Plus size={13} /></button></div><strong>{currency.format(item.price * item.quantity)}</strong></div>)}</div><div className="total-line"><span>Delivery</span><strong>{deliveryFee ? currency.format(deliveryFee) : "FREE"}</strong></div><div className="total-line grand"><span>Total</span><strong>{currency.format(subtotal + deliveryFee)}</strong></div><form onSubmit={submit}><input required minLength={2} placeholder="Full name" value={details.customerName} onChange={(e) => setDetails({ ...details, customerName: e.target.value })} /><input required type="email" placeholder="Email" value={details.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} /><textarea required minLength={8} placeholder="Delivery address" value={details.address} onChange={(e) => setDetails({ ...details, address: e.target.value })} /><div className="dummy-note"><Check size={17} /> Demo checkout — no real money will be charged.</div><button className="primary-button" disabled={submitting}>{submitting ? "Placing order…" : "Place order & pay"}</button></form></div></div>;
}

function ReservationModal({ restaurant, onClose, onSuccess }: { restaurant: Restaurant; onClose: () => void; onSuccess: (message: string) => void }) {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const [details, setDetails] = useState<ReservationDetails>({ restaurantId: restaurant.id, name: "", phone: "", guests: 2, date: tomorrow, time: "19:30" });
  const [submitting, setSubmitting] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); setSubmitting(true); try { const result = await api.reserve(details); onSuccess(`Table confirmed at ${restaurant.name}. Reservation ${result.id.slice(0, 8)}.`); } catch (error) { alert(error instanceof Error ? error.message : "Reservation failed"); } finally { setSubmitting(false); } }
  return <div className="modal-backdrop"><div className="modal"><button className="close-button" onClick={onClose}><X /></button><p className="eyebrow">PLATEFUL DINEOUT</p><h2>Table at {restaurant.name}</h2><p className="modal-subtitle"><MapPin size={15} /> {restaurant.address}</p><form onSubmit={submit}><input required minLength={2} placeholder="Your name" value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} /><input required minLength={8} placeholder="Phone number" value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} /><div className="form-row"><label>Guests<input required type="number" min="1" max="20" value={details.guests} onChange={(e) => setDetails({ ...details, guests: Number(e.target.value) })} /></label><label>Date<input required type="date" min={tomorrow} value={details.date} onChange={(e) => setDetails({ ...details, date: e.target.value })} /></label><label>Time<input required type="time" value={details.time} onChange={(e) => setDetails({ ...details, time: e.target.value })} /></label></div><button className="primary-button" disabled={submitting}>{submitting ? "Booking…" : "Confirm reservation"}</button></form></div></div>;
}
