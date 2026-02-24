import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Plus, Users, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const ClientsPage = () => {
  const { API } = useAuth();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    address: '',
    phone: ''
  });

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const response = await axios.get(`${API}/clients`);
      setClients(response.data);
    } catch (error) {
      toast.error('Failed to fetch clients');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingClient) {
        await axios.put(`${API}/clients/${editingClient.id}`, formData);
        toast.success('Client updated successfully');
      } else {
        await axios.post(`${API}/clients`, formData);
        toast.success('Client created successfully');
      }
      setDialogOpen(false);
      resetForm();
      fetchClients();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save client');
    }
  };

  const handleEdit = (client) => {
    setEditingClient(client);
    setFormData({
      name: client.name,
      email: client.email,
      company: client.company || '',
      address: client.address || '',
      phone: client.phone || ''
    });
    setDialogOpen(true);
  };

  const handleDelete = async (clientId) => {
    if (!window.confirm('Are you sure you want to delete this client?')) return;
    try {
      await axios.delete(`${API}/clients/${clientId}`);
      toast.success('Client deleted successfully');
      fetchClients();
    } catch (error) {
      toast.error('Failed to delete client');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      company: '',
      address: '',
      phone: ''
    });
    setEditingClient(null);
  };

  const handleDialogOpenChange = (open) => {
    setDialogOpen(open);
    if (!open) {
      resetForm();
    }
  };

  if (loading) {
    return (
      <div data-testid="clients-loading" className="flex items-center justify-center h-96">
        <div className="text-[#64748B]">Loading clients...</div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      data-testid="clients-page"
      className="space-y-8"
    >
      <div className="flex justify-between items-start">
        <div>
          <h1 className="font-heading text-4xl font-extrabold text-[#18181B] tracking-tight mb-2">
            Clients
          </h1>
          <p className="text-[#64748B]">Manage your client relationships</p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
          <DialogTrigger asChild>
            <Button
              data-testid="add-client-button"
              className="bg-[#2563EB] text-white hover:bg-[#2563EB]/90 h-10 px-4 rounded-lg font-medium"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Client
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="client-dialog" className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="font-heading text-2xl font-bold">
                {editingClient ? 'Edit Client' : 'Add New Client'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div data-testid="client-name-field">
                <Label htmlFor="name" className="text-sm font-medium mb-2 block">
                  Name *
                </Label>
                <Input
                  id="name"
                  data-testid="client-name-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="h-10"
                />
              </div>

              <div data-testid="client-email-field">
                <Label htmlFor="email" className="text-sm font-medium mb-2 block">
                  Email *
                </Label>
                <Input
                  id="email"
                  data-testid="client-email-input"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="h-10"
                />
              </div>

              <div data-testid="client-company-field">
                <Label htmlFor="company" className="text-sm font-medium mb-2 block">
                  Company
                </Label>
                <Input
                  id="company"
                  data-testid="client-company-input"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  className="h-10"
                />
              </div>

              <div data-testid="client-phone-field">
                <Label htmlFor="phone" className="text-sm font-medium mb-2 block">
                  Phone
                </Label>
                <Input
                  id="phone"
                  data-testid="client-phone-input"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="h-10"
                />
              </div>

              <div data-testid="client-address-field">
                <Label htmlFor="address" className="text-sm font-medium mb-2 block">
                  Address
                </Label>
                <Input
                  id="address"
                  data-testid="client-address-input"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="h-10"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  data-testid="client-cancel-button"
                  variant="outline"
                  onClick={() => handleDialogOpenChange(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  data-testid="client-save-button"
                  className="flex-1 bg-[#18181B] text-white hover:bg-[#18181B]/90"
                >
                  {editingClient ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {clients.length === 0 ? (
        <Card data-testid="no-clients-message" className="p-12 text-center border border-[#E2E8F0] rounded-xl">
          <Users className="h-16 w-16 mx-auto mb-4 text-[#CBD5E1]" />
          <h3 className="font-heading text-xl font-bold text-[#18181B] mb-2">No clients yet</h3>
          <p className="text-[#64748B] mb-6">Add your first client to start creating invoices</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clients.map((client, index) => (
            <Card
              key={client.id}
              data-testid={`client-card-${index}`}
              className="p-6 border border-[#E2E8F0] rounded-xl hover:shadow-sm hover:border-zinc-300 transition-all duration-200"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="h-12 w-12 rounded-full bg-[#2563EB]/10 flex items-center justify-center">
                  <span className="font-heading text-lg font-bold text-[#2563EB]">
                    {client.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    data-testid={`edit-client-${index}`}
                    onClick={() => handleEdit(client)}
                    className="p-2 hover:bg-[#F8FAFC] rounded-lg transition-colors"
                  >
                    <Edit2 className="h-4 w-4 text-[#64748B]" />
                  </button>
                  <button
                    data-testid={`delete-client-${index}`}
                    onClick={() => handleDelete(client.id)}
                    className="p-2 hover:bg-[#F8FAFC] rounded-lg transition-colors"
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </button>
                </div>
              </div>

              <h3 className="font-heading text-lg font-bold text-[#18181B] mb-1">{client.name}</h3>
              {client.company && (
                <p className="text-sm text-[#64748B] mb-3">{client.company}</p>
              )}
              <p className="text-sm text-[#64748B] mb-1">{client.email}</p>
              {client.phone && <p className="text-sm text-[#64748B]">{client.phone}</p>}
            </Card>
          ))}
        </div>
      )}
    </motion.div>
  );
};

export default ClientsPage;
