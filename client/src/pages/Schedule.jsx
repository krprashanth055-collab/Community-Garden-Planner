import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { taskApi, getErrorMessage } from '../services/api';
import useToast from '../hooks/useToast';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatDayHeader } from '../utils/formatters';

export default function Schedule() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('upcoming'); // upcoming | overdue | completed | all
  const toast = useToast();

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const data = await taskApi.getAll();
      setTasks(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load schedule.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleQuickComplete = async (task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      const res = await taskApi.updateStatus(task._id, nextStatus);
      toast.success(res.message || `Task marked as ${nextStatus}`);
      fetchTasks();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update task status.'));
    }
  };

  const filteredTasks = useMemo(() => {
    if (viewMode === 'upcoming') {
      return tasks.filter((t) => t.status !== 'Completed');
    }
    if (viewMode === 'overdue') {
      return tasks.filter((t) => t.isOverdue);
    }
    if (viewMode === 'completed') {
      return tasks.filter((t) => t.status === 'Completed');
    }
    return tasks;
  }, [tasks, viewMode]);

  const groupedByDay = useMemo(() => {
    const groups = new Map();
    for (const task of filteredTasks) {
      const key = task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : 'unscheduled';
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key).push(task);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredTasks]);

  const overdueCount = tasks.filter((t) => t.isOverdue).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Garden Schedule</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Activities organized chronologically by due date, plot, and volunteer.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {[
            { id: 'upcoming', label: 'Active & Upcoming' },
            { id: 'overdue', label: `Overdue (${overdueCount})` },
            { id: 'completed', label: 'Completed' },
            { id: 'all', label: 'All' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {overdueCount > 0 && viewMode !== 'completed' && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
          <p className="text-sm font-semibold text-rose-900">
            {overdueCount} {overdueCount === 1 ? 'activity is' : 'activities are'} overdue and highlighted below.
          </p>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading schedule..." />
      ) : groupedByDay.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No scheduled activities"
          description="No gardening tasks match this schedule view."
        />
      ) : (
        <div className="space-y-6">
          {groupedByDay.map(([dateKey, dayTasks]) => {
            const hasOverdue = dayTasks.some((t) => t.isOverdue);
            return (
              <div key={dateKey} className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`h-2.5 w-2.5 rounded-full ${
                      hasOverdue ? 'bg-rose-500' : 'bg-emerald-500'
                    }`}
                  />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                    {dateKey === 'unscheduled' ? 'Unscheduled' : formatDayHeader(dateKey)}
                  </h2>
                  <span className="text-xs text-slate-400">({dayTasks.length})</span>
                </div>

                <div className="space-y-2.5 pl-4 border-l-2 border-slate-200">
                  {dayTasks.map((task) => (
                    <div
                      key={task._id}
                      className={`card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        task.isOverdue ? 'border-rose-300 bg-rose-50/30' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleQuickComplete(task)}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                            task.status === 'Completed'
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 text-transparent hover:border-emerald-500'
                          }`}
                          title={task.status === 'Completed' ? 'Mark pending' : 'Mark completed'}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p
                              className={`text-sm font-bold ${
                                task.status === 'Completed'
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-900'
                              }`}
                            >
                              {task.title}
                            </p>
                            {task.isOverdue && <StatusBadge value="Overdue" />}
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            <span className="font-semibold text-emerald-700">{task.category}</span> · Plot:{' '}
                            <strong className="text-slate-700">
                              {task.plot ? `${task.plot.plotNumber} (${task.plot.plotName})` : 'N/A'}
                            </strong>{' '}
                            · Volunteer:{' '}
                            <strong className="text-slate-700">
                              {task.assignedVolunteer ? task.assignedVolunteer.name : 'Unassigned'}
                            </strong>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                        <StatusBadge value={task.priority} />
                        <StatusBadge value={task.status} />
                        {task.status === 'In Progress' && (
                          <Clock className="h-4 w-4 text-sky-500" title="In progress" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
