import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Plus, Trash2, ArrowLeft, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const CreateInvoicePage = () => {
  const { API, user } = useAuth();
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    client_id: '',
    items: [],
    tax_rate: 0,
    notes: '',
    issue_date: format(new Date(), 'yyyy-MM-dd'),
    due_date: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
  });

  useEffect(() => {
    fetchClientsAndProducts();
  }, []);

  const fetchClientsAndProducts = async () => {
    try {
      const [clientsRes, productsRes] = await Promise.all([
        axios.get(`${API}/clients`),
        axios.get(`${API}/products`)
      ]);
      setClients(clientsRes.data);
      setProducts(productsRes.data);
    } catch (error) {
      toast.error('Failed to fetch data');
    }
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [
        ...formData.items,
        {
          product_id: '',
          product_name: '',
          description: '',
          quantity: 1,
          price: 0,
          total: 0
        }
      ]
    });
  };

  const removeItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const updateItem = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index][field] = value;

    if (field === 'product_id' && value) {
      const product = products.find((p) => p.id === value);
      if (product) {
        newItems[index].product_name = product.name;
        newItems[index].description = product.description || '';
        newItems[index].price = product.price;
      }
    }

    if (field === 'quantity' || field === 'price') {
      newItems[index].total = newItems[index].quantity * newItems[index].price;
    }

    setFormData({ ...formData, items: newItems });
  };

  const calculateSubtotal = () => {
    return formData.items.reduce((sum, item) => sum + item.total, 0);
  };

  const calculateTax = () => {
    return calculateSubtotal() * (formData.tax_rate / 100);
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateTax();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.client_id) {
      toast.error('Please select a client');
      return;
    }

    if (formData.items.length === 0) {
      toast.error('Please add at least one item');
      return;
    }

    setLoading(true);

    try {
      const data = {
        ...formData,
        issue_date: new Date(formData.issue_date).toISOString(),
        due_date: new Date(formData.due_date).toISOString()
      };

      await axios.post(`${API}/invoices`, data);
      toast.success('Invoice created successfully');
      navigate('/invoices');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create invoice');
    } finally {
      setLoading(false);
    }
  };

  const selectedClient = clients.find((c) => c.id === formData.client_id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      data-testid="create-invoice-page"
    >
      <div className="mb-6">
        <Button
          data-testid="back-to-invoices-button"
          variant="ghost"
          onClick={() => navigate('/invoices')}
          className="mb-4 hover:bg-[#F8FAFC]"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Invoices
        </Button>
        <h1 className="font-heading text-4xl font-extrabold text-[#18181B] tracking-tight mb-2">
          Create Invoice
        </h1>
        <p className="text-[#64748B]">Fill in the details to generate a new invoice</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <form onSubmit={handleSubmit} className="space-y-6">
            <Card className="p-6 border border-[#E2E8F0] rounded-xl">
              <h2 className="font-heading text-lg font-bold text-[#18181B] mb-4">Invoice Details</h2>

              <div className="space-y-4">
                <div data-testid="invoice-client-field">
                  <Label className="text-sm font-medium mb-2 block">Client *</Label>
                  <Select
                    value={formData.client_id}
                    onValueChange={(value) => setFormData({ ...formData, client_id: value })}
                  >
                    <SelectTrigger data-testid="invoice-client-select" className="h-10">
                      <SelectValue placeholder="Select a client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name} - {client.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div data-testid="invoice-issue-date-field">
                    <Label htmlFor="issue_date" className="text-sm font-medium mb-2 block">
                      Issue Date *
                    </Label>
                    <Input
                      id="issue_date"
                      data-testid="invoice-issue-date-input"
                      type="date"
                      value={formData.issue_date}
                      onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                      required
                      className="h-10"
                    />
                  </div>

                  <div data-testid="invoice-due-date-field">
                    <Label htmlFor="due_date" className="text-sm font-medium mb-2 block">
                      Due Date *
                    </Label>
                    <Input
                      id="due_date"
                      data-testid="invoice-due-date-input"
                      type="date"
                      value={formData.due_date}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                      required
                      className="h-10"
                    />
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6 border border-[#E2E8F0] rounded-xl">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-heading text-lg font-bold text-[#18181B]">Line Items</h2>
                <Button
                  type="button"
                  data-testid="add-item-button"
                  onClick={addItem}
                  variant="outline"
                  size="sm"
                  className="h-8"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Item
                </Button>
              </div>

              <div className="space-y-4">
                {formData.items.map((item, index) => (
                  <div
                    key={index}
                    data-testid={`invoice-item-${index}`}
                    className="p-4 bg-[#F8FAFC] rounded-lg space-y-3"
                  >
                    <div className="flex justify-between items-start">
                      <h3 className="text-sm font-medium text-[#18181B]">Item {index + 1}</h3>
                      <button
                        type="button"
                        data-testid={`remove-item-${index}`}
                        onClick={() => removeItem(index)}
                        className="p-1 hover:bg-white rounded transition-colors"
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </button>
                    </div>

                    <div>
                      <Label className="text-sm font-medium mb-2 block">Product</Label>
                      <Select
                        value={item.product_id}
                        onValueChange={(value) => updateItem(index, 'product_id', value)}
                      >
                        <SelectTrigger data-testid={`item-product-select-${index}`} className="h-10 bg-white">
                          <SelectValue placeholder="Select a product" />
                        </SelectTrigger>
                        <SelectContent>
                          {products.map((product) => (
                            <SelectItem key={product.id} value={product.id}>
                              {product.name} - ${product.price}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-sm font-medium mb-2 block">Quantity</Label>
                        <Input
                          data-testid={`item-quantity-${index}`}
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                          className="h-10 bg-white"
                        />
                      </div>
                      <div>
                        <Label className="text-sm font-medium mb-2 block">Price</Label>
                        <Input
                          data-testid={`item-price-${index}`}
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.price}
                          onChange={(e) => updateItem(index, 'price', parseFloat(e.target.value) || 0)}
                          className="h-10 bg-white"
                        />
                      </div>
                    </div>

                    <div className="text-sm text-[#64748B]">
                      Total: <span className="font-mono font-semibold text-[#18181B]">${item.total.toFixed(2)}</span>
                    </div>
                  </div>
                ))}

                {formData.items.length === 0 && (
                  <div data-testid="no-items-message" className="text-center py-8 text-[#64748B]">
                    No items added yet. Click "Add Item" to start.
                  </div>
                )}
              </div>
            </Card>

            <Card className="p-6 border border-[#E2E8F0] rounded-xl">
              <h2 className="font-heading text-lg font-bold text-[#18181B] mb-4">Additional Details</h2>

              <div className="space-y-4">
                <div data-testid="invoice-tax-field">
                  <Label htmlFor="tax_rate" className="text-sm font-medium mb-2 block">
                    Tax Rate (%)
                  </Label>
                  <Input
                    id="tax_rate"
                    data-testid="invoice-tax-input"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={formData.tax_rate}
                    onChange={(e) => setFormData({ ...formData, tax_rate: parseFloat(e.target.value) || 0 })}
                    className="h-10"
                  />
                </div>

                <div data-testid="invoice-notes-field">
                  <Label htmlFor="notes" className="text-sm font-medium mb-2 block">
                    Notes
                  </Label>
                  <Textarea
                    id="notes"
                    data-testid="invoice-notes-input"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                    placeholder="Additional notes or payment terms..."
                  />
                </div>
              </div>
            </Card>

            <Button
              type="submit"
              data-testid="submit-invoice-button"
              disabled={loading}
              className="w-full h-12 bg-[#2563EB] text-white hover:bg-[#2563EB]/90 font-medium rounded-lg text-base"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Creating Invoice...
                </>
              ) : (
                'Create Invoice'
              )}
            </Button>
          </form>
        </div>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <Card data-testid="invoice-preview" className="p-8 border border-[#E2E8F0] rounded-xl invoice-preview">
            <h2 className="font-heading text-lg font-bold text-[#18181B] mb-6">Preview</h2>

            <div className="space-y-6">
              <div>
                <div className="font-heading text-2xl font-extrabold text-[#18181B] mb-1">
                  {user?.company_name || user?.full_name}
                </div>
                <div className="text-sm text-[#64748B]">{user?.email}</div>
              </div>

              {selectedClient && (
                <div>
                  <div className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-2">
                    Billed To
                  </div>
                  <div className="text-sm font-semibold text-[#18181B]">{selectedClient.name}</div>
                  <div className="text-sm text-[#64748B]">{selectedClient.email}</div>
                  {selectedClient.address && (
                    <div className="text-sm text-[#64748B]">{selectedClient.address}</div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-[#64748B] mb-1">Issue Date</div>
                  <div className="font-medium text-[#18181B]">
                    {formData.issue_date ? format(new Date(formData.issue_date), 'MMM dd, yyyy') : '-'}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] mb-1">Due Date</div>
                  <div className="font-medium text-[#18181B]">
                    {formData.due_date ? format(new Date(formData.due_date), 'MMM dd, yyyy') : '-'}
                  </div>
                </div>
              </div>

              {formData.items.length > 0 && (
                <div>
                  <div className="border-t border-[#E2E8F0] pt-4 space-y-3">
                    {formData.items.map((item, index) => (
                      <div key={index} className="flex justify-between text-sm">
                        <div>
                          <div className="font-medium text-[#18181B]">{item.product_name || 'Item'}</div>
                          <div className="text-[#64748B] text-xs">
                            {item.quantity} × ${item.price.toFixed(2)}
                          </div>
                        </div>
                        <div className="font-mono font-medium text-[#18181B]">${item.total.toFixed(2)}</div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-[#E2E8F0] pt-4 space-y-2">
                    <div className="flex justify-between text-sm text-[#64748B]">
                      <span>Subtotal</span>
                      <span className="font-mono">${calculateSubtotal().toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-[#64748B]">
                      <span>Tax ({formData.tax_rate}%)</span>
                      <span className="font-mono">${calculateTax().toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold text-[#18181B] pt-2 border-t-2 border-[#18181B]">
                      <span>Total</span>
                      <span className="font-mono">${calculateTotal().toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}

              {formData.notes && (
                <div className="text-sm">
                  <div className="text-[#64748B] font-medium mb-1">Notes</div>
                  <div className="text-[#18181B]">{formData.notes}</div>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
};

export default CreateInvoicePage;
