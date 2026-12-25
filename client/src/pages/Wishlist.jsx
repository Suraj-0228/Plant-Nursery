import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingCart, Heart, ArrowLeft } from 'lucide-react';
import { useAuth, useCart, useModal } from '../context/contexts';
import { apiFetch, PLANT_FALLBACK_IMAGE } from '../utils/api';

const Wishlist = () => {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useModal();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchWishlist = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const data = await apiFetch(`/api/wishlist/${user._id}`);
        setWishlist(data.plants || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchWishlist();
  }, [user]);

  const handleRemove = async (e, plant) => {
    e.stopPropagation();
    try {
      await apiFetch('/api/wishlist', {
        method: 'DELETE',
        body: JSON.stringify({ plantId: plant._id }),
      });
      setWishlist((prev) => prev.filter((p) => p._id !== plant._id));
      window.dispatchEvent(new Event('wishlistUpdated'));
      showToast({
        title: 'Removed',
        message: `${plant.name} removed from your wishlist.`,
        type: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Error',
        message: err.message || 'Failed to remove item from wishlist.',
        type: 'error',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-base-100">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-24 text-error bg-base-100 font-semibold">
        Error loading wishlist: {error}
      </div>
    );
  }

  return (
    <div className="bg-base-100 min-h-screen py-16 px-4 sm:px-6 lg:px-8 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute top-10 left-10 w-96 h-96 rounded-full bg-primary/5 blur-[120px] pointer-events-none"></div>

      <div className="mx-auto max-w-7xl relative">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-12">
          <div className="space-y-2">
            <span className="text-primary font-bold text-sm tracking-wider uppercase">Saved Collection</span>
            <h1 className="text-4xl font-extrabold tracking-tight text-base-content font-heading">My Wishlist</h1>
            <p className="text-base-content/75 text-sm">
              Keep track of the plants you love and move them to your bag whenever you&apos;re ready.
            </p>
          </div>
          <Link to="/category" className="btn btn-outline border-base-300 rounded-xl h-11 px-5 text-sm font-semibold flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" /> Continue Shopping
          </Link>
        </div>

        {wishlist.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {wishlist.map((plant) => (
              <div
                key={plant._id}
                onClick={() => navigate(`/plant/${plant._id}`)}
                className="premium-card group cursor-pointer flex flex-col h-full shadow-md"
              >
                <figure className="relative h-60 w-full overflow-hidden">
                  <img
                    src={plant.image}
                    alt={plant.name}
                    onError={(e) => {
                      e.currentTarget.src = PLANT_FALLBACK_IMAGE;
                    }}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
                    <span className="badge badge-primary border-none shadow-sm font-bold text-xs px-3 py-2">
                      {plant.category}
                    </span>
                    {plant.stock === 0 && (
                      <span className="badge bg-error border-none text-white font-extrabold text-[11px] px-2.5 py-2 shadow">
                        Out of Stock
                      </span>
                    )}
                    {plant.stock > 0 && plant.stock <= 5 && (
                      <span className="badge bg-warning border-none text-black font-extrabold text-[11px] px-2.5 py-2 shadow">
                        Only {plant.stock} Left
                      </span>
                    )}
                  </div>
                </figure>

                <div className="p-5 bg-base-100 flex-grow flex flex-col justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-base-content font-heading group-hover:text-primary transition-colors truncate">
                      {plant.name}
                    </h2>
                    <p className="text-xs text-base-content/65 mt-1">{plant.careDifficulty} Care</p>
                  </div>

                  <div className="flex justify-between items-center pt-3 border-t border-base-200">
                    <p className="text-xl font-bold text-primary font-heading">₹{plant.price.toFixed(2)}</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(plant);
                        }}
                        disabled={plant.stock === 0}
                        className="btn btn-primary btn-sm rounded-xl btn-premium px-3 disabled:bg-base-300 disabled:text-base-content/40 border-none"
                        title={plant.stock === 0 ? 'Out of stock' : 'Add to bag'}
                      >
                        <ShoppingCart className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleRemove(e, plant)}
                        className="btn btn-ghost btn-sm rounded-xl text-error hover:bg-error/10"
                        title="Remove from wishlist"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center p-16 rounded-[32px] border border-base-300/40 glass-card max-w-lg mx-auto space-y-6">
            <div className="bg-rose-500/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto text-rose-500">
              <Heart size={36} />
            </div>
            <h2 className="text-2xl font-bold font-heading text-base-content">Your wishlist is empty</h2>
            <p className="text-base-content/75 text-sm max-w-xs mx-auto">
              Save your favorite plants while browsing so you can easily revisit and add them to your bag later.
            </p>
            <Link
              to="/category"
              className="btn btn-primary h-12 px-6 rounded-xl btn-premium text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              Browse Plants
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Wishlist;
