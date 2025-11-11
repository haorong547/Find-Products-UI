// App.jsx
import React, { useState, useEffect, useCallback, useRef } from "react";

const API_KEY = "JyBWsZYApyii8ApEybNVGKWd";
const BASE_URL = "https://api.bestbuy.com/v1/products";

function App() {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [seenSkus] = useState(new Set()); // No duplicates

  const observer = useRef();

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 500);
    return () => clearTimeout(timer);
  }, [query]);

  // Reset on new search
  useEffect(() => {
    setProducts([]);
    setPage(1);
    setHasMore(true);
    seenSkus.clear();
  }, [debouncedQuery]);

  // Fetch products
  const fetchProducts = useCallback(async (pageNum = 1, append = false) => {
    if (!debouncedQuery.trim() || !hasMore) return;

    const isLoadingMore = append;
    if (!isLoadingMore) setLoading(true);
    else setLoadingMore(true);

    try {
      const term = encodeURIComponent(debouncedQuery.trim());
      const url = `${BASE_URL}(search=${term}&digital=false&customerReviewAverage>=4&customerReviewCount>10)?show=name,sku,images,regularPrice,salePrice&sort=bestSellingRank.asc&page=${pageNum}&pageSize=12&format=json&apiKey=${API_KEY}`;

      console.log("API URL:", url); // Debug: Copy-paste to browser

      const res = await fetch(url);
      const data = await res.json();
      const newProducts = data.products || [];

      // Filter duplicates
      const uniqueNew = newProducts.filter(p => {
        if (seenSkus.has(p.sku)) return false;
        seenSkus.add(p.sku);
        return true;
      });

      setProducts(prev => append ? [...prev, ...uniqueNew] : uniqueNew);
      setHasMore(newProducts.length === 12 && data.total > pageNum * 12);
      setPage(pageNum + 1);
    } catch (e) {
      console.error("API Error:", e);
      setProducts([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [debouncedQuery, hasMore]);

  // Initial load
  useEffect(() => {
    if (debouncedQuery) {
      fetchProducts(1, false);
    }
  }, [debouncedQuery, fetchProducts]);

  // Infinite scroll
  const lastProductRef = useCallback(node => {
    if (loadingMore) return;
    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        fetchProducts(page, true);
      }
    });

    if (node) observer.current.observe(node);
  }, [loadingMore, hasMore, page, fetchProducts]);

  const getImage = (imgs) => {
    if (!imgs?.length) return "https://via.placeholder.com/300?text=No+Image";
    const primary = imgs.find((i) => i.primary);
    return primary?.href || imgs[0].href;
  };

  const fmt = (n) => `$${Number(n).toFixed(2)}`;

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

      {loading && !loadingMore && (
        <div className="text-center py-12 text-gray-500">Searching products...</div>
      )}

      {!loading && debouncedQuery && products.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No results for "<strong>{debouncedQuery}</strong>". Check console for API URL.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {products.map((p, index) => {
          const savings = p.regularPrice - p.salePrice;
          const hasDiscount = savings > 0;
          const ref = index === products.length - 1 ? lastProductRef : null;

          return (
            <div
              ref={ref}
              key={p.sku}
              className="group relative bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer overflow-hidden"
              onClick={() =>
                window.open(`https://www.bestbuy.com/site/${p.sku}/p`, "_blank")
              }
            >
              {hasDiscount && (
                <div className="absolute top-3 left-3 z-10">
                  <span className="bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-md">
                    ${savings.toFixed(0)} off
                  </span>
                </div>
              )}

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

              <div className="bg-gradient-to-b from-gray-50 to-gray-100 p-8">
                <img
                  src={getImage(p.images)}
                  alt={p.name}
                  className="w-full h-48 object-contain drop-shadow-md group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
              </div>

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

      {loadingMore && (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      )}

      {!hasMore && products.length > 0 && (
        <div className="text-center py-8 text-gray-500">No more products</div>
      )}
    </div>
  );
}

export default App;