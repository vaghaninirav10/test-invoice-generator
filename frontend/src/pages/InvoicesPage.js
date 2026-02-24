import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { FileText, Plus, Search } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Input } from '../components/ui/input';

const InvoicesPage = () => {
  const { API } = useAuth();
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [filteredInvoices, setFilteredInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchInvoices();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = invoices.filter(
        (invoice) =>
          invoice.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
          invoice.client_name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredInvoices(filtered);
    } else {
      setFilteredInvoices(invoices);
    }
  }, [searchQuery, invoices]);

  const fetchInvoices = async () => {
    try {
      const response = await axios.get(`${API}/invoices`);
      setInvoices(response.data);
      setFilteredInvoices(response.data);
    } catch (error) {
      console.error('Failed to fetch invoices:', error);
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
      <div data-testid="invoices-loading" className="flex items-center justify-center h-96">
        <div className="text-[#64748B]">Loading invoices...</div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      data-testid="invoices-page"
      className="space-y-8"
    >
      <div className="flex justify-between items-start">
        <div>
          <h1 className="font-heading text-4xl font-extrabold text-[#18181B] tracking-tight mb-2">
            Invoices
          </h1>
          <p className="text-[#64748B]">Manage and track all your invoices</p>
        </div>

        <Button
          data-testid="create-invoice-button"
          onClick={() => navigate('/invoices/create')}
          className="bg-[#2563EB] text-white hover:bg-[#2563EB]/90 h-10 px-4 rounded-lg font-medium"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Invoice
        </Button>
      </div>

      <Card className="p-6 border border-[#E2E8F0] rounded-xl">
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-[#64748B]" />
            <Input
              data-testid="invoice-search-input"
              placeholder="Search by invoice number or client name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-10"
            />
          </div>
        </div>

        {filteredInvoices.length === 0 ? (
          <div data-testid="no-invoices-message" className="text-center py-12">
            <FileText className="h-16 w-16 mx-auto mb-4 text-[#CBD5E1]" />
            <h3 className="font-heading text-xl font-bold text-[#18181B] mb-2">
              {searchQuery ? 'No invoices found' : 'No invoices yet'}
            </h3>
            <p className="text-[#64748B] mb-6">
              {searchQuery
                ? 'Try adjusting your search query'
                : 'Create your first invoice to get started'}
            </p>
            {!searchQuery && (
              <Button
                data-testid="create-first-invoice-button"
                onClick={() => navigate('/invoices/create')}
                className="bg-[#2563EB] text-white hover:bg-[#2563EB]/90"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Invoice
              </Button>
            )}
          </div>
        ) : (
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
                    Issue Date
                  </th>
                  <th className="text-left p-4 text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                    Due Date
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
                {filteredInvoices.map((invoice, index) => (
                  <tr
                    key={invoice.id}
                    data-testid={`invoice-row-${index}`}
                    onClick={() => navigate(`/invoices/${invoice.id}`)}
                    className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                  >
                    <td className="p-4">
                      <span className="font-mono text-sm font-semibold text-[#18181B]">
                        {invoice.invoice_number}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-[#18181B] font-medium">{invoice.client_name}</td>
                    <td className="p-4 text-sm text-[#64748B]">
                      {format(new Date(invoice.issue_date), 'MMM dd, yyyy')}
                    </td>
                    <td className="p-4 text-sm text-[#64748B]">
                      {format(new Date(invoice.due_date), 'MMM dd, yyyy')}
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
        )}
      </Card>
    </motion.div>
  );
};

export default InvoicesPage;
