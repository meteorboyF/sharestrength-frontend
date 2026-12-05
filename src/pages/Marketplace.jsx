import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingCart, Truck, ShieldCheck, Accessibility, PackageX, Plus, Check, SlidersHorizontal } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { Button, Card, EmptyState, Skeleton, Badge, inputCls, money, notify } from '../components/ui';

const LABEL = (c) => (c === 'all' ? 'All products' : c.replace(/\b\w/g, m => m.toUpperCase()));

const ProductCard = ({ product }) => {
    const { addToCart, cart } = useCart();
    const inCart = cart.some(i => i.product_id === product.product_id);
    const out = product.stock_quantity === 0;
    const add = (e) => {
        e.preventDefault();
        addToCart(product);
        notify.success(`${product.name} added to your cart.`);
    };
    return (
        <Link to={`/marketplace/product/${product.product_id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift focus-visible:ring-4 focus-visible:ring-primary/20">
            <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                <img src={product.image_url} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <div className="absolute left-3 top-3 flex gap-1.5">
                    <Badge tone="gray" className="bg-white/90 backdrop-blur">{LABEL(product.category)}</Badge>
                </div>
                {product.stock_quantity > 0 && product.stock_quantity <= 3 && <Badge tone="red" className="absolute right-3 top-3 bg-white/95">Only {product.stock_quantity} left</Badge>}
                {out && <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-bold text-neutral-dark">Out of stock</div>}
            </div>
            <div className="flex flex-1 flex-col p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">{product.vendor}</p>
                <h3 className="mt-1 font-bold text-neutral-darkest">{product.name}</h3>
                <p className="mt-1 line-clamp-2 flex-1 text-sm text-neutral-medium">{product.description}</p>
                <div className="mt-4 flex items-center justify-between">
                    <p className="text-xl font-extrabold text-neutral-darkest">{money(product.price)}</p>
                    <button onClick={add} disabled={out} aria-label={`Add ${product.name} to cart`}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition disabled:opacity-40 ${inCart ? 'bg-emerald-50 text-emerald-700' : 'bg-primary text-white hover:bg-primary-dark'}`}>
                        {inCart ? <><Check size={16} />Added</> : <><Plus size={16} />Add</>}
                    </button>
                </div>
            </div>
        </Link>
    );
};

const Marketplace = () => {
    const [products, setProducts] = useState([]);
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [sort, setSort] = useState('featured');
    const { cartCount, cartTotal } = useCart();

    useEffect(() => {
        api.get('/products')
            .then(res => setProducts(res.data))
            .catch(err => console.error('Failed to fetch products', err))
            .finally(() => setLoading(false));
    }, []);

    const CATEGORIES = ['all', ...new Set(products.map(p => p.category))];
    const filtered = products
        .filter(p => (filter === 'all' || p.category === filter) &&
            `${p.name} ${p.description} ${p.vendor}`.toLowerCase().includes(searchQuery.toLowerCase()))
        .sort((a, b) => sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : 0);

    return (
        <>
            <section className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-primary-dark via-primary to-primary-light px-6 py-10 text-white shadow-lift sm:px-10 sm:py-12">
                <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
                <div className="absolute -bottom-20 right-1/3 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden="true" />
                <div className="relative max-w-2xl">
                    <p className="text-sm font-bold uppercase tracking-wider text-violet-200">Assistive marketplace</p>
                    <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Tools that make every day easier</h1>
                    <p className="mt-3 text-violet-100">Mobility aids, vision and hearing devices and smart-home tech, curated from trusted vendors.</p>
                    <div className="relative mt-6 max-w-lg">
                        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="search" aria-label="Search products" placeholder="Search wheelchairs, hearing aids, braille…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full rounded-2xl border-0 bg-white py-3.5 pl-12 pr-4 text-sm text-neutral-darkest shadow-lg placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-white/30" />
                    </div>
                </div>
                <div className="relative mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-violet-100">
                    <span className="inline-flex items-center gap-2"><Truck size={16} />Delivery in 3–5 days</span>
                    <span className="inline-flex items-center gap-2"><ShieldCheck size={16} />Verified vendors</span>
                    <span className="inline-flex items-center gap-2"><Accessibility size={16} />Curated for accessibility</span>
                </div>
            </section>

            <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Categories">
                    {CATEGORIES.map(c => (
                        <button key={c} onClick={() => setFilter(c)} aria-pressed={filter === c}
                            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${filter === c ? 'bg-neutral-darkest text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-primary-200 hover:text-primary'}`}>
                            {LABEL(c)}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <SlidersHorizontal size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)} className={`${inputCls} py-2 pl-9`}>
                            <option value="featured">Featured</option>
                            <option value="low">Price: low to high</option>
                            <option value="high">Price: high to low</option>
                        </select>
                    </div>
                    {cartCount > 0 && <Button to="/cart" icon={ShoppingCart}>{cartCount} · {money(cartTotal)}</Button>}
                </div>
            </div>

            {loading ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{[...Array(8)].map((_, i) => <Skeleton key={i} className="h-80 rounded-2xl" />)}</div>
            ) : filtered.length === 0 ? (
                <Card><EmptyState icon={PackageX} title="No products found" description="Try another search or category." action={<Button size="sm" variant="secondary" onClick={() => { setSearchQuery(''); setFilter('all'); }}>Clear filters</Button>} /></Card>
            ) : (
                <>
                    <p className="mb-4 text-sm text-neutral-medium">{filtered.length} product{filtered.length === 1 ? '' : 's'}</p>
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filtered.map(p => <ProductCard key={p.product_id} product={p} />)}
                    </div>
                </>
            )}
        </>
    );
};

export default Marketplace;
