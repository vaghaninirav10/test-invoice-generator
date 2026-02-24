import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card } from '../components/ui/card';
import { FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    company_name: ''
  });

  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let result;
      if (isLogin) {
        result = await login(formData.email, formData.password);
      } else {
        result = await register(
          formData.email,
          formData.password,
          formData.full_name,
          formData.company_name
        );
      }

      if (!result.success) {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      <div
        className="hidden lg:flex lg:w-1/2 bg-cover bg-center relative"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1766575288426-a2a80ce57747?crop=entropy&cs=srgb&fm=jpg&q=85)'
        }}
      >
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative z-10 flex flex-col justify-center items-start p-16 text-white">
          <FileText className="h-12 w-12 mb-6" />
          <h1 className="font-heading text-5xl font-extrabold tracking-tight mb-4">
            Invoice Generator
          </h1>
          <p className="text-lg text-white/90 max-w-md">
            Create professional invoices in seconds. Manage clients, track payments, and grow your business.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          <div className="mb-8">
            <h2 className="font-heading text-3xl font-extrabold text-[#18181B] tracking-tight mb-2">
              {isLogin ? 'Welcome Back' : 'Get Started'}
            </h2>
            <p className="text-[#64748B]">
              {isLogin ? 'Sign in to your account' : 'Create your account'}
            </p>
          </div>

          <Card className="p-8 border border-[#E2E8F0] rounded-xl shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-6">
              {!isLogin && (
                <>
                  <div data-testid="register-full-name-field">
                    <Label htmlFor="full_name" className="text-sm font-medium mb-2 block">
                      Full Name
                    </Label>
                    <Input
                      id="full_name"
                      data-testid="register-full-name-input"
                      type="text"
                      placeholder="John Doe"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      required={!isLogin}
                      className="h-10"
                    />
                  </div>
                  <div data-testid="register-company-name-field">
                    <Label htmlFor="company_name" className="text-sm font-medium mb-2 block">
                      Company Name (Optional)
                    </Label>
                    <Input
                      id="company_name"
                      data-testid="register-company-name-input"
                      type="text"
                      placeholder="Acme Inc."
                      value={formData.company_name}
                      onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                      className="h-10"
                    />
                  </div>
                </>
              )}

              <div data-testid="auth-email-field">
                <Label htmlFor="email" className="text-sm font-medium mb-2 block">
                  Email
                </Label>
                <Input
                  id="email"
                  data-testid="auth-email-input"
                  type="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="h-10"
                />
              </div>

              <div data-testid="auth-password-field">
                <Label htmlFor="password" className="text-sm font-medium mb-2 block">
                  Password
                </Label>
                <Input
                  id="password"
                  data-testid="auth-password-input"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  className="h-10"
                />
              </div>

              <Button
                type="submit"
                data-testid="auth-submit-button"
                disabled={loading}
                className="w-full h-10 bg-[#18181B] text-white hover:bg-[#18181B]/90 font-medium rounded-lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Please wait...
                  </>
                ) : isLogin ? (
                  'Sign In'
                ) : (
                  'Create Account'
                )}
              </Button>
            </form>
          </Card>

          <div className="mt-6 text-center">
            <button
              type="button"
              data-testid="auth-toggle-button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-[#2563EB] hover:underline font-medium"
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AuthPage;
