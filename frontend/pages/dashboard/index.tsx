import Head from 'next/head';
import Link from 'next/link';
import { useQuery } from 'react-query';
import { format } from 'date-fns';
import {
  PlusIcon,
  EyeIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';

import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ProtectedRoute } from '../../components/layout/ProtectedRoute';
import { outreachApi } from '../../lib/api';
import type { OutreachEntry, DashboardSummary } from '../../types';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  color: 'primary' | 'success' | 'warning' | 'danger';
  description?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color, description }) => {
  const colorClasses = {
    primary: 'bg-primary-50 text-primary-600',
    success: 'bg-success-50 text-success-600',
    warning: 'bg-warning-50 text-warning-600',
    danger: 'bg-danger-50 text-danger-600',
  };

  return (
    <div className="card">
      <div className="card-body">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
              <Icon className="h-6 w-6" />
            </div>
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-500">{title}</p>
            <p className="text-2xl font-semibold text-gray-900">{value}</p>
            {description && (
              <p className="text-xs text-gray-500 mt-1">{description}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface RecentEntryProps {
  entry: OutreachEntry;
}

const RecentEntry: React.FC<RecentEntryProps> = ({ entry }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'responded':
        return 'bg-success-100 text-success-800';
      case 'pending':
        return 'bg-warning-100 text-warning-800';
      case 'rejected':
        return 'bg-danger-100 text-danger-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="flex items-center justify-between py-4 border-b border-gray-200 last:border-b-0">
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-gray-900 truncate">
            {entry.name}
          </p>
          <span
            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
              entry.status
            )}`}
          >
            {entry.status}
          </span>
        </div>
        <div className="mt-1">
          <p className="text-sm text-gray-500">{entry.company}</p>
          <p className="text-xs text-gray-400">
            {entry.activity_type} • {format(new Date(entry.date), 'MMM d, yyyy')}
          </p>
        </div>
      </div>
      <div className="ml-4 flex-shrink-0">
        <Link
          href={`/dashboard/entries/${entry.id}`}
          className="text-primary-600 hover:text-primary-900"
        >
          <EyeIcon className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
};

function Dashboard() {
  // Fetch dashboard summary
  const { data: summary, isLoading: summaryLoading } = useQuery<DashboardSummary>(
    'dashboard-summary',
    outreachApi.getDashboard,
    {
      refetchOnWindowFocus: true,
    }
  );

  // Fetch recent entries
  const { data: recentEntries, isLoading: entriesLoading } = useQuery(
    ['outreach-entries', { limit: 5 }],
    () => outreachApi.getEntries({ limit: 5 }),
    {
      refetchOnWindowFocus: true,
    }
  );

  if (summaryLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card">
                <div className="card-body">
                  <div className="h-16 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const responseRate = summary && summary.total_outreach_entries > 0
    ? Math.round((summary.responses_received / summary.total_outreach_entries) * 100)
    : 0;

  return (
    <>
      <Head>
        <title>Dashboard - Job Outreach Tracker</title>
        <meta name="description" content="Your job search dashboard" />
      </Head>

      <div className="p-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">
            Track your job search progress and never miss a follow-up
          </p>
        </div>

        {/* Quick actions */}
        <div className="mb-8">
          <Link
            href="/dashboard/create"
            className="btn-primary inline-flex items-center"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Add New Outreach
          </Link>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <StatCard
            title="Total Outreach"
            value={summary?.total_outreach_entries || 0}
            icon={ChartBarIcon}
            color="primary"
            description="All applications and networking"
          />
          <StatCard
            title="Responses Received"
            value={summary?.responses_received || 0}
            icon={CheckCircleIcon}
            color="success"
            description={`${responseRate}% response rate`}
          />
          <StatCard
            title="Follow-ups Due Today"
            value={summary?.todays_follow_ups || 0}
            icon={ClockIcon}
            color="warning"
            description="Don't miss these!"
          />
          <StatCard
            title="Overdue Follow-ups"
            value={summary?.overdue_follow_ups || 0}
            icon={ExclamationTriangleIcon}
            color="danger"
            description="Needs immediate attention"
          />
        </div>

        {/* Recent entries */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">Recent Outreach</h3>
                <Link
                  href="/dashboard/entries"
                  className="text-sm text-primary-600 hover:text-primary-900"
                >
                  View all
                </Link>
              </div>
            </div>
            <div className="card-body">
              {entriesLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-gray-200 rounded mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                    </div>
                  ))}
                </div>
              ) : recentEntries?.entries.length ? (
                <div className="-my-2">
                  {recentEntries.entries.map((entry) => (
                    <RecentEntry key={entry.id} entry={entry} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No outreach entries</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Get started by creating your first outreach entry.
                  </p>
                  <div className="mt-6">
                    <Link
                      href="/dashboard/create"
                      className="btn-primary inline-flex items-center"
                    >
                      <PlusIcon className="h-4 w-4 mr-2" />
                      Add First Entry
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick tips or upcoming follow-ups could go here */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-medium text-gray-900">Quick Tips</h3>
            </div>
            <div className="card-body">
              <div className="space-y-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <CheckCircleIcon className="h-5 w-5 text-success-500" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-gray-900">
                      Follow up within 1-2 weeks after applying
                    </p>
                  </div>
                </div>
                <div className="flex">
                  <div className="flex-shrink-0">
                    <CheckCircleIcon className="h-5 w-5 text-success-500" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-gray-900">
                      Personalize each message to the company
                    </p>
                  </div>
                </div>
                <div className="flex">
                  <div className="flex-shrink-0">
                    <CheckCircleIcon className="h-5 w-5 text-success-500" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-gray-900">
                      Track your response rates by channel
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

Dashboard.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <ProtectedRoute>
      <DashboardLayout>{page}</DashboardLayout>
    </ProtectedRoute>
  );
};

export default Dashboard;
