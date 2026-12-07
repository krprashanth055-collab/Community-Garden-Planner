import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Users,
  Mail,
  Phone,
  Clock,
} from 'lucide-react';
import { volunteerApi, getErrorMessage } from '../services/api';
import useToast from '../hooks/useToast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const AVAILABILITY_OPTIONS = ['Weekdays', 'Weekends', 'Mornings', 'Afternoons', 'Flexible', 'Unavailable'];

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  skillsText: '',
  availability: 'Flexible',
  notes: '',
};

export default function Volunteers() {
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVolunteer, setEditingVolunteer] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toast = useToast();

  const fetchVolunteers = useCallback(async () => {
    try {
      setLoading(true);
      const data = await volunteerApi.getAll({
        search: search || undefined,
        availability: availabilityFilter !== 'All' ? availabilityFilter : undefined,
      });
      setVolunteers(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load volunteers.'));
    } finally {
      setLoading(false);
    }
  }, [search, availabilityFilter, toast]);

  useEffect(() => {
    fetchVolunteers();
  }, [fetchVolunteers]);

  const openCreateModal = () => {
    setEditingVolunteer(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (vol) => {
    setEditingVolunteer(vol);
    setForm({
      name: vol.name || '',
      email: vol.email || '',
      phone: vol.phone || '',
      skillsText: Array.isArray(vol.skills) ? vol.skills.join(', ') : '',
      availability: vol.availability || 'Flexible',
      notes: vol.notes || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      errs.name = 'Volunteer name is required (min 2 characters).';
    }
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!form.phone.trim() || form.phone.trim().length < 7) {
      errs.phone = 'Phone number is required (min 7 characters).';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const skills = form.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      skills,
      availability: form.availability,
      notes: form.notes.trim(),
    };

    try {
      setSubmitting(true);
      if (editingVolunteer) {
        const res = await volunteerApi.update(editingVolunteer._id, payload);
        toast.success(res.message || 'Volunteer updated.');
      } else {
        const res = await volunteerApi.create(payload);
        toast.success(res.message || 'Volunteer added.');
      }
      setModalOpen(false);
      fetchVolunteers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save volunteer.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await volunteerApi.remove(deleteTarget._id);
      toast.success(res.message || 'Volunteer deleted.');
      setDeleteTarget(null);
      fetchVolunteers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete volunteer.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Volunteers</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Coordinate garden members, skills, availability, and assigned tasks.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Volunteer
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or skill..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={availabilityFilter}
          onChange={(e) => setAvailabilityFilter(e.target.value)}
          className="input-field"
        >
          <option value="All">All Availability</option>
          {AVAILABILITY_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <LoadingSpinner label="Loading volunteers..." />
      ) : volunteers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No volunteers found"
          description="Add community members to assign garden plots and tasks."
          action={
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Volunteer
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {volunteers.map((vol) => {
            const tasks = vol.assignedTasks || [];
            const activeTasks = tasks.filter((t) => t.status !== 'Completed');
            return (
              <div key={vol._id} className="card p-5 flex flex-col justify-between transition-all hover:shadow-md">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{vol.name}</h3>
                      <div className="mt-1.5 space-y-1 text-xs text-slate-600">
                        <p className="flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5 text-slate-400" /> {vol.email}
                        </p>
                        <p className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5 text-slate-400" /> {vol.phone}
                        </p>
                        <p className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-slate-400" /> Availability:{' '}
                          <strong className="text-slate-800">{vol.availability}</strong>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(vol)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition"
                        title="Edit volunteer"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(vol)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                        title="Delete volunteer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {vol.skills?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {vol.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Assigned Tasks ({activeTasks.length} active / {tasks.length} total)
                    </p>
                    {tasks.length === 0 ? (
                      <p className="text-xs text-slate-400">No tasks assigned yet.</p>
                    ) : (
                      <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                        {tasks.map((t) => (
                          <div
                            key={t._id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs"
                          >
                            <span className="font-medium text-slate-700 truncate">{t.title}</span>
                            <StatusBadge value={t.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVolunteer ? 'Edit Volunteer' : 'Add Volunteer'}
        subtitle="Each volunteer must have a unique email address."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Full Name *</label>
              <input
                type="text"
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Maya Lin"
              />
              {formErrors.name && <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>}
            </div>
            <div>
              <label className="label-text">Email Address *</label>
              <input
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="maya@gardenco.org"
              />
              {formErrors.email && <p className="mt-1 text-xs text-rose-600">{formErrors.email}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Phone Number *</label>
              <input
                type="text"
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1-555-0142"
              />
              {formErrors.phone && <p className="mt-1 text-xs text-rose-600">{formErrors.phone}</p>}
            </div>
            <div>
              <label className="label-text">Availability</label>
              <select
                className="input-field"
                value={form.availability}
                onChange={(e) => setForm({ ...form, availability: e.target.value })}
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label-text">Skills (comma-separated)</label>
            <input
              type="text"
              className="input-field"
              value={form.skillsText}
              onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
              placeholder="e.g. Composting, Drip Irrigation, Pruning"
            />
          </div>

          <div>
            <label className="label-text">Notes</label>
            <textarea
              rows={2}
              className="input-field"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Preferred plots or schedule notes..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : editingVolunteer ? 'Update Volunteer' : 'Add Volunteer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Volunteer"
        message={`Are you sure you want to remove "${deleteTarget?.name}" from the volunteer roster?`}
        confirmText="Delete Volunteer"
        loading={deleting}
      />
    </div>
  );
}
