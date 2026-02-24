import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/ui/card';
import { DollarSign, FileText, Users, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const { API } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'pending':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'overdue':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div data-testid="dashboard-loading" className="flex items-center justify-center h-96">
        <div className="text-[#64748B]">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      data-testid="dashboard-page"
      className="space-y-8"
    >
      <div>
        <h1 className="font-heading text-4xl font-extrabold text-[#18181B] tracking-tight mb-2">
          Dashboard
        </h1>
        <p className="text-[#64748B]">Overview of your invoicing activity</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card data-testid="stat-total-invoices" className="p-6 border border-[#E2E8F0] rounded-xl hover:shadow-sm hover:border-zinc-300 transition-all duration-200">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-[#64748B] mb-1">Total Invoices</p>
              <p className="font-heading text-3xl font-extrabold text-[#18181B]">
                {stats?.total_invoices || 0}
              </p>
            </div>
            <div className="p-3 bg-[#F8FAFC] rounded-lg">
              <FileText className="h-6 w-6 text-[#18181B]" />
            </div>
          </div>
        </Card>

        <Card data-testid="stat-total-revenue" className="p-6 border border-[#E2E8F0] rounded-xl hover:shadow-sm hover:border-zinc-300 transition-all duration-200">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-[#64748B] mb-1">Total Revenue</p>
              <p className="font-heading text-3xl font-extrabold text-[#18181B] font-mono">
                ${stats?.total_revenue?.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="p-3 bg-[#F8FAFC] rounded-lg">
              <DollarSign className="h-6 w-6 text-[#2563EB]" />
            </div>
          </div>
        </Card>

        <Card data-testid="stat-pending-amount" className="p-6 border border-[#E2E8F0] rounded-xl hover:shadow-sm hover:border-zinc-300 transition-all duration-200">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-[#64748B] mb-1">Pending Amount</p>
              <p className="font-heading text-3xl font-extrabold text-[#18181B] font-mono">
                ${stats?.pending_amount?.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="p-3 bg-[#F8FAFC] rounded-lg">
              <Clock className="h-6 w-6 text-amber-600" />
            </div>
          </div>
        </Card>

        <Card data-testid="stat-total-clients" className="p-6 border border-[#E2E8F0] rounded-xl hover:shadow-sm hover:border-zinc-300 transition-all duration-200">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-[#64748B] mb-1">Total Clients</p>
              <p className="font-heading text-3xl font-extrabold text-[#18181B]">
                {stats?.total_clients || 0}
              </p>
            </div>
            <div className="p-3 bg-[#F8FAFC] rounded-lg">
              <Users className="h-6 w-6 text-[#18181B]" />
            </div>
          </div>
        </Card>
      </div>

      <Card data-testid="recent-invoices-section" className="p-6 border border-[#E2E8F0] rounded-xl">
        <div className="border-b border-zinc-100 pb-4 mb-6">
          <h2 className="font-heading text-xl font-bold text-[#18181B]">Recent Invoices</h2>
        </div>

        {stats?.recent_invoices && stats.recent_invoices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#E2E8F0]">
                  <th className="text-left p-4 text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                    Invoice
                  </th>
                  <th className="text-left p-4 text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                    Client
                  </th>
                  <th className="text-left p-4 text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                    Date
                  </th>
                  <th className="text-right p-4 text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="text-left p-4 text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_invoices.map((invoice, index) => (
                  <tr
                    key={invoice.id}
                    data-testid={`recent-invoice-${index}`}
                    onClick={() => navigate(`/invoices/${invoice.id}`)}
                    className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                  >
                    <td className="p-4">
                      <span className="font-mono text-sm font-semibold text-[#18181B]">
                        {invoice.invoice_number}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-[#18181B]">{invoice.client_name}</td>
                    <td className="p-4 text-sm text-[#64748B]">
                      {format(new Date(invoice.issue_date), 'MMM dd, yyyy')}
                    </td>
                    <td className="p-4 text-right font-mono text-sm font-medium text-[#18181B]">
                      ${invoice.total.toFixed(2)}
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${getStatusColor(
                          invoice.status
                        )}`}
                      >
                        {invoice.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div data-testid="no-invoices-message" className="text-center py-12 text-[#64748B]">
            <FileText className="h-12 w-12 mx-auto mb-4 text-[#CBD5E1]" />
            <p>No invoices yet. Create your first invoice to get started!</p>
          </div>
        )}
      </Card>
    </motion.div>
  );
};

export default Dashboard;
