import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Heart,
  Sun,
  Droplet,
  Leaf,
  Bug,
  Thermometer,
  Wind,
  ShieldCheck,
  Award,
  Plus,
  Minus,
  Star,
  MessageSquarePlus,
} from 'lucide-react';
import { useAuth, useCart, useModal } from '../context/contexts';
import { apiFetch, PLANT_FALLBACK_IMAGE } from '../utils/api';

const PlantDetail = () => {
  const [plant, setPlant] = useState(null);
  const [relatedPlants, setRelatedPlants] = useState([]);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('Overview');

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { showPopup, showToast } = useModal();

  useEffect(() => {
    const fetchPlantData = async () => {
      setLoading(true);
      setError(null);
      setQuantity(1);
      setActiveTab('Overview');
      try {
        const plantData = await apiFetch(`/api/plants/${id}`);
        setPlant(plantData);

        const allPlants = await apiFetch(`/api/plants?category=${encodeURIComponent(plantData.category)}`);
        const filtered = allPlants.filter((p) => p._id !== id).slice(0, 3);
        setRelatedPlants(filtered);

        if (user?._id && user?.token) {
          try {
            const wishlistData = await apiFetch(`/api/wishlist/${user._id}`);
            const saved = (wishlistData.plants || []).some((p) => p._id === id);
            setIsWishlisted(saved);
          } catch {
            setIsWishlisted(false);
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchPlantData();
  }, [id, user]);

  const handleToggleWishlist = async () => {
    if (!user) {
      showPopup({
        title: 'Sign In Required',
        message: 'Please sign in to save plants to your wishlist.',
        type: 'error',
      });
      return;
    }

    try {
      if (isWishlisted) {
        await apiFetch('/api/wishlist', {
          method: 'DELETE',
          body: JSON.stringify({ plantId: plant._id }),
        });
        setIsWishlisted(false);
        showToast({
          title: 'Removed from Wishlist',
          message: `${plant.name} removed from your wishlist.`,
          type: 'info',
        });
      } else {
        await apiFetch('/api/wishlist', {
          method: 'POST',
          body: JSON.stringify({ plantId: plant._id }),
        });
        setIsWishlisted(true);
        showToast({
          title: 'Saved to Wishlist',
          message: `${plant.name} has been saved to your wishlist.`,
          type: 'success',
        });
      }
      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (err) {
      showToast({
        title: 'Error',
        message: err.message || 'Failed to update wishlist.',
        type: 'error',
      });
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      showPopup({
        title: 'Sign In Required',
        message: 'Please sign in to leave a review.',
        type: 'error',
      });
      return;
    }
    if (reviewComment.trim().length < 5) {
      showToast({
        title: 'Review Too Short',
        message: 'Please write at least 5 characters for your review.',
        type: 'error',
      });
      return;
    }

    try {
      setSubmittingReview(true);
      const updatedPlant = await apiFetch(`/api/plants/${plant._id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment.trim() }),
      });
      setPlant(updatedPlant);
      setReviewComment('');
      showToast({
        title: 'Review Saved',
        message: 'Thank you for sharing your feedback!',
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Review Failed',
        message: err.message || 'Could not submit your review.',
        type: 'error',
      });
    } finally {
      setSubmittingReview(false);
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
      <div className="text-center py-24 space-y-4 bg-base-100">
        <p className="text-error font-semibold text-lg">Error: {error}</p>
        <Link to="/category" className="btn btn-primary btn-sm rounded-xl">
          Back to Catalog
        </Link>
      </div>
    );
  }

  if (!plant) {
    return (
      <div className="text-center py-24 bg-base-100 font-semibold">
        Plant not found.
      </div>
    );
  }

  const careItems = [
    { key: 'Light', label: 'Light Requirement', icon: Sun, value: plant.careInstructions?.Light },
    { key: 'Watering', label: 'Watering Frequency', icon: Droplet, value: plant.careInstructions?.Watering },
    { key: 'Soil', label: 'Soil Potting Mix', icon: Leaf, value: plant.careInstructions?.Soil },
    { key: 'Temperature', label: 'Ideal Temperature', icon: Thermometer, value: plant.careInstructions?.Temperature },
    { key: 'Humidity', label: 'Humidity Climate', icon: Wind, value: plant.careInstructions?.Humidity },
    { key: 'Pests', label: 'Common Pests & Care', icon: Bug, value: plant.careInstructions?.Pests },
  ].filter((item) => item.value);

  const reviews = plant.reviews || [];
  const numReviews = plant.numReviews ?? reviews.length;
  const avgRating = plant.averageRating ?? 0;

  return (
    <div className="bg-base-100 min-h-screen py-16 px-4 sm:px-6 lg:px-8 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute top-1/3 left-10 w-96 h-96 rounded-full bg-primary/5 blur-[120px] pointer-events-none"></div>

      <div className="mx-auto max-w-7xl">
        {/* Breadcrumbs */}
        <div className="text-sm breadcrumbs mb-10 text-base-content/65 font-medium">
          <ul>
            <li><Link to="/" className="hover:text-primary transition-colors">Home</Link></li>
            <li><Link to="/category" className="hover:text-primary transition-colors">Catalog</Link></li>
            <li>
              <Link to={`/category?category=${encodeURIComponent(plant.category)}`} className="hover:text-primary transition-colors">
                {plant.category}
              </Link>
            </li>
            <li className="text-primary font-semibold">{plant.name}</li>
          </ul>
        </div>

        {/* Editorial layout split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Image Canvas */}
          <div className="lg:col-span-6 space-y-6">
            <div className="relative rounded-[32px] overflow-hidden bg-base-200 border border-base-300/40 shadow-xl group aspect-square flex items-center justify-center">
              <img
                src={plant.image}
                alt={plant.name}
                onError={(e) => {
                  e.currentTarget.src = PLANT_FALLBACK_IMAGE;
                }}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <span className="absolute top-6 left-6 badge badge-primary border-none shadow-md font-bold text-sm px-4 py-3">
                {plant.category}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-2 text-center">
              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300/20">
                <Award className="h-5 w-5 text-accent mx-auto mb-1.5" />
                <p className="font-bold text-xs text-base-content font-heading">Healthy Roots</p>
              </div>
              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300/20">
                <ShieldCheck className="h-5 w-5 text-accent mx-auto mb-1.5" />
                <p className="font-bold text-xs text-base-content font-heading">Secure Packaging</p>
              </div>
              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300/20">
                <Leaf className="h-5 w-5 text-accent mx-auto mb-1.5" />
                <p className="font-bold text-xs text-base-content font-heading">Organic Soil</p>
              </div>
            </div>
          </div>

          {/* Right Column: Plant Details */}
          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-primary font-bold text-sm tracking-wider uppercase">{plant.category}</span>
                <span
                  className={`badge font-bold text-sm px-3.5 py-2.5 shadow-sm border-none ${
                    plant.careDifficulty === 'Easy'
                      ? 'bg-emerald-500 text-white'
                      : plant.careDifficulty === 'Medium'
                      ? 'bg-amber-500 text-white'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {plant.careDifficulty} Care
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-base-content font-heading leading-tight">
                {plant.name}
              </h1>

              {/* Real Customer Rating Summary */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5 text-amber-500">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4.5 w-4.5 ${star <= Math.round(avgRating) ? 'fill-current' : 'opacity-30'}`}
                    />
                  ))}
                </div>
                <span className="text-sm font-medium text-base-content/70">
                  {numReviews > 0
                    ? `${avgRating.toFixed(1)} (${numReviews} review${numReviews === 1 ? '' : 's'})`
                    : 'No reviews yet'}
                </span>
              </div>

              <div className="pt-1">
                <p className="text-4xl font-bold text-primary font-heading">₹{plant.price.toFixed(2)}</p>
              </div>
            </div>

            {/* Nav Tabs for Overview vs Care */}
            <div className="tabs tabs-boxed bg-base-200 rounded-2xl p-1.5">
              <button
                onClick={() => setActiveTab('Overview')}
                className={`tab rounded-xl text-sm font-semibold h-10 w-1/2 transition-all duration-300 ${
                  activeTab === 'Overview' ? 'tab-active bg-primary text-white shadow-sm' : 'text-base-content/70 hover:text-primary'
                }`}
              >
                Overview &amp; Description
              </button>
              <button
                onClick={() => setActiveTab('Care')}
                className={`tab rounded-xl text-sm font-semibold h-10 w-1/2 transition-all duration-300 ${
                  activeTab === 'Care' ? 'tab-active bg-primary text-white shadow-sm' : 'text-base-content/70 hover:text-primary'
                }`}
              >
                Care Instructions ({careItems.length})
              </button>
            </div>

            {/* Tab Contents */}
            <div className="min-h-[160px] py-2">
              {activeTab === 'Overview' ? (
                <div className="space-y-5">
                  <p className="text-base-content/85 text-sm sm:text-base leading-relaxed">
                    {plant.description ||
                      'Cultivated organically in our greenhouse for strong root growth and resilient foliage.'}
                  </p>
                  <div className="pt-4 border-t border-base-200 grid grid-cols-2 gap-y-3 gap-x-6 text-sm text-base-content/80">
                    <div><b>Category:</b> {plant.category}</div>
                    <div><b>Care Level:</b> {plant.careDifficulty}</div>
                    <div><b>Pot Type:</b> Biodegradable Grower Pot</div>
                    <div><b>Availability:</b> {plant.stock > 0 ? `${plant.stock} units` : 'Sold Out'}</div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {careItems.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {careItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <div
                            key={item.key}
                            className="p-4 rounded-2xl bg-base-200 border border-base-300/40 flex items-start gap-4 hover:border-primary/25 transition-colors duration-300"
                          >
                            <div className="bg-primary/10 p-2.5 rounded-xl text-primary flex-shrink-0 mt-0.5">
                              <Icon className="h-5 w-5" />
                            </div>
                            <div className="space-y-1">
                              <p className="font-bold text-sm text-base-content font-heading">{item.label}</p>
                              <p className="text-base-content/75 text-sm leading-relaxed">{item.value}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-base-content/70 text-sm">
                      No specific care guidelines recorded for this plant yet. Keep in bright indirect light and water when the topsoil feels dry.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Stock indicator status */}
            <div className="pt-2">
              {plant.stock === 0 ? (
                <div className="flex items-center gap-2 text-rose-500 font-bold text-sm">
                  <span className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-pulse"></span>
                  <span>Currently Out of Stock</span>
                </div>
              ) : plant.stock <= 5 ? (
                <div className="flex items-center gap-2 text-amber-500 font-bold text-sm">
                  <span className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-pulse"></span>
                  <span>Limited Stock — Only {plant.stock} remaining!</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-500 font-bold text-sm">
                  <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                  <span>In Stock ({plant.stock} ready to dispatch)</span>
                </div>
              )}
            </div>

            {/* Quantity & Action buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-base-300/40">
              {plant.stock > 0 && (
                <div className="flex items-center justify-between sm:justify-center gap-2 px-3 h-14 rounded-2xl bg-base-200 border border-base-300/40 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="btn btn-ghost btn-circle btn-sm"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={15} />
                  </button>
                  <span className="w-8 text-center font-bold text-base">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(plant.stock, q + 1))}
                    disabled={quantity >= plant.stock}
                    className="btn btn-ghost btn-circle btn-sm"
                    aria-label="Increase quantity"
                  >
                    <Plus size={15} />
                  </button>
                </div>
              )}

              <button
                onClick={() => addToCart(plant, quantity)}
                className="btn btn-primary h-14 text-sm font-semibold rounded-2xl flex-grow btn-premium shadow-md flex items-center justify-center gap-2 disabled:bg-base-300 disabled:text-base-content/40 disabled:cursor-not-allowed border-none"
                disabled={plant.stock === 0}
              >
                <ShoppingCart className="h-5 w-5" /> {plant.stock === 0 ? 'Out of Stock' : 'Add to Shopping Bag'}
              </button>

              <button
                onClick={handleToggleWishlist}
                className={`btn h-14 text-sm font-semibold rounded-2xl flex-grow sm:flex-grow-0 sm:w-48 btn-premium flex items-center justify-center gap-2 transition-all duration-300 ${
                  isWishlisted
                    ? 'bg-rose-500/10 border-rose-500 text-rose-500 hover:bg-rose-500/20'
                    : 'btn-outline border-base-300 hover:bg-base-200'
                }`}
              >
                <Heart className={`h-5 w-5 text-rose-500 ${isWishlisted ? 'fill-current' : ''}`} />
                {isWishlisted ? 'Saved' : 'Wishlist'}
              </button>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <section className="mt-24 pt-14 border-t border-base-300/40">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Write a Review */}
            <div className="lg:col-span-5 p-6 sm:p-8 rounded-[28px] border border-base-300/40 bg-base-200/40 glass-card space-y-5">
              <div className="space-y-1">
                <h2 className="text-xl font-bold font-heading text-base-content flex items-center gap-2">
                  <MessageSquarePlus className="h-5 w-5 text-primary" /> Share Your Review
                </h2>
                <p className="text-xs text-base-content/65">
                  Tell fellow plant parents how this {plant.name} arrived and grew for you.
                </p>
              </div>

              {user ? (
                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-base-content/75">Rating</label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          className="p-1 text-amber-500 hover:scale-110 transition-transform"
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star className={`h-6 w-6 ${star <= reviewRating ? 'fill-current' : 'opacity-30'}`} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-control space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-base-content/75">Your Review</label>
                    <textarea
                      rows={3}
                      placeholder="Healthy roots, safe packaging, thriving on my balcony..."
                      className="textarea textarea-bordered w-full rounded-xl glass-input text-sm"
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="btn btn-primary h-11 px-6 rounded-xl btn-premium text-sm font-semibold w-full"
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              ) : (
                <div className="p-4 rounded-2xl bg-base-100/60 border border-base-300/40 text-sm space-y-3 flex flex-col items-center justify-center">
                  <p className="text-base-content/75">Sign in to write a review for {plant.name}.</p>
                  <Link to="/login" className="btn btn-primary btn-sm rounded-xl w-30">
                    Sign In
                  </Link>
                </div>
              )}
            </div>

            {/* Reviews List */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold font-heading text-base-content">
                  Customer Reviews ({numReviews})
                </h2>
                {numReviews > 0 && (
                  <span className="badge bg-amber-500/15 text-amber-500 border-none font-bold px-3 py-2.5">
                    ★ {avgRating.toFixed(1)} / 5
                  </span>
                )}
              </div>

              {reviews.length === 0 ? (
                <div className="p-8 rounded-[24px] border border-dashed border-base-300/60 text-center text-sm text-base-content/65">
                  No reviews yet. Be the first to review {plant.name}!
                </div>
              ) : (
                <div className="space-y-4">
                  {[...reviews]
                    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                    .map((rev, idx) => (
                      <div
                        key={rev._id || idx}
                        className="p-5 rounded-2xl border border-base-300/40 bg-base-200/40 glass-card space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-base-content font-heading">{rev.fullname}</span>
                          <div className="flex items-center gap-0.5 text-amber-500">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star key={s} className={`h-3.5 w-3.5 ${s <= rev.rating ? 'fill-current' : 'opacity-25'}`} />
                            ))}
                          </div>
                        </div>
                        <p className="text-sm text-base-content/80 leading-relaxed">{rev.comment}</p>
                        {rev.createdAt && (
                          <p className="text-[11px] text-base-content/50">
                            {new Date(rev.createdAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Related Plants */}
        {relatedPlants.length > 0 && (
          <section className="mt-24 pt-16 border-t border-base-300/40">
            <div className="text-center max-w-xl mx-auto mb-14 space-y-2">
              <span className="text-primary font-bold text-sm tracking-wider uppercase font-heading">Handpicked Pairings</span>
              <h2 className="text-3xl font-bold text-base-content font-heading">You Might Also Like</h2>
              <p className="text-base-content/75 text-sm">Complementary plants from the {plant.category} collection.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {relatedPlants.map((related) => (
                <div
                  key={related._id}
                  className="premium-card group cursor-pointer flex flex-col h-full shadow-md"
                  onClick={() => navigate(`/plant/${related._id}`)}
                >
                  <figure className="relative h-64 w-full overflow-hidden">
                    <img
                      src={related.image}
                      alt={related.name}
                      onError={(e) => {
                        e.currentTarget.src = PLANT_FALLBACK_IMAGE;
                      }}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </figure>
                  <div className="p-6 bg-base-100 flex-grow flex flex-col justify-between gap-4">
                    <div className="space-y-1">
                      <span className="text-primary font-semibold text-xs tracking-wider uppercase">{related.category}</span>
                      <h3 className="text-xl font-bold text-base-content font-heading group-hover:text-primary transition-colors duration-200 mt-1">
                        {related.name}
                      </h3>
                    </div>
                    <div className="flex justify-between items-center pt-4 border-t border-base-200">
                      <p className="text-xl font-bold text-primary font-heading">₹{related.price.toFixed(2)}</p>
                      <span className="btn btn-ghost hover:bg-primary/10 text-primary btn-sm rounded-xl font-semibold">
                        View Plant
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default PlantDetail;
