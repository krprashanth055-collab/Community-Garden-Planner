import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Grid,
  Sprout,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Users,
  ArrowRight,
  CalendarDays,
  Activity,
  RefreshCw,
} from 'lucide-react';
import { dashboardApi, getErrorMessage } from '../services/api';
import useToast from '../hooks/useToast';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate } from '../utils/formatters';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toast = useToast();

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await dashboardApi.get();
      setData(res);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to load dashboard data.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return <LoadingSpinner label="Loading garden overview..." />;
  }

  if (error && !data) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle className="h-10 w-10 text-rose-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900">Unable to load dashboard</h2>
        <p className="text-sm text-slate-500 mt-1">{error}</p>
        <button type="button" onClick={loadDashboard} className="btn-primary mt-5">
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      </div>
    );
  }

  const {
    stats,
    tasksByCategory = [],
    plotUtilization = [],
    upcomingActivities = [],
    recentActivities = [],
  } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Garden Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live metrics from your community garden plots, plants, volunteers, and tasks.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={loadDashboard} className="btn-secondary">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <Link to="/tasks" className="btn-primary">
            Manage Tasks <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Overdue Warning Banner */}
      {stats.overdueTasks > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-rose-900">
                {stats.overdueTasks} Overdue {stats.overdueTasks === 1 ? 'Task' : 'Tasks'} Require Attention
              </p>
              <p className="text-xs text-rose-700 mt-0.5">
                Tasks past their due date that are not yet marked Completed are flagged automatically.
              </p>
            </div>
          </div>
          <Link
            to="/tasks?overdue=true"
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition shrink-0"
          >
            View Overdue <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Total Plots"
          value={stats.totalPlots}
          subtitle={`${stats.inUsePlots} in use · ${stats.availablePlots} available`}
          icon={Grid}
          tone="emerald"
        />
        <StatCard
          title="Active Plants"
          value={stats.activePlants}
          subtitle={`${stats.totalPlants} total records`}
          icon={Sprout}
          tone="teal"
        />
        <StatCard
          title="Pending Tasks"
          value={stats.pendingTasks}
          subtitle={`${stats.inProgressTasks} in progress`}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Completed Tasks"
          value={stats.completedTasks}
          subtitle={`${stats.completionRate}% completion rate`}
          icon={CheckCircle2}
          tone="sky"
        />
        <StatCard
          title="Overdue Tasks"
          value={stats.overdueTasks}
          subtitle={`${stats.totalVolunteers} active volunteers`}
          icon={AlertTriangle}
          tone="rose"
        />
      </div>

      {/* Charts & Statistics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Task Completion & Category Breakdown */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Task Completion Statistics</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Progress across all {stats.totalTasks} scheduled garden tasks
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              {stats.completionRate}% Complete
            </span>
          </div>

          {/* Overall progress bar */}
          <div className="mb-6">
            <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex">
              {stats.totalTasks > 0 && (
                <>
                  <div
                    className="bg-emerald-500 transition-all duration-300"
                    style={{ width: `${(stats.completedTasks / stats.totalTasks) * 100}%` }}
                    title={`Completed: ${stats.completedTasks}`}
                  />
                  <div
                    className="bg-sky-500 transition-all duration-300"
                    style={{ width: `${(stats.inProgressTasks / stats.totalTasks) * 100}%` }}
                    title={`In Progress: ${stats.inProgressTasks}`}
                  />
                  <div
                    className="bg-amber-400 transition-all duration-300"
                    style={{ width: `${(stats.pendingTasks / stats.totalTasks) * 100}%` }}
                    title={`Pending: ${stats.pendingTasks}`}
                  />
                </>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Completed ({stats.completedTasks})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> In Progress ({stats.inProgressTasks})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Pending ({stats.pendingTasks})
              </span>
            </div>
          </div>

          {/* Category breakdown */}
          <div className="space-y-3">
            {tasksByCategory.map((cat) => {
              const pct = cat.total > 0 ? Math.round((cat.completed / cat.total) * 100) : 0;
              return (
                <div key={cat.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{cat.category}</span>
                    <span className="text-slate-500">
                      {cat.completed}/{cat.total} done
                      {cat.overdue > 0 && (
                        <span className="ml-2 text-rose-600 font-semibold">({cat.overdue} overdue)</span>
                      )}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Plot Utilization Overview */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Plot Utilization</h2>
              <p className="text-xs text-slate-500 mt-0.5">Active beds & assignments</p>
            </div>
            <Link to="/plots" className="text-xs font-semibold text-emerald-700 hover:underline">
              View all
            </Link>
          </div>

          {plotUtilization.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No garden plots added yet.</p>
          ) : (
            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {plotUtilization.map((plot) => (
                <div
                  key={plot._id}
                  className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        {plot.plotNumber}
                      </span>
                      <p className="text-sm font-semibold text-slate-800 truncate">{plot.plotName}</p>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 truncate">
                      {plot.assignedVolunteer ? `Volunteer: ${plot.assignedVolunteer.name}` : 'Unassigned'} ·{' '}
                      {plot.plantCount} plants · {plot.activeTaskCount} active tasks
                    </p>
                  </div>
                  <StatusBadge value={plot.plantingStatus} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Gardening Activities */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">Upcoming Activities</h2>
            </div>
            <Link to="/schedule" className="text-xs font-semibold text-emerald-700 hover:underline">
              Full schedule
            </Link>
          </div>

          {upcomingActivities.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No upcoming tasks scheduled.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingActivities.map((task) => (
                <div key={task._id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-800 truncate">{task.title}</p>
                      {task.isOverdue && <StatusBadge value="Overdue" />}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {task.plot ? `${task.plot.plotNumber} (${task.plot.plotName})` : 'No plot'} ·{' '}
                      {task.assignedVolunteer ? task.assignedVolunteer.name : 'Unassigned'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-semibold ${
                        task.isOverdue ? 'text-rose-600' : 'text-slate-700'
                      }`}
                    >
                      {formatDate(task.dueDate)}
                    </p>
                    <StatusBadge value={task.status} className="mt-1" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activities */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">Recent Activities</h2>
            </div>
            <Link to="/volunteers" className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> Team ({stats.totalVolunteers})
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No recent activity recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivities.map((task) => (
                <div key={task._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{task.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {task.category} · Updated {formatDate(task.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge value={task.priority} />
                    <StatusBadge value={task.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
