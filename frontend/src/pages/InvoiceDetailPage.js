import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { useParams, useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { ArrowLeft, Download, Edit2, Trash2, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

const InvoiceDetailPage = () => {
  const { id } = useParams();
  const { API, user } = useAuth();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const fetchInvoice = async () => {
    try {
      const response = await axios.get(`${API}/invoices/${id}`);
      setInvoice(response.data);
    } catch (error) {
      toast.error('Failed to fetch invoice');
      navigate('/invoices');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await axios.put(`${API}/invoices/${id}`, { status: newStatus });
      setInvoice({ ...invoice, status: newStatus });
      toast.success('Invoice status updated');
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      const response = await axios.get(`${API}/invoices/${id}/pdf`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${invoice.invoice_number}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('PDF downloaded successfully');
    } catch (error) {
      toast.error('Failed to download PDF');
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this invoice?')) return;
    try {
      await axios.delete(`${API}/invoices/${id}`);
      toast.success('Invoice deleted successfully');
      navigate('/invoices');
    } catch (error) {
      toast.error('Failed to delete invoice');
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
      <div data-testid="invoice-detail-loading" className="flex items-center justify-center h-96">
        <div className="text-[#64748B]">Loading invoice...</div>
      </div>
    );
  }

  if (!invoice) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      data-testid="invoice-detail-page"
    >
      <div className="mb-6">
        <Button
          data-testid="back-button"
          variant="ghost"
          onClick={() => navigate('/invoices')}
          className="mb-4 hover:bg-[#F8FAFC]"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Invoices
        </Button>

        <div className="flex justify-between items-start">
          <div>
            <h1 className="font-heading text-4xl font-extrabold text-[#18181B] tracking-tight mb-2">
              <span className="font-mono">{invoice.invoice_number}</span>
            </h1>
            <p className="text-[#64748B]">Invoice details and actions</p>
          </div>

          <div className="flex gap-3">
            <Button
              data-testid="download-pdf-button"
              onClick={handleDownloadPDF}
              disabled={downloading}
              variant="outline"
              className="h-10"
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-2" />
              )}
              Download PDF
            </Button>
            <Button
              data-testid="delete-invoice-button"
              onClick={handleDelete}
              variant="outline"
              className="h-10 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card data-testid="invoice-detail-card" className="p-8 border border-[#E2E8F0] rounded-xl">
            <div className="flex justify-between items-start mb-8 pb-6 border-b border-[#E2E8F0]">
              <div>
                <div className="font-heading text-2xl font-extrabold text-[#18181B] mb-1">
                  {user?.company_name || user?.full_name}
                </div>
                <div className="text-sm text-[#64748B]">{user?.email}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-xl font-bold text-[#2563EB] mb-2">
                  {invoice.invoice_number}
                </div>
                <div className="text-sm text-[#64748B]">
                  <div>
                    <strong>Issue:</strong> {format(new Date(invoice.issue_date), 'MMM dd, yyyy')}
                  </div>
                  <div>
                    <strong>Due:</strong> {format(new Date(invoice.due_date), 'MMM dd, yyyy')}
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-8">
              <div className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-2">
                Billed To
              </div>
              <div className="text-base font-semibold text-[#18181B]">{invoice.client_name}</div>
              <div className="text-sm text-[#64748B]">{invoice.client_email}</div>
              {invoice.client_address && (
                <div className="text-sm text-[#64748B]">{invoice.client_address}</div>
              )}
            </div>

            <div className="mb-8">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-[#E2E8F0]">
                    <th className="text-left py-3 text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                      Item
                    </th>
                    <th className="text-right py-3 text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                      Qty
                    </th>
                    <th className="text-right py-3 text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                      Price
                    </th>
                    <th className="text-right py-3 text-xs font-semibold text-[#64748B] uppercase tracking-wider">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, index) => (
                    <tr key={index} data-testid={`invoice-item-${index}`} className="border-b border-[#F1F5F9]">
                      <td className="py-4">
                        <div className="font-semibold text-[#18181B]">{item.product_name}</div>
                        {item.description && (
                          <div className="text-sm text-[#64748B]">{item.description}</div>
                        )}
                      </td>
                      <td className="text-right py-4 font-mono text-[#18181B]">{item.quantity}</td>
                      <td className="text-right py-4 font-mono text-[#18181B]">${item.price.toFixed(2)}</td>
                      <td className="text-right py-4 font-mono font-medium text-[#18181B]">
                        ${item.total.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end mb-8">
              <div className="w-80">
                <div className="flex justify-between py-3 text-sm text-[#64748B]">
                  <span>Subtotal</span>
                  <span className="font-mono">${invoice.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-3 text-sm text-[#64748B] border-b border-[#E2E8F0]">
                  <span>Tax ({invoice.tax_rate}%)</span>
                  <span className="font-mono">${invoice.tax_amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-4 text-xl font-bold text-[#18181B] border-t-2 border-[#18181B] mt-2">
                  <span>Total</span>
                  <span className="font-mono">${invoice.total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {invoice.notes && (
              <div className="p-6 bg-[#F8FAFC] rounded-lg">
                <div className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-2">
                  Notes
                </div>
                <p className="text-sm text-[#18181B] leading-relaxed">{invoice.notes}</p>
              </div>
            )}
          </Card>
        </div>

        <div>
          <Card data-testid="invoice-actions-card" className="p-6 border border-[#E2E8F0] rounded-xl">
            <h2 className="font-heading text-lg font-bold text-[#18181B] mb-4">Invoice Status</h2>

            <div className="mb-6">
              <span
                data-testid="invoice-status-badge"
                className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold uppercase tracking-wide ${getStatusColor(
                  invoice.status
                )}`}
              >
                {invoice.status}
              </span>
            </div>

            <div>
              <label className="text-sm font-medium text-[#18181B] mb-2 block">Update Status</label>
              <Select value={invoice.status} onValueChange={handleStatusChange}>
                <SelectTrigger data-testid="status-select" className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="mt-6 pt-6 border-t border-[#E2E8F0] space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Created</span>
                <span className="text-[#18181B] font-medium">
                  {format(new Date(invoice.created_at), 'MMM dd, yyyy')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Issue Date</span>
                <span className="text-[#18181B] font-medium">
                  {format(new Date(invoice.issue_date), 'MMM dd, yyyy')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Due Date</span>
                <span className="text-[#18181B] font-medium">
                  {format(new Date(invoice.due_date), 'MMM dd, yyyy')}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
};

export default InvoiceDetailPage;
