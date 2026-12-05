import React, { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import api from '../services/api';
import authService from '../services/authService';

const Checkout = () => {
  const { cart, cartTotal, clearCart } = useCart();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  const handlePayment = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const orderData = {
        items: cart,
        payment_details: { method: 'card', name: 'Demo User' }, // Mock payment details
        shipping_address: { address: '123 Demo St' }, // Mock address
      };

      const res = await api.post('/orders', orderData);

      setPlacedOrder(res.data?.order || { order_number: 'SS-' + Date.now().toString().slice(-6), total: cartTotal });
      clearCart();
    } catch (error) {
      console.error("Payment failed", error);
      alert("Payment failed: " + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  if (placedOrder) {
    return (
      <main className="min-h-screen bg-neutral-light flex items-center justify-center p-4 font-sans">
        <div className="bg-white rounded-2xl shadow-xl border border-neutral-200 p-8 max-w-md w-full text-center animate-fade-in-up">
          <CheckCircle2 className="mx-auto text-secondary" size={64} />
          <h1 className="mt-4 text-2xl font-extrabold text-neutral-darkest">Order confirmed!</h1>
          <p className="mt-2 text-neutral-medium">Thank you — your payment was successful and your assistive products are on their way.</p>
          <div className="mt-6 rounded-xl bg-neutral-light p-4 text-left text-sm space-y-1">
            <p className="flex justify-between"><span className="text-neutral-medium">Order number</span><span className="font-mono font-bold">{placedOrder.order_number}</span></p>
            <p className="flex justify-between"><span className="text-neutral-medium">Total paid</span><span className="font-bold">${Number(placedOrder.total || 0).toFixed(2)}</span></p>
            <p className="flex justify-between"><span className="text-neutral-medium">Estimated delivery</span><span className="font-bold">3–5 business days</span></p>
          </div>
          <div className="mt-6 flex gap-3">
            <Link to="/marketplace" className="flex-1 rounded-lg border border-neutral-200 py-2.5 text-sm font-semibold text-neutral-dark hover:bg-neutral-50">Keep shopping</Link>
            <button onClick={() => navigate(authService.homePath())} className="flex-1 rounded-lg bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">Go to dashboard</button>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return <Navigate to="/marketplace" replace />; // Redirect if empty
  }

  return (
    <div className="min-h-screen bg-neutral-light p-4 sm:p-8 font-sans">
      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">

        {/* Left: Order Details */}
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-neutral-darkest">Order Details</h2>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-neutral-200">
            <ul className="divide-y divide-neutral-100">
              {cart.map((item) => (
                <li key={item.id} className="py-3 flex justify-between">
                  <div>
                    <span className="font-bold text-neutral-dark">{item.name}</span>
                    <span className="text-xs text-neutral-500 block">Qty: {item.quantity}</span>
                  </div>
                  <span className="font-semibold text-neutral-darkest">${(item.price * item.quantity).toFixed(2)}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-neutral-200 mt-4 pt-4 flex justify-between text-xl font-bold text-primary">
              <span>Total To Pay</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Right: Payment Form */}
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-neutral-darkest">Payment</h2>
          <div className="bg-white p-6 rounded-xl shadow-lg border border-neutral-200">
            <form onSubmit={handlePayment} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Cardholder Name</label>
                <input type="text" required className="w-full p-3 border rounded-lg bg-gray-50" placeholder="John Doe" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Card Number</label>
                <input type="text" required className="w-full p-3 border rounded-lg bg-gray-50" placeholder="0000 0000 0000 0000" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1">Expiry</label>
                  <input type="text" required className="w-full p-3 border rounded-lg bg-gray-50" placeholder="MM/YY" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">CVC</label>
                  <input type="text" required className="w-full p-3 border rounded-lg bg-gray-50" placeholder="123" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-4 rounded-xl text-white font-bold shadow-md transition ${loading ? 'bg-gray-400' : 'bg-primary hover:bg-primary-dark'}`}
              >
                {loading ? 'Processing Payment...' : `Pay $${cartTotal.toFixed(2)}`}
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Checkout;