'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';

interface AuctionProduct {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  image: string | null;
  stock: number;
  featured: boolean;
}

type SortOrder = 'newest' | 'price-low' | 'price-high';

function isAuctionProduct(value: unknown): value is AuctionProduct {
  if (!value || typeof value !== 'object') return false;
  const product = value as Record<string, unknown>;

  return (
    typeof product.id === 'string' &&
    typeof product.title === 'string' &&
    typeof product.description === 'string' &&
    typeof product.price === 'number' &&
    typeof product.category === 'string' &&
    (typeof product.image === 'string' || product.image === null) &&
    typeof product.stock === 'number' &&
    typeof product.featured === 'boolean'
  );
}

const categoryStyles: Record<string, string> = {
  amethyst: 'from-violet-500/20 to-fuchsia-500/10',
  emerald: 'from-emerald-500/20 to-teal-500/10',
  ruby: 'from-rose-500/20 to-orange-500/10',
  sapphire: 'from-blue-500/20 to-cyan-500/10',
  tanzanite: 'from-indigo-500/20 to-blue-500/10',
  tourmaline: 'from-amber-500/20 to-yellow-500/10',
};

const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
});

export default function AuctionsPage() {
  const [products, setProducts] = useState<AuctionProduct[]>([]);
  const [activeCategory, setActiveCategory] = useState('All pieces');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/products', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error('We could not load the collection right now.');
      }

      const data: unknown = await response.json();
      if (!Array.isArray(data)) {
        throw new Error('The collection response was invalid.');
      }

      setProducts(data.filter(isAuctionProduct));
    } catch (loadError) {
      setProducts([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'We could not load the collection right now.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const categories = useMemo(
    () => ['All pieces', ...new Set(products.map((product) => product.category))],
    [products]
  );

  const visibleProducts = useMemo(() => {
    const filtered = products.filter(
      (product) => activeCategory === 'All pieces' || product.category === activeCategory
    );

    if (sortOrder === 'price-low') {
      return filtered.sort((a, b) => a.price - b.price);
    }
    if (sortOrder === 'price-high') {
      return filtered.sort((a, b) => b.price - a.price);
    }
    return filtered;
  }, [activeCategory, products, sortOrder]);

  return (
    <main className="min-h-screen bg-midnight-950 text-white">
      <section className="relative isolate overflow-hidden border-b border-white/10 bg-gradient-to-br from-midnight-950 via-[#101b35] to-[#152a43]">
        <div className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-sapphire-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 left-1/4 h-96 w-96 rounded-full bg-amber-400/10 blur-3xl" />

        <div className="container-gutter relative mx-auto grid max-w-7xl items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:py-28">
          <div>
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-200/20 bg-amber-100/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-200">
              <span className="h-2 w-2 rounded-full bg-amber-300" />
              The StonesLand auction room
            </p>
            <h1 className="max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
              Extraordinary stones.
              <span className="mt-2 block bg-gradient-to-r from-amber-200 via-yellow-100 to-white bg-clip-text text-transparent">
                A considered way to collect.
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-midnight-200 sm:text-lg">
              Explore gemstones and minerals selected for their color, character, and natural
              beauty.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="#collection"
                className="rounded-lg bg-amber-200 px-6 py-3 font-semibold text-midnight-950 transition hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-200 focus:ring-offset-2 focus:ring-offset-midnight-950"
              >
                Explore the collection
              </Link>
              <Link
                href="/shop"
                className="rounded-lg border border-white/20 px-6 py-3 font-semibold text-white transition hover:border-white/50 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-white/60"
              >
                Visit the shop
              </Link>
            </div>

            <p className="mt-8 max-w-2xl border-l-2 border-amber-300/70 pl-4 text-sm leading-6 text-midnight-300">
              Online bidding is not available yet. Until it is, this page shows real catalogue
              pieces and listed prices—never simulated bids or countdowns.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-5 rounded-full bg-sapphire-400/20 blur-3xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-white/[0.04] p-5 shadow-2xl shadow-black/30 backdrop-blur">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-midnight-300">
                  The collection
                </span>
                <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs text-emerald-200">
                  Curated pieces
                </span>
              </div>
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-400/20 via-sapphire-500/10 to-amber-200/10">
                <svg viewBox="0 0 240 240" className="w-3/4 drop-shadow-[0_20px_40px_rgba(70,140,255,0.25)]" aria-hidden="true">
                  <defs>
                    <linearGradient id="stone-face" x1="0" x2="1" y1="0" y2="1">
                      <stop offset="0" stopColor="#d7efff" />
                      <stop offset="0.48" stopColor="#6099dc" />
                      <stop offset="1" stopColor="#263e80" />
                    </linearGradient>
                  </defs>
                  <path d="M56 48 92 28h56l36 20 24 48-88 116L32 96z" fill="url(#stone-face)" stroke="#d7efff" strokeOpacity=".7" strokeWidth="2" />
                  <path d="m56 48 36-20 8 68-68 0m124-48-36-20-8 68 68 0M92 28l8 68 20 116 20-116 8-68M32 96h176" fill="none" stroke="#e8f5ff" strokeOpacity=".58" strokeWidth="2" />
                </svg>
              </div>
              <div className="flex items-center justify-between gap-4 pt-4">
                <div>
                  <p className="font-display text-lg font-semibold">Every piece has a story</p>
                  <p className="mt-1 text-sm text-midnight-300">Find your next favorite in the shop</p>
                </div>
                <span className="text-2xl text-amber-200" aria-hidden="true">✦</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="collection" className="container-gutter mx-auto max-w-7xl py-14 sm:py-20">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-200">From our catalogue</p>
            <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Explore the collection</h2>
            <p className="mt-3 max-w-2xl text-midnight-300">
              Browse available pieces with their actual shop prices and product details.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label htmlFor="auction-sort" className="sr-only">Sort pieces</label>
            <select
              id="auction-sort"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as SortOrder)}
              className="rounded-lg border border-white/15 bg-midnight-900 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-200"
            >
              <option value="newest">Recently added</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
            <span className="text-sm text-midnight-400" aria-live="polite">
              {loading ? 'Loading pieces…' : `${visibleProducts.length} ${visibleProducts.length === 1 ? 'piece' : 'pieces'}`}
            </span>
          </div>
        </div>

        {categories.length > 1 && (
          <div className="mt-8 flex gap-2 overflow-x-auto pb-2" aria-label="Filter by category">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                aria-pressed={activeCategory === category}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm transition ${
                  activeCategory === category
                    ? 'border-amber-200 bg-amber-200 text-midnight-950'
                    : 'border-white/15 bg-white/[0.03] text-midnight-200 hover:border-white/40'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-8 rounded-xl border border-rose-300/20 bg-rose-400/10 p-5" role="alert">
            <p className="text-rose-100">{error}</p>
            <button
              type="button"
              onClick={() => void loadProducts()}
              className="mt-3 text-sm font-semibold text-white underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        )}

        {loading && (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="animate-pulse overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                <div className="aspect-[4/3] bg-white/5" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-1/3 rounded bg-white/10" />
                  <div className="h-5 w-3/4 rounded bg-white/10" />
                  <div className="h-4 w-1/2 rounded bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && visibleProducts.length > 0 && (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProducts.map((product) => (
              <article
                key={product.id}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition duration-300 hover:-translate-y-1 hover:border-amber-200/30 hover:bg-white/[0.06] hover:shadow-xl hover:shadow-black/20"
              >
                <Link
                  href={`/shop/${product.id}`}
                  aria-label={`View ${product.title}`}
                  className="block focus:outline-none focus:ring-2 focus:ring-inset focus:ring-amber-200"
                >
                  <div className={`relative aspect-[4/3] overflow-hidden bg-gradient-to-br ${categoryStyles[product.category.toLowerCase()] || 'from-sapphire-500/20 to-midnight-800'}`}>
                    {product.image ? (
                      <Image
                        src={product.image}
                        alt={product.title}
                        fill
                        unoptimized
                        loading="lazy"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <svg viewBox="0 0 120 120" className="w-24 text-white/70" aria-hidden="true">
                          <path d="m30 26 18-10h24l18 10 14 24-34 46-34-46z" fill="currentColor" fillOpacity=".22" stroke="currentColor" strokeWidth="2" />
                          <path d="m30 26 18-10 4 34H16m56-34L72 50l32 0M48 16l4 34 8 46 8-46 4-34M16 50h88" fill="none" stroke="currentColor" strokeOpacity=".7" strokeWidth="1.5" />
                        </svg>
                      </div>
                    )}
                    <span className="absolute left-4 top-4 rounded-full border border-black/10 bg-midnight-950/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
                      {product.category}
                    </span>
                    {product.featured && (
                      <span className="absolute right-4 top-4 rounded-full bg-amber-200 px-3 py-1.5 text-xs font-semibold text-midnight-950">
                        Featured
                      </span>
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="line-clamp-1 font-display text-xl font-semibold text-white">
                      {product.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-midnight-300">
                      {product.description}
                    </p>
                    <div className="mt-5 flex items-end justify-between gap-4 border-t border-white/10 pt-4">
                      <div>
                        <p className="text-xs uppercase tracking-wider text-midnight-400">Listed price</p>
                        <p className="mt-1 text-xl font-semibold text-amber-200">
                          {priceFormatter.format(product.price)}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-white transition group-hover:text-amber-200">
                        View piece <span aria-hidden="true">↗</span>
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-midnight-400">
                      {product.stock > 0 ? 'Available in the shop' : 'Currently out of stock'}
                    </p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}

        {!loading && !error && visibleProducts.length === 0 && (
          <div className="mt-8 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-14 text-center">
            <span className="text-4xl text-amber-200" aria-hidden="true">✦</span>
            <h3 className="mt-4 font-display text-2xl font-semibold">The next finds are on their way</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-midnight-300">
              There are no catalogue pieces to show right now. Visit the shop to explore the full collection.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex rounded-lg bg-amber-200 px-5 py-3 font-semibold text-midnight-950 transition hover:bg-amber-100"
            >
              Browse the shop
            </Link>
          </div>
        )}
      </section>

      <section className="container-gutter mx-auto max-w-7xl pb-16">
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-amber-200/15 bg-gradient-to-r from-amber-200/[0.08] to-sapphire-500/[0.08] p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200">Coming soon</p>
            <h2 className="mt-2 font-display text-2xl font-semibold">Live bidding is being prepared</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-midnight-300">
              We&apos;ll open bidding when verified lots, bid history, and secure checkout are ready.
              Until then, shop the current collection with confidence.
            </p>
          </div>
          <Link
            href="/shop"
            className="shrink-0 rounded-lg border border-white/20 px-5 py-3 text-center font-semibold text-white transition hover:border-amber-200/60 hover:bg-white/5"
          >
            Browse gemstones
          </Link>
        </div>
      </section>
    </main>
  );
}
