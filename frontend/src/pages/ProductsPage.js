import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Plus, Package, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const ProductsPage = () => {
  const { API } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: ''
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API}/products`);
      setProducts(response.data);
    } catch (error) {
      toast.error('Failed to fetch products');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        price: parseFloat(formData.price)
      };

      if (editingProduct) {
        await axios.put(`${API}/products/${editingProduct.id}`, data);
        toast.success('Product updated successfully');
      } else {
        await axios.post(`${API}/products`, data);
        toast.success('Product created successfully');
      }
      setDialogOpen(false);
      resetForm();
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save product');
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price.toString()
    });
    setDialogOpen(true);
  };

  const handleDelete = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await axios.delete(`${API}/products/${productId}`);
      toast.success('Product deleted successfully');
      fetchProducts();
    } catch (error) {
      toast.error('Failed to delete product');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: ''
    });
    setEditingProduct(null);
  };

  const handleDialogOpenChange = (open) => {
    setDialogOpen(open);
    if (!open) {
      resetForm();
    }
  };

  if (loading) {
    return (
      <div data-testid="products-loading" className="flex items-center justify-center h-96">
        <div className="text-[#64748B]">Loading products...</div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      data-testid="products-page"
      className="space-y-8"
    >
      <div className="flex justify-between items-start">
        <div>
          <h1 className="font-heading text-4xl font-extrabold text-[#18181B] tracking-tight mb-2">
            Products & Services
          </h1>
          <p className="text-[#64748B]">Manage your product catalog</p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
          <DialogTrigger asChild>
            <Button
              data-testid="add-product-button"
              className="bg-[#2563EB] text-white hover:bg-[#2563EB]/90 h-10 px-4 rounded-lg font-medium"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="product-dialog" className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="font-heading text-2xl font-bold">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div data-testid="product-name-field">
                <Label htmlFor="name" className="text-sm font-medium mb-2 block">
                  Name *
                </Label>
                <Input
                  id="name"
                  data-testid="product-name-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="h-10"
                />
              </div>

              <div data-testid="product-description-field">
                <Label htmlFor="description" className="text-sm font-medium mb-2 block">
                  Description
                </Label>
                <Textarea
                  id="description"
                  data-testid="product-description-input"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                />
              </div>

              <div data-testid="product-price-field">
                <Label htmlFor="price" className="text-sm font-medium mb-2 block">
                  Price *
                </Label>
                <Input
                  id="price"
                  data-testid="product-price-input"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                  className="h-10"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  data-testid="product-cancel-button"
                  variant="outline"
                  onClick={() => handleDialogOpenChange(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  data-testid="product-save-button"
                  className="flex-1 bg-[#18181B] text-white hover:bg-[#18181B]/90"
                >
                  {editingProduct ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {products.length === 0 ? (
        <Card data-testid="no-products-message" className="p-12 text-center border border-[#E2E8F0] rounded-xl">
          <Package className="h-16 w-16 mx-auto mb-4 text-[#CBD5E1]" />
          <h3 className="font-heading text-xl font-bold text-[#18181B] mb-2">No products yet</h3>
          <p className="text-[#64748B] mb-6">Add your first product or service to your catalog</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product, index) => (
            <Card
              key={product.id}
              data-testid={`product-card-${index}`}
              className="p-6 border border-[#E2E8F0] rounded-xl hover:shadow-sm hover:border-zinc-300 transition-all duration-200"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="h-12 w-12 rounded-lg bg-[#F8FAFC] flex items-center justify-center">
                  <Package className="h-6 w-6 text-[#18181B]" />
                </div>
                <div className="flex gap-2">
                  <button
                    data-testid={`edit-product-${index}`}
                    onClick={() => handleEdit(product)}
                    className="p-2 hover:bg-[#F8FAFC] rounded-lg transition-colors"
                  >
                    <Edit2 className="h-4 w-4 text-[#64748B]" />
                  </button>
                  <button
                    data-testid={`delete-product-${index}`}
                    onClick={() => handleDelete(product.id)}
                    className="p-2 hover:bg-[#F8FAFC] rounded-lg transition-colors"
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </button>
                </div>
              </div>

              <h3 className="font-heading text-lg font-bold text-[#18181B] mb-2">{product.name}</h3>
              {product.description && (
                <p className="text-sm text-[#64748B] mb-3 line-clamp-2">{product.description}</p>
              )}
              <p className="font-mono text-2xl font-bold text-[#18181B]">${product.price.toFixed(2)}</p>
            </Card>
          ))}
        </div>
      )}
    </motion.div>
  );
};

export default ProductsPage;
