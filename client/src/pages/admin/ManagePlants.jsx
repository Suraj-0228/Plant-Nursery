import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Edit, Trash2, Leaf, LayoutGrid, IndianRupee, Image, Star, Sparkles, X, Search } from 'lucide-react';
import { useModal } from '../../context/contexts';
import { apiFetch, PLANT_FALLBACK_IMAGE } from '../../utils/api';

const EMPTY_CARE = {
  Light: '',
  Watering: '',
  Soil: '',
  Temperature: '',
  Humidity: '',
  Pests: '',
};

const EMPTY_PLANT = {
  name: '',
  category: 'Indoor',
  price: '',
  costPrice: '',
  description: '',
  image: '',
  careDifficulty: 'Easy',
  stock: 50,
  careInstructions: { ...EMPTY_CARE },
};

const ManagePlants = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [lowStockOnly, setLowStockOnly] = useState(searchParams.get('filter') === 'low-stock');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [currentPlant, setCurrentPlant] = useState(null);
  const [newPlant, setNewPlant] = useState(EMPTY_PLANT);
  const { showPopup } = useModal();
  const [currentPage, setCurrentPage] = useState(1);
  const plantsPerPage = 8;
  const [errors, setErrors] = useState({});

  const validateForm = (plantData) => {
    const err = {};
    if (!plantData.name || !plantData.name.trim()) {
      err.name = 'Plant Name is required';
    }
    if (plantData.price === undefined || plantData.price === null || plantData.price === '' || isNaN(plantData.price)) {
      err.price = 'Price is required';
    } else if (Number(plantData.price) <= 0) {
      err.price = 'Price must be a positive value';
    }
    if (
      plantData.costPrice === undefined ||
      plantData.costPrice === null ||
      plantData.costPrice === '' ||
      isNaN(plantData.costPrice)
    ) {
      err.costPrice = 'Cost price is required';
    } else if (Number(plantData.costPrice) < 0) {
      err.costPrice = 'Cost price must be 0 or greater';
    }
    if (plantData.stock === undefined || plantData.stock === null || plantData.stock === '' || isNaN(plantData.stock)) {
      err.stock = 'Stock level is required';
    } else if (Number(plantData.stock) < 0) {
      err.stock = 'Stock must be 0 or greater';
    }
    if (!plantData.image || !plantData.image.trim()) {
      err.image = 'Image URL is required';
    } else if (!/^https?:\/\/.+/.test(plantData.image.trim())) {
      err.image = 'Image URL must start with http:// or https://';
    }
    if (!plantData.description || !plantData.description.trim()) {
      err.description = 'Description is required';
    } else if (plantData.description.trim().length < 10) {
      err.description = 'Description must be at least 10 characters';
    }
    return err;
  };

  const fetchPlants = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/api/plants');
      setPlants(Array.isArray(data) ? data : []);
    } catch (err) {
      showPopup({
        title: 'Load Error',
        message: err.message || 'Failed to load plant catalog.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [showPopup]);

  useEffect(() => {
    fetchPlants();
  }, [fetchPlants]);

  useEffect(() => {
    setLowStockOnly(searchParams.get('filter') === 'low-stock');
  }, [searchParams]);

  const filteredPlants = plants.filter((p) => {
    if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
    if (lowStockOnly && (p.stock ?? 0) > 5) return false;
    if (searchTerm.trim() && !p.name.toLowerCase().includes(searchTerm.trim().toLowerCase())) return false;
    return true;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, lowStockOnly]);

  const handleAddModal = () => {
    setErrors({});
    setNewPlant(EMPTY_PLANT);
    setShowAddModal(true);
  };

  const handleEditModal = (plant) => {
    setErrors({});
    setCurrentPlant({
      ...plant,
      costPrice: plant.costPrice ?? 0,
      careInstructions: { ...EMPTY_CARE, ...(plant.careInstructions || {}) },
    });
    setShowEditModal(true);
  };

  const handleDelete = (id) => {
    showPopup({
      title: 'Delete Plant',
      message: 'Are you sure you want to delete this plant listing?',
      type: 'confirm',
      onConfirm: async () => {
        try {
          await apiFetch(`/api/plants/${id}`, { method: 'DELETE' });
          fetchPlants();
          showPopup({
            title: 'Deleted',
            message: 'The plant listing has been removed.',
            type: 'success',
          });
        } catch (err) {
          showPopup({
            title: 'Delete Failed',
            message: err.message || 'Could not delete plant.',
            type: 'error',
          });
        }
      },
    });
  };

  const handleAddPlant = async (e) => {
    e.preventDefault();
    const err = validateForm(newPlant);
    if (Object.keys(err).length > 0) {
      setErrors(err);
      return;
    }
    setErrors({});

    try {
      await apiFetch('/api/plants', {
        method: 'POST',
        body: JSON.stringify({
          ...newPlant,
          price: Number(newPlant.price),
          costPrice: Number(newPlant.costPrice || 0),
          stock: Number(newPlant.stock),
        }),
      });
      showPopup({
        title: 'Plant Added',
        message: 'New plant added to the catalog.',
        type: 'success',
      });
      setNewPlant(EMPTY_PLANT);
      setShowAddModal(false);
      fetchPlants();
    } catch (error) {
      showPopup({
        title: 'Save Failed',
        message: error.message || 'Could not create plant.',
        type: 'error',
      });
    }
  };

  const handleUpdatePlant = async (e) => {
    e.preventDefault();
    const err = validateForm(currentPlant);
    if (Object.keys(err).length > 0) {
      setErrors(err);
      return;
    }
    setErrors({});

    try {
      await apiFetch(`/api/plants/${currentPlant._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...currentPlant,
          price: Number(currentPlant.price),
          costPrice: Number(currentPlant.costPrice || 0),
          stock: Number(currentPlant.stock),
        }),
      });
      showPopup({
        title: 'Plant Updated',
        message: 'Plant details updated successfully.',
        type: 'success',
      });
      setShowEditModal(false);
      fetchPlants();
    } catch (error) {
      showPopup({
        title: 'Update Failed',
        message: error.message || 'Could not update plant.',
        type: 'error',
      });
    }
  };

  const activeFormPlant = showEditModal ? currentPlant : newPlant;
  const updateActiveForm = (patch) => {
    if (showEditModal) {
      setCurrentPlant((prev) => ({ ...prev, ...patch }));
    } else {
      setNewPlant((prev) => ({ ...prev, ...patch }));
    }
  };

  const totalPages = Math.ceil(filteredPlants.length / plantsPerPage);

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-base-200/50 p-6 rounded-3xl border border-base-300/40 glass-card">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold font-heading text-base-content flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" /> Plant Catalog Management
          </h1>
          <p className="text-base-content/70 text-sm">Add, update, restock, or remove nursery plants.</p>
        </div>
        <button
          className="btn btn-primary h-11 px-5 rounded-xl btn-premium text-sm font-semibold shadow-md flex items-center gap-1.5"
          onClick={handleAddModal}
        >
          <Plus className="w-5 h-5" /> Add Plant
        </button>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-base-200/40 p-4 rounded-2xl border border-base-300/30">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/40" />
          <input
            type="text"
            placeholder="Search plant name..."
            className="input input-bordered w-full pl-10 h-10 rounded-xl glass-input text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          {['All', 'Indoor', 'Outdoor', 'Herbs & Vegetables', 'Flowers'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`btn btn-xs h-8 rounded-xl px-3 font-semibold ${
                categoryFilter === cat ? 'btn-primary' : 'btn-ghost text-base-content/75'
              }`}
            >
              {cat}
            </button>
          ))}
          <button
            onClick={() => {
              const next = !lowStockOnly;
              setLowStockOnly(next);
              if (next) {
                setSearchParams({ filter: 'low-stock' });
              } else {
                searchParams.delete('filter');
                setSearchParams(searchParams);
              }
            }}
            className={`btn btn-xs h-8 rounded-xl px-3 font-semibold ${
              lowStockOnly ? 'bg-amber-500 text-black border-none' : 'btn-ghost text-amber-400'
            }`}
          >
            Low Stock (≤ 5)
          </button>
        </div>
      </div>

      {/* Database Table view */}
      <div className="rounded-[28px] border border-base-300/40 bg-base-200/50 p-6 glass-card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table w-full text-base-content">
              <thead>
                <tr className="border-b border-base-300/60 text-sm font-bold text-base-content/70">
                  <th className="py-4">No.</th>
                  <th>Plant</th>
                  <th>Category</th>
                  <th>Selling Price</th>
                  <th>Cost Price</th>
                  <th>Unit Profit</th>
                  <th>Stock</th>
                  <th>Difficulty</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-300/30">
                {filteredPlants
                  .slice((currentPage - 1) * plantsPerPage, currentPage * plantsPerPage)
                  .map((plant, index) => {
                    const globalIndex = (currentPage - 1) * plantsPerPage + index;
                    const stockVal = plant.stock ?? 50;
                    const costVal = Number(plant.costPrice || 0);
                    const hasCost = costVal > 0;
                    const unitProfit = plant.price - costVal;
                    const marginPct = plant.price > 0 ? (unitProfit / plant.price) * 100 : 0;
                    return (
                      <tr key={plant._id} className="hover:bg-primary/5 transition-colors duration-200 text-sm">
                        <td className="py-4 font-bold text-base-content/50">{globalIndex + 1}</td>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="avatar">
                              <div className="w-12 h-12 rounded-xl bg-base-100 border border-base-300/30 flex items-center justify-center overflow-hidden">
                                <img
                                  src={plant.image}
                                  alt={plant.name}
                                  onError={(e) => {
                                    e.currentTarget.src = PLANT_FALLBACK_IMAGE;
                                  }}
                                  className="object-cover w-full h-full"
                                />
                              </div>
                            </div>
                            <span className="font-bold text-base-content font-heading text-base">{plant.name}</span>
                          </div>
                        </td>
                        <td>
                          <span className="badge bg-primary/10 text-primary border-none font-bold text-xs px-2.5 py-1.5 rounded-lg">
                            {plant.category}
                          </span>
                        </td>
                        <td className="font-bold text-base-content font-heading text-base">₹{plant.price.toFixed(2)}</td>
                        <td className="font-semibold text-base-content/80">
                          {hasCost ? (
                            `₹${costVal.toFixed(2)}`
                          ) : (
                            <span className="badge bg-amber-500/15 text-amber-400 border-none text-xs font-semibold">
                              Not set
                            </span>
                          )}
                        </td>
                        <td>
                          {!hasCost ? (
                            <span className="text-xs text-base-content/50">—</span>
                          ) : (
                            <span
                              className={`badge border-none font-bold text-xs px-2.5 py-1.5 rounded-lg ${
                                unitProfit > 0
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : unitProfit < 0
                                  ? 'bg-error/15 text-error'
                                  : 'bg-amber-500/15 text-amber-400'
                              }`}
                            >
                              {unitProfit >= 0 ? '+' : '-'}₹{Math.abs(unitProfit).toFixed(2)} ({marginPct.toFixed(0)}%)
                            </span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`font-semibold ${
                              stockVal === 0 ? 'text-error' : stockVal <= 5 ? 'text-amber-400' : 'text-base-content/85'
                            }`}
                          >
                            {stockVal} units
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge border-none font-bold text-xs px-2.5 py-1.5 rounded-lg ${
                              plant.careDifficulty === 'Easy'
                                ? 'bg-emerald-500/10 text-emerald-500'
                                : plant.careDifficulty === 'Medium'
                                ? 'bg-amber-500/10 text-amber-500'
                                : 'bg-rose-500/10 text-rose-500'
                            }`}
                          >
                            {plant.careDifficulty}
                          </span>
                        </td>
                        <td className="text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              className="btn btn-ghost btn-circle btn-sm hover:bg-primary/10 hover:text-primary text-base-content/70 transition-colors"
                              onClick={() => handleEditModal(plant)}
                              aria-label={`Edit ${plant.name}`}
                            >
                              <Edit className="w-4.5 h-4.5" />
                            </button>
                            <button
                              className="btn btn-ghost btn-circle btn-sm hover:bg-error/10 hover:text-error text-base-content/70 transition-colors"
                              onClick={() => handleDelete(plant._id)}
                              aria-label={`Delete ${plant.name}`}
                            >
                              <Trash2 className="w-4.5 h-4.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-3 mt-6 pt-4 border-t border-base-300/30">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              className="btn btn-outline rounded-xl px-4 py-2 border border-base-300 disabled:opacity-40"
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`btn rounded-xl w-9 h-9 text-sm font-bold transition-all duration-300 ${
                  currentPage === page ? 'btn-primary shadow-md' : 'btn-ghost hover:bg-primary/10 hover:text-primary'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              className="btn btn-outline rounded-xl px-4 py-2 border border-base-300 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Add / Edit Modals */}
      {(showAddModal || showEditModal) && activeFormPlant && (
        <div className="modal modal-open bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 transition-all duration-300">
          <div className="p-6 sm:p-8 rounded-[32px] border border-base-300/40 bg-base-100 max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl relative glass-card animate-fade-in-up space-y-4 overflow-hidden">
            <button
              onClick={() => {
                setShowAddModal(false);
                setShowEditModal(false);
              }}
              className="absolute top-6 right-6 btn btn-ghost btn-circle btn-sm text-base-content/60 hover:bg-base-200"
            >
              <X size={18} />
            </button>

            <div className="text-center space-y-1 flex-shrink-0">
              <h3 className="text-2xl font-extrabold text-base-content font-heading tracking-tight">
                {showAddModal ? 'Add New Plant' : 'Edit Plant'}
              </h3>
              <p className="text-sm text-base-content/65">Enter plant specifications below.</p>
            </div>

            <form
              onSubmit={showAddModal ? handleAddPlant : handleUpdatePlant}
              className="flex flex-col flex-grow overflow-hidden space-y-4"
            >
              <div className="flex-grow overflow-y-auto space-y-4 pr-1.5 py-1">
                {/* Name */}
                <div className="form-control w-full space-y-2">
                  <label className="text-sm font-semibold text-base-content/85 ml-1">Plant Name</label>
                  <div className="relative">
                    <Leaf className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-base-content/40" />
                    <input
                      type="text"
                      placeholder="Plant name (e.g. Lavender)"
                      className={`input input-bordered w-full pl-12 pr-4 rounded-xl glass-input text-sm h-11 mt-1 ${errors.name ? 'border-error/60 focus:border-error' : ''}`}
                      value={activeFormPlant.name}
                      onChange={(e) => updateActiveForm({ name: e.target.value })}
                    />
                  </div>
                  {errors.name && <span className="text-error text-xs ml-1 block">{errors.name}</span>}
                </div>

                {/* Category & Care Difficulty */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="form-control w-full space-y-2">
                    <label className="text-sm font-semibold text-base-content/85 ml-1">Category</label>
                    <div className="relative">
                      <LayoutGrid className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-base-content/40" />
                      <select
                        className="select select-bordered w-full pl-12 rounded-xl glass-input text-sm h-11 mt-1"
                        value={activeFormPlant.category}
                        onChange={(e) => updateActiveForm({ category: e.target.value })}
                      >
                        <option>Indoor</option>
                        <option>Outdoor</option>
                        <option>Herbs &amp; Vegetables</option>
                        <option>Flowers</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-control w-full space-y-2">
                    <label className="text-sm font-semibold text-base-content/85 ml-1">Care Difficulty</label>
                    <div className="relative">
                      <Star className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-base-content/40" />
                      <select
                        className="select select-bordered w-full pl-12 rounded-xl glass-input text-sm h-11 mt-1"
                        value={activeFormPlant.careDifficulty}
                        onChange={(e) => updateActiveForm({ careDifficulty: e.target.value })}
                      >
                        <option>Easy</option>
                        <option>Medium</option>
                        <option>Hard</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Selling Price, Cost Price & Stock */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="form-control w-full space-y-2">
                    <label className="text-sm font-semibold text-base-content/85 ml-1">Selling Price (INR)</label>
                    <div className="relative">
                      <IndianRupee className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/40" />
                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        placeholder="Selling price"
                        className={`input input-bordered w-full pl-10 pr-3 rounded-xl glass-input text-sm h-11 mt-1 ${errors.price ? 'border-error/60 focus:border-error' : ''}`}
                        value={activeFormPlant.price}
                        onChange={(e) => updateActiveForm({ price: e.target.value })}
                      />
                    </div>
                    {errors.price && <span className="text-error text-xs ml-1 block">{errors.price}</span>}
                  </div>

                  <div className="form-control w-full space-y-2">
                    <label className="text-sm font-semibold text-base-content/85 ml-1">Cost Price (INR)</label>
                    <div className="relative">
                      <IndianRupee className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/40" />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Cost per unit"
                        className={`input input-bordered w-full pl-10 pr-3 rounded-xl glass-input text-sm h-11 mt-1 ${errors.costPrice ? 'border-error/60 focus:border-error' : ''}`}
                        value={activeFormPlant.costPrice ?? ''}
                        onChange={(e) => updateActiveForm({ costPrice: e.target.value })}
                      />
                    </div>
                    {errors.costPrice && <span className="text-error text-xs ml-1 block">{errors.costPrice}</span>}
                  </div>

                  <div className="form-control w-full space-y-2">
                    <label className="text-sm font-semibold text-base-content/85 ml-1">Inventory Stock</label>
                    <div className="relative">
                      <LayoutGrid className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/40" />
                      <input
                        type="number"
                        min="0"
                        placeholder="Stock quantity"
                        className={`input input-bordered w-full pl-10 pr-3 rounded-xl glass-input text-sm h-11 mt-1 ${errors.stock ? 'border-error/60 focus:border-error' : ''}`}
                        value={activeFormPlant.stock}
                        onChange={(e) => updateActiveForm({ stock: e.target.value })}
                      />
                    </div>
                    {errors.stock && <span className="text-error text-xs ml-1 block">{errors.stock}</span>}
                  </div>
                </div>

                {/* Live Unit Margin Preview */}
                {(() => {
                  const sp = Number(activeFormPlant.price || 0);
                  const cp = Number(activeFormPlant.costPrice || 0);
                  if (sp <= 0) return null;
                  const unitProfit = sp - cp;
                  const marginPct = (unitProfit / sp) * 100;
                  const isLoss = cp > 0 && unitProfit < 0;
                  const isZero = cp > 0 && unitProfit === 0;
                  return (
                    <div
                      className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                        isLoss
                          ? 'bg-error/10 border-error/30 text-error'
                          : isZero
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      }`}
                    >
                      <span className="font-semibold">
                        {cp <= 0
                          ? 'Enter unit cost price to track true product profit.'
                          : isLoss
                          ? `Loss Alert: Selling below cost by ₹${Math.abs(unitProfit).toFixed(2)} per unit`
                          : isZero
                          ? 'Break-Even: Selling price equals cost price (0% margin)'
                          : `Estimated Unit Profit: +₹${unitProfit.toFixed(2)} (${marginPct.toFixed(1)}% margin)`}
                      </span>
                    </div>
                  );
                })()}

                {/* Image URL */}
                <div className="form-control w-full space-y-2">
                  <label className="text-sm font-semibold text-base-content/85 ml-1">Image URL</label>
                  <div className="relative">
                    <Image className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-base-content/40" />
                    <input
                      type="text"
                      placeholder="https://..."
                      className={`input input-bordered w-full pl-12 pr-4 rounded-xl glass-input text-sm h-11 mt-1 ${errors.image ? 'border-error/60 focus:border-error' : ''}`}
                      value={activeFormPlant.image}
                      onChange={(e) => updateActiveForm({ image: e.target.value })}
                    />
                  </div>
                  {errors.image && <span className="text-error text-xs ml-1 block">{errors.image}</span>}
                </div>

                {/* Description */}
                <div className="form-control w-full space-y-2">
                  <label className="text-sm font-semibold text-base-content/85 ml-1">Description</label>
                  <textarea
                    placeholder="Foliage, growth rate details..."
                    className={`textarea textarea-bordered w-full rounded-xl glass-input text-sm h-24 mt-1 ${errors.description ? 'border-error/60 focus:border-error' : ''}`}
                    value={activeFormPlant.description}
                    onChange={(e) => updateActiveForm({ description: e.target.value })}
                  ></textarea>
                  {errors.description && <span className="text-error text-xs ml-1 block">{errors.description}</span>}
                </div>

                {/* Optional Care Instructions */}
                <div className="pt-2 border-t border-base-300/40 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-base-content/70">
                    Care Instructions (Optional)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Object.keys(EMPTY_CARE).map((field) => (
                      <div key={field} className="form-control space-y-1">
                        <label className="text-xs font-semibold text-base-content/75 ml-1">{field}</label>
                        <input
                          type="text"
                          placeholder={`${field} guidance...`}
                          className="input input-bordered w-full rounded-xl glass-input text-xs h-9"
                          value={activeFormPlant.careInstructions?.[field] || ''}
                          onChange={(e) =>
                            updateActiveForm({
                              careInstructions: {
                                ...(activeFormPlant.careInstructions || EMPTY_CARE),
                                [field]: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 flex justify-end gap-3 border-t border-base-300/40 flex-shrink-0">
                <button
                  type="button"
                  className="btn btn-ghost hover:bg-base-200 text-sm font-semibold rounded-xl h-11 px-5"
                  onClick={() => {
                    setShowAddModal(false);
                    setShowEditModal(false);
                    setErrors({});
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary h-11 px-6 rounded-xl btn-premium text-sm font-semibold shadow-md">
                  {showAddModal ? 'Add Plant' : 'Update Plant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagePlants;
