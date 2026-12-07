import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Sprout,
  Droplets,
  Calendar,
} from 'lucide-react';
import { plantApi, plotApi, getErrorMessage } from '../services/api';
import useToast from '../hooks/useToast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatDate, toInputDate } from '../utils/formatters';

const PLANT_CATEGORIES = ['Vegetable', 'Fruit', 'Herb', 'Flower', 'Shrub', 'Cover Crop'];
const WATERING_FREQUENCIES = ['Daily', 'Every 2 Days', 'Twice Weekly', 'Weekly', 'Bi-weekly', 'As Needed'];
const GROWTH_STATUSES = ['Seedling', 'Growing', 'Flowering', 'Fruiting', 'Ready to Harvest', 'Harvested'];

const todayISO = () => new Date().toISOString().split('T')[0];

const INITIAL_FORM = {
  name: '',
  category: 'Vegetable',
  plot: '',
  plantingDate: todayISO(),
  expectedHarvestDate: todayISO(),
  wateringFrequency: 'Every 2 Days',
  growthStatus: 'Seedling',
  notes: '',
};

export default function PlantRecords() {
  const [plants, setPlants] = useState([]);
  const [plots, setPlots] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [growthFilter, setGrowthFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toast = useToast();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [plantsData, plotsData] = await Promise.all([
        plantApi.getAll({
          search: search || undefined,
          category: categoryFilter !== 'All' ? categoryFilter : undefined,
          growthStatus: growthFilter !== 'All' ? growthFilter : undefined,
        }),
        plotApi.getAll(),
      ]);
      setPlants(plantsData);
      setPlots(plotsData);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load plant records.'));
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, growthFilter, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCreateModal = () => {
    setEditingPlant(null);
    setForm({ ...INITIAL_FORM, plot: plots[0]?._id || '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (plant) => {
    setEditingPlant(plant);
    setForm({
      name: plant.name || '',
      category: plant.category || 'Vegetable',
      plot: plant.plot?._id || '',
      plantingDate: toInputDate(plant.plantingDate),
      expectedHarvestDate: toInputDate(plant.expectedHarvestDate),
      wateringFrequency: plant.wateringFrequency || 'Every 2 Days',
      growthStatus: plant.growthStatus || 'Seedling',
      notes: plant.notes || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      errs.name = 'Plant name is required (min 2 characters).';
    }
    if (!form.plot) errs.plot = 'Please select an associated garden plot.';
    if (!form.plantingDate) errs.plantingDate = 'Planting date is required.';
    if (!form.expectedHarvestDate) errs.expectedHarvestDate = 'Expected harvest date is required.';
    if (
      form.plantingDate &&
      form.expectedHarvestDate &&
      new Date(form.expectedHarvestDate) < new Date(form.plantingDate)
    ) {
      errs.expectedHarvestDate = 'Expected harvest date must be on or after the planting date.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      if (editingPlant) {
        const res = await plantApi.update(editingPlant._id, form);
        toast.success(res.message || 'Plant record updated.');
      } else {
        const res = await plantApi.create(form);
        toast.success(res.message || 'Plant record added.');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save plant record.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await plantApi.remove(deleteTarget._id);
      toast.success(res.message || 'Plant record deleted.');
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete plant record.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Plant Records</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track crops, watering schedules, growth stages, and expected harvest dates.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Plant
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search plants or notes..."
            className="input-field pl-10"
          />
        </div>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input-field">
          <option value="All">All Categories</option>
          {PLANT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={growthFilter} onChange={(e) => setGrowthFilter(e.target.value)} className="input-field">
          <option value="All">All Growth Stages</option>
          {GROWTH_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <LoadingSpinner label="Loading plant records..." />
      ) : plants.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title="No plant records found"
          description="Add a new plant record to start tracking growth and harvest dates."
          action={
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Plant
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {plants.map((plant) => (
            <div key={plant._id} className="card p-5 flex flex-col justify-between transition-all hover:shadow-md">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                      {plant.category}
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">{plant.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Plot:{' '}
                      <strong className="text-slate-700">
                        {plant.plot ? `${plant.plot.plotNumber} — ${plant.plot.plotName}` : 'Unassigned'}
                      </strong>
                    </p>
                  </div>
                  <StatusBadge value={plant.growthStatus} />
                </div>

                {plant.notes && (
                  <p className="mt-3 text-sm text-slate-600 line-clamp-2">{plant.notes}</p>
                )}

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Droplets className="h-3.5 w-3.5 text-sky-500" />
                    <span>
                      Watering: <strong className="text-slate-800">{plant.wateringFrequency}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      Planted: <strong className="text-slate-800">{formatDate(plant.plantingDate)}</strong> · Harvest:{' '}
                      <strong className="text-slate-800">{formatDate(plant.expectedHarvestDate)}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(plant)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition"
                  title="Edit plant"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(plant)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                  title="Delete plant"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPlant ? 'Edit Plant Record' : 'Add Plant Record'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Plant Name *</label>
              <input
                type="text"
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Cherokee Purple Tomato"
              />
              {formErrors.name && <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>}
            </div>
            <div>
              <label className="label-text">Category *</label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {PLANT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Garden Plot *</label>
              <select
                className="input-field"
                value={form.plot}
                onChange={(e) => setForm({ ...form, plot: e.target.value })}
              >
                <option value="">Select a plot...</option>
                {plots.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.plotNumber} — {p.plotName}
                  </option>
                ))}
              </select>
              {formErrors.plot && <p className="mt-1 text-xs text-rose-600">{formErrors.plot}</p>}
            </div>
            <div>
              <label className="label-text">Watering Frequency *</label>
              <select
                className="input-field"
                value={form.wateringFrequency}
                onChange={(e) => setForm({ ...form, wateringFrequency: e.target.value })}
              >
                {WATERING_FREQUENCIES.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Planting Date *</label>
              <input
                type="date"
                className="input-field"
                value={form.plantingDate}
                onChange={(e) => setForm({ ...form, plantingDate: e.target.value })}
              />
              {formErrors.plantingDate && <p className="mt-1 text-xs text-rose-600">{formErrors.plantingDate}</p>}
            </div>
            <div>
              <label className="label-text">Expected Harvest *</label>
              <input
                type="date"
                className="input-field"
                value={form.expectedHarvestDate}
                onChange={(e) => setForm({ ...form, expectedHarvestDate: e.target.value })}
              />
              {formErrors.expectedHarvestDate && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.expectedHarvestDate}</p>
              )}
            </div>
            <div>
              <label className="label-text">Growth Status</label>
              <select
                className="input-field"
                value={form.growthStatus}
                onChange={(e) => setForm({ ...form, growthStatus: e.target.value })}
              >
                {GROWTH_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label-text">Additional Notes</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Spacing, pruning, or care notes..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : editingPlant ? 'Update Plant' : 'Add Plant'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Plant Record"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmText="Delete Plant"
        loading={deleting}
      />
    </div>
  );
}
