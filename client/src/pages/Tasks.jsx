import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckSquare,
  Calendar,
} from 'lucide-react';
import { taskApi, plotApi, volunteerApi, getErrorMessage } from '../services/api';
import useToast from '../hooks/useToast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatDate, toInputDate } from '../utils/formatters';

const CATEGORIES = ['Watering', 'Planting', 'Fertilizing', 'Weeding', 'Harvesting', 'Maintenance'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const STATUSES = ['Pending', 'In Progress', 'Completed'];

const todayISO = () => new Date().toISOString().split('T')[0];

const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'Watering',
  assignedVolunteer: '',
  plot: '',
  startDate: todayISO(),
  dueDate: todayISO(),
  priority: 'Medium',
  status: 'Pending',
};

export default function Tasks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [plots, setPlots] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [overdueOnly, setOverdueOnly] = useState(searchParams.get('overdue') === 'true');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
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
      const [tasksData, plotsData, volunteersData] = await Promise.all([
        taskApi.getAll({
          search: search || undefined,
          status: statusFilter !== 'All' ? statusFilter : undefined,
          priority: priorityFilter !== 'All' ? priorityFilter : undefined,
          category: categoryFilter !== 'All' ? categoryFilter : undefined,
          overdue: overdueOnly ? 'true' : undefined,
        }),
        plotApi.getAll(),
        volunteerApi.getAll(),
      ]);
      setTasks(tasksData);
      setPlots(plotsData);
      setVolunteers(volunteersData);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, categoryFilter, overdueOnly, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toggleOverdueFilter = (checked) => {
    setOverdueOnly(checked);
    if (checked) {
      setSearchParams({ overdue: 'true' });
    } else {
      setSearchParams({});
    }
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setForm({
      ...INITIAL_FORM,
      plot: plots[0]?._id || '',
      assignedVolunteer: volunteers[0]?._id || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title || '',
      description: task.description || '',
      category: task.category || 'Watering',
      assignedVolunteer: task.assignedVolunteer?._id || '',
      plot: task.plot?._id || '',
      startDate: toInputDate(task.startDate),
      dueDate: toInputDate(task.dueDate),
      priority: task.priority || 'Medium',
      status: task.status || 'Pending',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.title.trim() || form.title.trim().length < 2) {
      errs.title = 'Task title is required (min 2 characters).';
    }
    if (!form.plot) errs.plot = 'Please select a garden plot.';
    if (!form.assignedVolunteer) errs.assignedVolunteer = 'Please assign a volunteer.';
    if (!form.startDate) errs.startDate = 'Start date is required.';
    if (!form.dueDate) errs.dueDate = 'Due date is required.';
    if (form.startDate && form.dueDate && new Date(form.dueDate) < new Date(form.startDate)) {
      errs.dueDate = 'Due date must be on or after the start date.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submitTask = async (allowConflict = false) => {
    if (!validateForm()) return;

    const payload = { ...form, allowConflict };
    try {
      setSubmitting(true);
      if (editingTask) {
        const res = await taskApi.update(editingTask._id, payload);
        toast.success(res.message || 'Task updated.');
      } else {
        const res = await taskApi.create(payload);
        toast.success(res.message || 'Task created.');
      }
      setConflictPrompt(null);
      setModalOpen(false);
      fetchData();
    } catch (err) {
      if (err?.response?.status === 409 && err?.response?.data?.conflict) {
        setConflictPrompt({ message: err.response.data.message });
      } else {
        toast.error(getErrorMessage(err, 'Failed to save task.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await taskApi.updateStatus(taskId, newStatus);
      toast.success(res.message || 'Status updated.');
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await taskApi.remove(deleteTarget._id);
      toast.success(res.message || 'Task deleted.');
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete task.'));
    } finally {
      setDeleting(false);
    }
  };

  const overdueCount = tasks.filter((t) => t.isOverdue).length;

  const selectedPlotObj = plots.find((p) => p._id === form.plot);
  const showPlotOwnerWarning =
    selectedPlotObj?.assignedVolunteer &&
    form.assignedVolunteer &&
    selectedPlotObj.assignedVolunteer._id !== form.assignedVolunteer;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Task Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Assign, track, and coordinate shared garden tasks with automatic overdue detection.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" /> Create Task
        </button>
      </div>

      {/* Overdue Warning */}
      {overdueCount > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
            <p className="text-sm font-semibold text-rose-900">
              {overdueCount} overdue {overdueCount === 1 ? 'task' : 'tasks'} shown in your current view.
            </p>
          </div>
          {!overdueOnly && (
            <button
              type="button"
              onClick={() => toggleOverdueFilter(true)}
              className="text-xs font-semibold text-rose-700 underline hover:text-rose-900"
            >
              Filter Overdue Only
            </button>
          )}
        </div>
      )}

      {/* Filter Bar */}
      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
        <div className="relative lg:col-span-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="input-field pl-10"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field">
          <option value="All">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="input-field">
          <option value="All">All Priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input-field">
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer px-2">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(e) => toggleOverdueFilter(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
          />
          Overdue only
        </label>
      </div>

      {/* Task List */}
      {loading ? (
        <LoadingSpinner label="Loading tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks match your filters"
          description="Create a new task or adjust the status, priority, or category filters."
          action={
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus className="h-4 w-4" /> Create Task
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task._id}
              className={`card p-5 transition-all hover:shadow-md ${
                task.isOverdue ? 'border-rose-300 bg-rose-50/20' : ''
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900">{task.title}</h3>
                    <StatusBadge value={task.priority} />
                    <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      {task.category}
                    </span>
                    {task.isOverdue && <StatusBadge value="Overdue" />}
                  </div>

                  {task.description && (
                    <p className="text-sm text-slate-600">{task.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                    <span>
                      Plot:{' '}
                      <strong className="text-slate-700">
                        {task.plot ? `${task.plot.plotNumber} — ${task.plot.plotName}` : 'N/A'}
                      </strong>
                    </span>
                    <span>
                      Volunteer:{' '}
                      <strong className="text-slate-700">
                        {task.assignedVolunteer ? task.assignedVolunteer.name : 'Unassigned'}
                      </strong>
                    </span>
                    <span className={`inline-flex items-center gap-1 ${task.isOverdue ? 'text-rose-600 font-semibold' : ''}`}>
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(task.startDate)} → {formatDate(task.dueDate)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(task._id, e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none"
                    aria-label="Update task status"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => openEditModal(task)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition"
                    title="Edit task"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(task)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                    title="Delete task"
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
        title={editingTask ? 'Edit Task' : 'Create Garden Task'}
        subtitle="Tasks are linked to a valid garden plot and volunteer."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitTask(false);
          }}
          className="space-y-4"
        >
          <div>
            <label className="label-text">Task Title *</label>
            <input
              type="text"
              className="input-field"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Deep water heirloom tomatoes"
            />
            {formErrors.title && <p className="mt-1 text-xs text-rose-600">{formErrors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Category *</label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Priority</label>
              <select
                className="input-field"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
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
              <label className="label-text">Assigned Volunteer *</label>
              <select
                className="input-field"
                value={form.assignedVolunteer}
                onChange={(e) => setForm({ ...form, assignedVolunteer: e.target.value })}
              >
                <option value="">Select a volunteer...</option>
                {volunteers.map((v) => (
                  <option key={v._id} value={v._id}>{v.name}</option>
                ))}
              </select>
              {formErrors.assignedVolunteer && (
                <p className="mt-1 text-xs text-rose-600">{formErrors.assignedVolunteer}</p>
              )}
            </div>
          </div>

          {showPlotOwnerWarning && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Note: Plot <strong>{selectedPlotObj.plotNumber}</strong> is assigned to{' '}
                <strong>{selectedPlotObj.assignedVolunteer.name}</strong>. Submitting will check for conflicts.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Start Date *</label>
              <input
                type="date"
                className="input-field"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
              {formErrors.startDate && <p className="mt-1 text-xs text-rose-600">{formErrors.startDate}</p>}
            </div>
            <div>
              <label className="label-text">Due Date *</label>
              <input
                type="date"
                className="input-field"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
              {formErrors.dueDate && <p className="mt-1 text-xs text-rose-600">{formErrors.dueDate}</p>}
            </div>
            <div>
              <label className="label-text">Status</label>
              <select
                className="input-field"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label-text">Description</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Instructions, tools needed, or notes..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : editingTask ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(conflictPrompt)}
        onClose={() => setConflictPrompt(null)}
        onConfirm={() => submitTask(true)}
        title="Plot Assignment Conflict"
        message={conflictPrompt?.message}
        confirmText="Assign Anyway"
        variant="warning"
        loading={submitting}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmText="Delete Task"
        loading={deleting}
      />
    </div>
  );
}
