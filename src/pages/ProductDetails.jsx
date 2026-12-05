import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Minus, Plus, ShoppingCart, Zap, Truck, ShieldCheck, Store, PackageCheck, PackageX } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { Button, Card, Badge, Skeleton, EmptyState, money, notify } from '../components/ui';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, updateQuantity } = useCart();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setLoading(true);
    setQty(1);
    Promise.all([api.get(`/products/${id}`), api.get('/products').catch(() => ({ data: [] }))])
      .then(([p, all]) => {
        setProduct(p.data);
        setRelated(all.data.filter(x => x.category === p.data.category && x.product_id !== p.data.product_id).slice(0, 3));
      })
      .catch(err => { console.error('Failed to fetch product:', err); setProduct(null); })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="grid gap-8 lg:grid-cols-2">
        <Skeleton className="aspect-square rounded-3xl" />
        <div className="space-y-4"><Skeleton className="h-6 w-32" /><Skeleton className="h-10 w-3/4" /><Skeleton className="h-24" /><Skeleton className="h-12 w-1/2" /></div>
      </div>
    );
  }

  if (!product) {
    return <Card><EmptyState icon={PackageX} title="Product not found" description="It may have been removed from the marketplace." action={<Button size="sm" to="/marketplace">Back to marketplace</Button>} /></Card>;
  }

  const out = product.stock_quantity === 0;
  const max = product.stock_quantity || 99;

  const add = (goToCart) => {
    addToCart(product);
    if (qty > 1) updateQuantity(product.product_id, qty - 1);
    if (goToCart) navigate('/cart');
    else notify.success(`${qty} × ${product.name} added to your cart.`);
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-neutral-medium">
        <Link to="/marketplace" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"><ChevronLeft size={16} />Marketplace</Link>
        <span>/</span><span className="capitalize">{product.category}</span><span>/</span><span className="truncate text-neutral-darkest">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
          <img src={product.image_url} alt={product.name} className="aspect-square h-full w-full object-cover" />
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="violet" className="capitalize">{product.category}</Badge>
            {out ? <Badge tone="red" dot>Out of stock</Badge> : product.stock_quantity <= 3 ? <Badge tone="amber" dot>Only {product.stock_quantity} left</Badge> : <Badge tone="green" dot>In stock</Badge>}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-neutral-darkest sm:text-4xl">{product.name}</h1>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-neutral-medium"><Store size={15} />Sold by <span className="font-semibold text-neutral-dark">{product.vendor}</span></p>
          <p className="mt-6 text-4xl font-extrabold text-neutral-darkest">{money(product.price)}</p>
          <p className="mt-6 leading-relaxed text-neutral-dark">{product.description}</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <div className="flex h-12 items-center rounded-xl border border-slate-300 bg-white" role="group" aria-label="Quantity">
              <button onClick={() => setQty(q => Math.max(1, q - 1))} className="flex h-full w-12 items-center justify-center text-neutral-dark hover:text-primary disabled:opacity-30" disabled={qty <= 1} aria-label="Decrease quantity"><Minus size={16} /></button>
              <span className="w-10 text-center font-bold tabular-nums" aria-live="polite">{qty}</span>
              <button onClick={() => setQty(q => Math.min(max, q + 1))} className="flex h-full w-12 items-center justify-center text-neutral-dark hover:text-primary disabled:opacity-30" disabled={qty >= max} aria-label="Increase quantity"><Plus size={16} /></button>
            </div>
            <Button size="lg" variant="secondary" icon={ShoppingCart} className="flex-1" disabled={out} onClick={() => add(false)}>Add to cart</Button>
            <Button size="lg" icon={Zap} className="flex-1" disabled={out} onClick={() => add(true)}>Buy now</Button>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[[Truck, 'Delivery', '3–5 business days'], [ShieldCheck, 'Verified vendor', 'Quality checked'], [PackageCheck, 'Stock', out ? 'Unavailable' : `${product.stock_quantity} available`]].map(([Icon, t, d]) => (
              <div key={t} className="rounded-2xl border border-slate-200 bg-white p-4">
                <Icon size={18} className="text-primary" />
                <p className="mt-2 text-sm font-semibold text-neutral-darkest">{t}</p>
                <p className="text-xs text-neutral-medium">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-xl font-bold text-neutral-darkest">You might also like</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            {related.map(r => (
              <Link key={r.product_id} to={`/marketplace/product/${r.product_id}`} className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-soft transition hover:shadow-lift">
                <img src={r.image_url} alt="" className="h-20 w-20 flex-shrink-0 rounded-xl object-cover" />
                <div className="min-w-0"><p className="truncate font-semibold text-neutral-darkest group-hover:text-primary">{r.name}</p><p className="text-sm font-bold text-neutral-dark">{money(r.price)}</p></div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
};

export default ProductDetails;
