import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth, useCart, useModal } from '../context/contexts';
import { Search, Heart, ShoppingCart, SlidersHorizontal, ArrowUpDown, RotateCcw } from 'lucide-react';
import { apiFetch, PLANT_FALLBACK_IMAGE } from '../utils/api';

const CATEGORIES = ['All', 'Indoor', 'Outdoor', 'Herbs & Vegetables', 'Flowers'];
const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'];

const Category = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = CATEGORIES.includes(searchParams.get('category'))
    ? searchParams.get('category')
    : 'All';

  const [plants, setPlants] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [category, setCategory] = useState(initialCategory);
  const [difficulty, setDifficulty] = useState('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState('featured');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const { user } = useAuth();
  const { addToCart } = useCart();
  const { showPopup, showToast } = useModal();
  const navigate = useNavigate();
  const plantsPerPage = 9;

  // Keep category synced with URL search params (e.g. clicking footer links while on /category)
  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat && CATEGORIES.includes(paramCat)) {
      setCategory(paramCat);
    } else if (!paramCat) {
      setCategory('All');
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchPlants = async () => {
      try {
        setLoading(true);
        const data = await apiFetch('/api/plants');
        setPlants(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchPlants();
  }, []);

  const fetchUserWishlist = useCallback(async () => {
    if (!user?._id || !user?.token) {
      setWishlistIds([]);
      return;
    }
    try {
      const data = await apiFetch(`/api/wishlist/${user._id}`);
      setWishlistIds((data.plants || []).map((p) => p._id));
    } catch {
      // Ignore wishlist highlight errors
    }
  }, [user]);

  useEffect(() => {
    fetchUserWishlist();
  }, [fetchUserWishlist]);

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    setCurrentPage(1);
    if (nextCategory === 'All') {
      searchParams.delete('category');
      setSearchParams(searchParams);
    } else {
      setSearchParams({ category: nextCategory });
    }
  };

  const resetFilters = () => {
    setCategory('All');
    setDifficulty('All');
    setInStockOnly(false);
    setSort('featured');
    setSearchTerm('');
    setCurrentPage(1);
    setSearchParams({});
  };

  const filteredPlants = plants
    .filter((plant) => {
      if (category !== 'All' && plant.category !== category) return false;
      if (difficulty !== 'All' && plant.careDifficulty !== difficulty) return false;
      if (inStockOnly && plant.stock <= 0) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const matchesName = plant.name?.toLowerCase().includes(q);
        const matchesDesc = plant.description?.toLowerCase().includes(q);
        const matchesCat = plant.category?.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc && !matchesCat) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sort === 'low-to-high') return a.price - b.price;
      if (sort === 'high-to-low') return b.price - a.price;
      if (sort === 'name-asc') return a.name.localeCompare(b.name);
      return 0;
    });

  useEffect(() => {
    setCurrentPage(1);
  }, [category, difficulty, inStockOnly, sort, searchTerm]);

  const totalPages = Math.ceil(filteredPlants.length / plantsPerPage);
  const paginatedPlants = filteredPlants.slice(
    (currentPage - 1) * plantsPerPage,
    currentPage * plantsPerPage
  );

  const handleToggleWishlist = async (e, plant) => {
    e.stopPropagation();
    if (!user) {
      showPopup({
        title: 'Sign In Required',
        message: 'Please sign in to save plants to your wishlist.',
        type: 'error',
      });
      return;
    }

    const isWishlisted = wishlistIds.includes(plant._id);
    try {
      if (isWishlisted) {
        await apiFetch('/api/wishlist', {
          method: 'DELETE',
          body: JSON.stringify({ plantId: plant._id }),
        });
        setWishlistIds((prev) => prev.filter((id) => id !== plant._id));
        showToast({
          title: 'Removed from Wishlist',
          message: `${plant.name} was removed from your wishlist.`,
          type: 'info',
        });
      } else {
        await apiFetch('/api/wishlist', {
          method: 'POST',
          body: JSON.stringify({ plantId: plant._id }),
        });
        setWishlistIds((prev) => [...prev, plant._id]);
        showToast({
          title: 'Saved to Wishlist',
          message: `${plant.name} has been saved to your wishlist.`,
          type: 'success',
        });
      }
      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (err) {
      showToast({
        title: 'Wishlist Error',
        message: err.message || 'Could not update your wishlist.',
        type: 'error',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-base-100">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-24 text-error bg-base-100 font-semibold">
        Error fetching plants: {error}
      </div>
    );
  }

  const hasActiveFilters =
    category !== 'All' || difficulty !== 'All' || inStockOnly || sort !== 'featured' || searchTerm.trim() !== '';

  return (
    <div className="bg-base-100 min-h-screen py-16 px-4 sm:px-6 lg:px-8 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute top-10 left-10 w-96 h-96 rounded-full bg-primary/5 blur-[120px] pointer-events-none"></div>

      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <header className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-3">
            <span className="text-primary font-bold text-sm tracking-wider uppercase">Online Showroom</span>
            <h1 className="text-4xl font-extrabold tracking-tight text-base-content font-heading sm:text-5xl">
              Plant Catalog
            </h1>
            <p className="text-base-content/75 text-sm max-w-xl">
              Explore our collection of indoor foliage, outdoor trees, flowers, and medicinal herbs. Filter and search to find your perfect green companion.
            </p>
          </div>
          <p className="text-sm font-semibold text-base-content/70">
            Showing <span className="text-primary font-bold">{filteredPlants.length}</span> of {plants.length} plants
          </p>
        </header>

        {/* Filter, Search & Sort Panel */}
        <div className="p-6 rounded-[24px] border border-base-300/40 bg-base-200/20 glass-card mb-10 space-y-5">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            {/* Search Input */}
            <div className="w-full md:max-w-md relative">
              <input
                type="text"
                placeholder="Search by plant name, category, or benefit..."
                className="input input-bordered w-full pl-11 pr-4 rounded-xl glass-input text-sm h-11"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-base-content/40" />
              </div>
            </div>

            {/* Sort & Stock Toggle */}
            <div className="w-full md:w-auto flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer px-3 py-2 rounded-xl border border-base-300/50 bg-base-100/50 text-sm font-semibold">
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary checkbox-sm rounded"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                />
                <span>In Stock Only</span>
              </label>

              <div className="flex items-center gap-2 flex-1 md:flex-initial">
                <ArrowUpDown className="h-4.5 w-4.5 text-primary shrink-0" />
                <select
                  className="select select-bordered rounded-xl w-full md:w-52 glass-input text-sm h-11"
                  onChange={(e) => setSort(e.target.value)}
                  value={sort}
                  aria-label="Sort plants"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="low-to-high">Price: Low to High</option>
                  <option value="high-to-low">Price: High to Low</option>
                  <option value="name-asc">Name: A to Z</option>
                </select>
              </div>
            </div>
          </div>

          {/* Horizontal Category & Difficulty Filters */}
          <div className="pt-4 border-t border-base-300/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-base-content/95 mr-2">
                <SlidersHorizontal className="h-4.5 w-4.5 text-primary" />
                <span className="text-xs font-bold uppercase tracking-wider">Category:</span>
              </div>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => handleCategoryChange(cat)}
                  className={`btn text-xs h-9 min-h-0 rounded-full transition-all duration-300 font-bold px-4 border ${
                    category === cat
                      ? 'btn-primary border-transparent shadow-md'
                      : 'btn-ghost border-base-300 hover:bg-primary/10 hover:text-primary'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-base-content/75 mr-1">Care:</span>
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  onClick={() => setDifficulty(level)}
                  className={`btn text-xs h-8 min-h-0 rounded-full transition-all duration-200 font-semibold px-3.5 border ${
                    difficulty === level
                      ? 'bg-accent text-accent-content border-transparent shadow-sm'
                      : 'btn-ghost border-base-300 hover:bg-primary/10'
                  }`}
                >
                  {level}
                </button>
              ))}

              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="btn btn-ghost btn-xs h-8 rounded-full text-error hover:bg-error/10 gap-1 px-3 ml-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Plant Grid */}
        <main className="w-full">
          {filteredPlants.length > 0 ? (
            <div>
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {paginatedPlants.map((plant) => {
                  const isWishlisted = wishlistIds.includes(plant._id);
                  return (
                    <div
                      key={plant._id}
                      className="premium-card group cursor-pointer flex flex-col h-full shadow-md"
                      onClick={() => navigate(`/plant/${plant._id}`)}
                    >
                      {/* Image Area */}
                      <figure className="relative h-64 w-full overflow-hidden">
                        <img
                          src={plant.image}
                          alt={plant.name}
                          onError={(e) => {
                            e.currentTarget.src = PLANT_FALLBACK_IMAGE;
                          }}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute top-4 right-4 z-10">
                          <button
                            onClick={(e) => handleToggleWishlist(e, plant)}
                            className={`btn btn-circle btn-sm border-none shadow-md hover:scale-110 transition-all duration-300 ${
                              isWishlisted
                                ? 'bg-rose-500 text-white hover:bg-rose-600'
                                : 'bg-white/85 hover:bg-white text-rose-500'
                            }`}
                            aria-label={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                          >
                            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                        <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
                          <span className="badge badge-primary border-none shadow-sm font-bold text-xs px-3 py-2.5">
                            {plant.category}
                          </span>
                          {plant.stock === 0 && (
                            <span className="badge bg-error border-none text-white font-extrabold text-[11px] px-3 py-2 shadow-lg tracking-wider uppercase">
                              Out of Stock
                            </span>
                          )}
                          {plant.stock > 0 && plant.stock <= 5 && (
                            <span className="badge bg-warning border-none text-black font-extrabold text-[11px] px-3 py-2 shadow-lg tracking-wider uppercase">
                              Only {plant.stock} Left
                            </span>
                          )}
                        </div>
                      </figure>

                      {/* Content Details */}
                      <div className="p-6 bg-base-100 flex-grow flex flex-col justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-primary/75 text-xs font-semibold tracking-wider uppercase">
                              {plant.stock > 0 ? `${plant.stock} in stock` : 'Sold Out'}
                              {plant.numReviews > 0 && ` • ★ ${plant.averageRating.toFixed(1)} (${plant.numReviews})`}
                            </span>
                            <span
                              className={`badge badge-outline text-xs font-semibold px-2.5 py-2 ${
                                plant.careDifficulty === 'Easy'
                                  ? 'border-emerald-500 text-emerald-500'
                                  : plant.careDifficulty === 'Medium'
                                  ? 'border-amber-500 text-amber-500'
                                  : 'border-rose-500 text-rose-500'
                              }`}
                            >
                              {plant.careDifficulty} Care
                            </span>
                          </div>
                          <h2 className="text-xl font-bold text-base-content font-heading group-hover:text-primary transition-colors duration-200 mt-2">
                            {plant.name}
                          </h2>
                          <p className="text-base-content/75 text-sm leading-relaxed line-clamp-2 mt-1">
                            {plant.description}
                          </p>
                        </div>

                        <div className="flex justify-between items-center pt-4 border-t border-base-200">
                          <p className="text-2xl font-bold text-primary font-heading">₹{plant.price.toFixed(2)}</p>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              addToCart(plant);
                            }}
                            className="btn btn-primary btn-sm rounded-xl btn-premium px-4 py-2 font-semibold flex items-center gap-1.5 shadow-md disabled:bg-base-300 disabled:text-base-content/40 disabled:cursor-not-allowed border-none"
                            disabled={plant.stock === 0}
                          >
                            <ShoppingCart className="h-4 w-4" /> {plant.stock === 0 ? 'Sold Out' : 'Add'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex flex-wrap justify-center items-center gap-3 mt-12 pt-4">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => {
                      setCurrentPage((prev) => Math.max(prev - 1, 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn btn-outline rounded-xl px-4 py-2 border border-base-300 disabled:opacity-40"
                  >
                    Previous
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => {
                        setCurrentPage(page);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`btn rounded-xl w-9 h-9 text-sm font-bold transition-all duration-300 ${
                        currentPage === page
                          ? 'btn-primary shadow-md'
                          : 'btn-ghost hover:bg-primary/10 hover:text-primary'
                      }`}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => {
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn btn-outline rounded-xl px-4 py-2 border border-base-300 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-20 rounded-[24px] border border-base-300/40 glass-card space-y-4">
              <p className="text-base-content/70 text-lg font-medium">No plants found matching your filters.</p>
              {hasActiveFilters && (
                <button onClick={resetFilters} className="btn btn-primary btn-sm rounded-xl btn-premium px-5">
                  Clear All Filters
                </button>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Category;
