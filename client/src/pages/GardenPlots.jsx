import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertTriangle,
  Grid,
  User,
  Layers,
} from 'lucide-react';
import { plotApi, volunteerApi, getErrorMessage } from '../services/api';
import useToast from '../hooks/useToast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const SOIL_TYPES = ['Loamy', 'Clay', 'Sandy', 'Silty', 'Peaty', 'Chalky', 'Raised Bed Mix'];
const PLANTING_STATUSES = ['Available', 'In Use', 'Fallow', 'Maintenance'];

const INITIAL_FORM = {
  plotName: '',
  plotNumber: '',
  plotSize: '',
  soilType: 'Loamy',
  assignedVolunteer: '',
  plantingStatus: 'Available',
  description: '',
};

export default function GardenPlots() {
  const [plots, setPlots] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [soilFilter, setSoilFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlot, setEditingPlot] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [conflictPrompt, setConflictPrompt] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toast = useToast();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [plotsData, volunteersData] = await Promise.all([
        plotApi.getAll({
          search: search || undefined,
          status: statusFilter !== 'All' ? statusFilter : undefined,
          soilType: soilFilter !== 'All' ? soilFilter : undefined,
        }),
        volunteerApi.getAll(),
      ]);
      setPlots(plotsData);
      setVolunteers(volunteersData);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load garden plots.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, soilFilter, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCreateModal = () => {
    setEditingPlot(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (plot) => {
    setEditingPlot(plot);
    setForm({
      plotName: plot.plotName || '',
      plotNumber: plot.plotNumber || '',
      plotSize: plot.plotSize || '',
      soilType: plot.soilType || 'Loamy',
      assignedVolunteer: plot.assignedVolunteer?._id || '',
      plantingStatus: plot.plantingStatus || 'Available',
      description: plot.description || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.plotName.trim() || form.plotName.trim().length < 2) {
      errs.plotName = 'Plot name is required (min 2 characters).';
    }
    if (!form.plotNumber.trim()) {
      errs.plotNumber = 'Unique plot number is required.';
    }
    if (!form.plotSize.trim()) {
      errs.plotSize = 'Plot size is required (e.g. 4m x 3m).';
    }
    if (!form.soilType) {
      errs.soilType = 'Soil type is required.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submitPlot = async (forceReassign = false) => {
    if (!validateForm()) return;

    const payload = {
      ...form,
      plotNumber: form.plotNumber.trim().toUpperCase(),
      assignedVolunteer: form.assignedVolunteer || null,
      forceReassign,
    };

    try {
      setSubmitting(true);
      if (editingPlot) {
        const res = await plotApi.update(editingPlot._id, payload);
        toast.success(res.message || 'Plot updated.');
      } else {
        const res = await plotApi.create(payload);
        toast.success(res.message || 'Plot created.');
      }
      setConflictPrompt(null);
      setModalOpen(false);
      fetchData();
    } catch (err) {
      if (err?.response?.status === 409 && err?.response?.data?.conflict) {
        setConflictPrompt({
          message: err.response.data.message,
        });
      } else {
        toast.error(getErrorMessage(err, 'Unable to save garden plot.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await plotApi.remove(deleteTarget._id);
      toast.success(res.message || 'Plot deleted.');
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete plot.'));
    } finally {
      setDeleting(false);
    }
  };

  const isReassigningExisting =
    editingPlot?.assignedVolunteer &&
    form.assignedVolunteer &&
    editingPlot.assignedVolunteer._id !== form.assignedVolunteer;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Garden Plots</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage garden beds, soil profiles, volunteer assignments, and conflict detection.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Garden Plot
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
            placeholder="Search by plot name or number..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field"
        >
          <option value="All">All Statuses</option>
          {PLANTING_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={soilFilter}
          onChange={(e) => setSoilFilter(e.target.value)}
          className="input-field"
        >
          <option value="All">All Soil Types</option>
          {SOIL_TYPES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSpinner label="Loading garden plots..." />
      ) : plots.length === 0 ? (
        <EmptyState
          icon={Grid}
          title="No garden plots found"
          description="Add your first garden plot or adjust your search filters."
          action={
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Garden Plot
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {plots.map((plot) => (
            <div
              key={plot._id}
              className={`card p-5 flex flex-col justify-between transition-all hover:shadow-md ${
                plot.hasConflict ? 'border-amber-300 ring-1 ring-amber-200' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 border border-emerald-100">
                      {plot.plotNumber}
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">{plot.plotName}</h3>
                  </div>
                  <StatusBadge value={plot.plantingStatus} />
                </div>

                {plot.hasConflict && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>Conflicting active task assignments detected on this plot.</span>
                  </div>
                )}

                {plot.description && (
                  <p className="mt-3 text-sm text-slate-600 line-clamp-2">{plot.description}</p>
                )}

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      Size: <strong className="text-slate-800">{plot.plotSize}</strong> · Soil:{' '}
                      <strong className="text-slate-800">{plot.soilType}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      Assigned:{' '}
                      <strong className="text-slate-800">
                        {plot.assignedVolunteer ? plot.assignedVolunteer.name : 'Unassigned'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  {plot.activePlantCount} plants · {plot.activeTaskCount} active tasks
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(plot)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition"
                    title="Edit plot"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(plot)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                    title="Delete plot"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPlot ? 'Edit Garden Plot' : 'Add Garden Plot'}
        subtitle="Plot numbers must be unique across the garden."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPlot(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Plot Name *</label>
              <input
                type="text"
                className="input-field"
                value={form.plotName}
                onChange={(e) => setForm({ ...form, plotName: e.target.value })}
                placeholder="e.g. Sunlit Tomato Bed"
              />
              {formErrors.plotName && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.plotName}</p>
              )}
            </div>
            <div>
              <label className="label-text">Plot Number *</label>
              <input
                type="text"
                className="input-field uppercase"
                value={form.plotNumber}
                onChange={(e) => setForm({ ...form, plotNumber: e.target.value })}
                placeholder="e.g. PLT-107"
              />
              {formErrors.plotNumber && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.plotNumber}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Plot Size *</label>
              <input
                type="text"
                className="input-field"
                value={form.plotSize}
                onChange={(e) => setForm({ ...form, plotSize: e.target.value })}
                placeholder="e.g. 4m x 3m"
              />
              {formErrors.plotSize && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.plotSize}</p>
              )}
            </div>
            <div>
              <label className="label-text">Soil Type *</label>
              <select
                className="input-field"
                value={form.soilType}
                onChange={(e) => setForm({ ...form, soilType: e.target.value })}
              >
                {SOIL_TYPES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Assigned Volunteer</label>
              <select
                className="input-field"
                value={form.assignedVolunteer}
                onChange={(e) => setForm({ ...form, assignedVolunteer: e.target.value })}
              >
                <option value="">Unassigned</option>
                {volunteers.map((v) => (
                  <option key={v._id} value={v._id}>{v.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Planting Status</label>
              <select
                className="input-field"
                value={form.plantingStatus}
                onChange={(e) => setForm({ ...form, plantingStatus: e.target.value })}
              >
                {PLANTING_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          {isReassigningExisting && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                This plot is currently assigned to <strong>{editingPlot.assignedVolunteer.name}</strong>.
                Saving will prompt to confirm reassignment.
              </span>
            </div>
          )}

          <div>
            <label className="label-text">Description</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Sunlight exposure, irrigation notes, or bed details..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : editingPlot ? 'Update Plot' : 'Create Plot'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Conflict Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(conflictPrompt)}
        onClose={() => setConflictPrompt(null)}
        onConfirm={() => submitPlot(true)}
        title="Plot Assignment Conflict"
        message={conflictPrompt?.message}
        confirmText="Confirm Reassignment"
        variant="warning"
        loading={submitting}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Garden Plot"
        message={`Are you sure you want to delete "${deleteTarget?.plotName}" (${deleteTarget?.plotNumber})? Any associated plant records and tasks on this plot will also be removed.`}
        confirmText="Delete Plot"
        loading={deleting}
      />
    </div>
  );
}
