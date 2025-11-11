import React, { useState, useEffect, useCallback } from "react";

const API_KEY = "JyBWsZYApyii8ApEybNVGKWd";
const BASE_URL = "https://api.bestbuy.com/v1/products";

function App() {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // ---------- Debounce ----------
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 500);
    return () => clearTimeout(timer);
  }, [query]);

  // ---------- Fetch ----------
  const fetchProducts = useCallback(async () => {
    if (!debouncedQuery.trim()) {
      setProducts([]);
      return;
    }

    setLoading(true);
    try {
      // NOTE: `search=` must be inside the parentheses and URL‑encoded
      const term = encodeURIComponent(debouncedQuery.trim());
      const url = `${BASE_URL}(search=${term}&customerReviewAverage>=4&customerReviewCount>50)?show=name,sku,images,regularPrice,salePrice&sort=name.asc&pageSize=12&format=json&apiKey=${API_KEY}`;

      const res = await fetch(url);
      const data = await res.json();
      setProducts(data.products || []);
    } catch (e) {
      console.error(e);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // ---------- Helpers ----------
  const getImage = (imgs) => {
    if (!imgs?.length) return "https://via.placeholder.com/300?text=No+Image";
    const primary = imgs.find((i) => i.primary);
    return primary?.href || imgs[0].href;
  };

  const fmt = (n) => `$${Number(n).toFixed(2)}`;

  // ---------- UI ----------
  return (
    <div className="max-w-7xl mx-auto p-4">
      <h1 className="text-3xl font-bold text-center mb-4">Best Buy Product Search</h1>

      <div className="max-w-2xl mx-auto mb-8">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="iPhone Air, MacBook Pro, 4K TV..."
          className="w-full px-5 py-3 text-lg border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
        />
      </div>

      {loading && (
        <div className="text-center py-12 text-gray-500">Searching…</div>
      )}

      {!loading && debouncedQuery && products.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No results for "<strong>{debouncedQuery}</strong>"
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {products.map((p) => {
          const savings = p.regularPrice - p.salePrice;
          const hasDiscount = savings > 0;

          return (
            <div
              key={p.sku}
              className="group relative bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer overflow-hidden"
              onClick={() =>
                window.open(`https://www.bestbuy.com/site/${p.sku}/p`, "_blank")
              }
            >
              {/* Discount badge */}
              {hasDiscount && (
                <div className="absolute top-3 left-3 z-10">
                  <span className="bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-md">
                    ${savings.toFixed(0)} off
                  </span>
                </div>
              )}

              {/* Heart */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  alert(`Wishlist: ${p.name}`);
                }}
                className="absolute top-3 right-3 z-10 bg-white/80 backdrop-blur-sm p-2 rounded-full shadow-md hover:bg-white transition"
              >
                <svg
                  className="w-5 h-5 text-gray-600 group-hover:text-red-500 transition"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
              </button>

              {/* Image */}
              <div className="bg-gradient-to-b from-gray-50 to-gray-100 p-8">
                <img
                  src={getImage(p.images)}
                  alt={p.name}
                  className="w-full h-48 object-contain drop-shadow-md group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
              </div>

              {/* Info */}
              <div className="p-4">
                <h3 className="text-sm font-medium text-gray-900 line-clamp-2 leading-tight mb-2">
                  {p.name}
                </h3>

                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-green-600">
                    {fmt(p.salePrice)}
                  </span>
                  {hasDiscount && (
                    <span className="text-sm text-gray-500 line-through">
                      {fmt(p.regularPrice)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default App;
