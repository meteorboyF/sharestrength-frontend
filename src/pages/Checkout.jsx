import React, { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { CheckCircle2, Banknote, Smartphone, CreditCard, MapPin, Lock, Info, PartyPopper } from 'lucide-react';
import { useCart } from '../context/CartContext';
import api from '../services/api';
import authService from '../services/authService';
import { DEMO_MODE } from '../demo/config';
import { Button, Card, PageHeader, Field, inputCls, money, notify } from '../components/ui';

const METHODS = [
  { id: 'cod', label: 'Cash on delivery', desc: 'Pay when your order arrives', icon: Banknote },
  { id: 'mobile', label: 'Mobile banking', desc: 'bKash, Nagad or Rocket', icon: Smartphone },
  { id: 'card', label: 'Card', desc: 'Visa, Mastercard, Amex', icon: CreditCard },
];

const Checkout = () => {
  const { cart, cartTotal, clearCart } = useCart();
  const navigate = useNavigate();
  const user = authService.getCurrentUser() || {};
  const [loading, setLoading] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [method, setMethod] = useState('cod');
  const [ship, setShip] = useState({ name: user.name || '', phone: user.phone || '', address: user.address || user.location || '', notes: '' });

  const handlePayment = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/orders', {
        items: cart,
        payment_details: { method, name: ship.name },
        shipping_address: { name: ship.name, phone: ship.phone, address: ship.address, notes: ship.notes },
      });
      setPlacedOrder({ ...(res.data?.order || { order_number: 'SS-' + Date.now().toString().slice(-6), total: cartTotal }), method });
      clearCart();
    } catch (error) {
      notify.error('Order failed: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-lg py-6">
        <Card className="text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50"><CheckCircle2 size={36} /></span>
          <h1 className="mt-5 text-2xl font-extrabold text-neutral-darkest">Order confirmed! <PartyPopper className="inline text-amber-500" size={24} /></h1>
          <p className="mt-2 text-neutral-medium">Thank you, {ship.name.split(' ')[0] || 'friend'}. Your assistive products are on their way.</p>
          <dl className="mt-6 space-y-2 rounded-2xl bg-slate-50 p-4 text-left text-sm">
            <div className="flex justify-between"><dt className="text-neutral-medium">Order number</dt><dd className="font-mono font-bold">{placedOrder.order_number}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-medium">Total</dt><dd className="font-bold">{money(placedOrder.total)}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-medium">Payment</dt><dd className="font-bold">{METHODS.find(m => m.id === placedOrder.method)?.label}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-medium">Estimated delivery</dt><dd className="font-bold">3–5 business days</dd></div>
          </dl>
          <div className="mt-6 flex gap-3">
            <Button variant="secondary" className="flex-1" to="/marketplace">Keep shopping</Button>
            <Button className="flex-1" onClick={() => navigate(authService.homePath())}>Go to dashboard</Button>
          </div>
        </Card>
      </div>
    );
  }

  if (cart.length === 0) return <Navigate to="/marketplace" replace />;

  return (
    <>
      <PageHeader eyebrow="Marketplace" title="Checkout" subtitle="Confirm delivery details and choose how to pay." />
      <form onSubmit={handlePayment} className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <h2 className="mb-5 flex items-center gap-2 font-bold text-neutral-darkest"><MapPin size={18} className="text-primary" />Delivery details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="s-name" required><input id="s-name" className={inputCls} value={ship.name} onChange={(e) => setShip({ ...ship, name: e.target.value })} required autoComplete="name" /></Field>
              <Field label="Phone" htmlFor="s-phone" required><input id="s-phone" type="tel" className={inputCls} value={ship.phone} onChange={(e) => setShip({ ...ship, phone: e.target.value })} required autoComplete="tel" /></Field>
              <Field label="Address" htmlFor="s-addr" required className="sm:col-span-2"><input id="s-addr" className={inputCls} value={ship.address} onChange={(e) => setShip({ ...ship, address: e.target.value })} required autoComplete="street-address" /></Field>
              <Field label="Delivery notes" htmlFor="s-notes" hint="e.g. ground-floor access, call on arrival" className="sm:col-span-2"><input id="s-notes" className={inputCls} value={ship.notes} onChange={(e) => setShip({ ...ship, notes: e.target.value })} /></Field>
            </div>
          </Card>

          <Card>
            <h2 className="mb-5 flex items-center gap-2 font-bold text-neutral-darkest"><Lock size={18} className="text-primary" />Payment method</h2>
            <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Payment method">
              {METHODS.map(m => (
                <label key={m.id} className="cursor-pointer">
                  <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="peer sr-only" />
                  <span className="flex h-full flex-col gap-2 rounded-xl border-2 border-slate-200 p-4 transition hover:bg-slate-50 peer-checked:border-primary peer-checked:bg-primary-50 peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20">
                    <m.icon size={20} className="text-primary" />
                    <span className="text-sm font-bold text-neutral-darkest">{m.label}</span>
                    <span className="text-xs text-neutral-medium">{m.desc}</span>
                  </span>
                </label>
              ))}
            </div>
            {DEMO_MODE && method !== 'cod' && (
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900"><Info size={14} className="mt-0.5 flex-shrink-0" />Demo mode: no real payment is taken and no card or account details are needed.</p>
            )}
          </Card>
        </div>

        <aside className="lg:col-span-2">
          <Card className="lg:sticky lg:top-24">
            <h2 className="font-bold text-neutral-darkest">Your order</h2>
            <ul className="mt-4 divide-y divide-slate-100">
              {cart.map(item => (
                <li key={item.product_id} className="flex items-center gap-3 py-3">
                  <div className="relative">
                    <img src={item.image_url} alt="" className="h-14 w-14 rounded-lg object-cover" />
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-neutral-darkest px-1 text-[10px] font-bold text-white">{item.quantity}</span>
                  </div>
                  <p className="flex-1 truncate text-sm font-medium text-neutral-dark">{item.name}</p>
                  <p className="text-sm font-semibold">{money(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-2 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-medium">Subtotal</dt><dd>{money(cartTotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-medium">Delivery</dt><dd className="text-emerald-600">Free</dd></div>
              <div className="flex justify-between pt-2 text-base"><dt className="font-bold">Total</dt><dd className="text-xl font-extrabold">{money(cartTotal)}</dd></div>
            </dl>
            <Button type="submit" size="lg" className="mt-6 w-full" loading={loading}>{method === 'cod' ? 'Place order' : `Pay ${money(cartTotal)}`}</Button>
            <Link to="/cart" className="mt-3 block text-center text-sm font-semibold text-neutral-medium hover:text-primary">Back to cart</Link>
          </Card>
        </aside>
      </form>
    </>
  );
};

export default Checkout;
