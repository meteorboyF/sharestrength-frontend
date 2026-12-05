import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, ShieldCheck, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { Button, Card, PageHeader, EmptyState, money, notify } from '../components/ui';

const Cart = () => {
  const { cart, removeFromCart, updateQuantity, cartTotal, cartCount } = useCart();
  const navigate = useNavigate();

  if (cart.length === 0) {
    return (
      <>
        <PageHeader title="Your cart" />
        <Card><EmptyState icon={ShoppingBag} title="Your cart is empty" description="Browse assistive devices and tools from trusted vendors." action={<Button to="/marketplace" icon={ShoppingBag}>Browse the marketplace</Button>} /></Card>
      </>
    );
  }

  const checkout = () => navigate(localStorage.getItem('token') ? '/checkout' : '/login', { state: { from: '/checkout' } });

  return (
    <>
      <PageHeader title="Your cart" subtitle={`${cartCount} item${cartCount === 1 ? '' : 's'}`} actions={<Button variant="ghost" to="/marketplace">Continue shopping</Button>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {cart.map(item => (
            <Card key={item.product_id} className="flex gap-4 !p-4">
              <Link to={`/marketplace/product/${item.product_id}`} className="flex-shrink-0">
                <img src={item.image_url} alt={item.name} className="h-24 w-24 rounded-xl object-cover sm:h-28 sm:w-28" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">{item.vendor}</p>
                    <Link to={`/marketplace/product/${item.product_id}`} className="font-bold text-neutral-darkest hover:text-primary">{item.name}</Link>
                    <p className="text-sm text-neutral-medium">{money(item.price)} each</p>
                  </div>
                  <p className="text-lg font-extrabold text-neutral-darkest">{money(item.price * item.quantity)}</p>
                </div>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="flex h-9 items-center rounded-lg border border-slate-200" role="group" aria-label={`Quantity of ${item.name}`}>
                    <button onClick={() => updateQuantity(item.product_id, -1)} disabled={item.quantity <= 1} className="flex h-full w-9 items-center justify-center text-neutral-dark hover:text-primary disabled:opacity-30" aria-label="Decrease"><Minus size={14} /></button>
                    <span className="w-8 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product_id, 1)} className="flex h-full w-9 items-center justify-center text-neutral-dark hover:text-primary" aria-label="Increase"><Plus size={14} /></button>
                  </div>
                  <button onClick={() => { removeFromCart(item.product_id); notify.info(`${item.name} removed from your cart.`); }} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50"><Trash2 size={15} />Remove</button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <aside>
          <Card className="lg:sticky lg:top-24">
            <h2 className="text-lg font-bold text-neutral-darkest">Order summary</h2>
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800"><Truck size={14} />Free delivery in 3–5 business days</p>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-medium">Subtotal</dt><dd className="font-semibold">{money(cartTotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-medium">Delivery</dt><dd className="font-semibold text-emerald-600">Free</dd></div>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base"><dt className="font-bold">Total</dt><dd className="text-xl font-extrabold">{money(cartTotal)}</dd></div>
            </dl>
            <Button size="lg" className="mt-6 w-full" onClick={checkout}>Checkout <ArrowRight size={16} /></Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-neutral-medium"><ShieldCheck size={14} className="text-emerald-600" />Secure checkout</p>
          </Card>
        </aside>
      </div>
    </>
  );
};

export default Cart;
