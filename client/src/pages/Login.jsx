import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ChevronRight, Leaf, ArrowLeft } from 'lucide-react';
import { useAuth, useModal } from '../context/contexts';
import { apiFetch, EMAIL_REGEX } from '../utils/api';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { showPopup } = useModal();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6 || formData.password.length > 64) {
      newErrors.password = 'Password must be between 6 and 64 characters';
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});

    try {
      setSubmitting(true);
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(formData),
      });

      login(data);
      const redirectTo = location.state?.from;

      showPopup({
        title: 'Sign In Successful',
        message: `Welcome back to GreenThumb, ${data.username}!`,
        type: 'success',
        onConfirm: () => {
          if (data.isAdmin) {
            navigate('/admin/dashboard', { replace: true });
          } else {
            navigate(redirectTo || '/', { replace: true });
          }
        },
      });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen py-10 flex items-center justify-center bg-base-100 px-4 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/10 blur-[120px] pointer-events-none animate-float"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-accent/15 blur-[120px] pointer-events-none animate-float-delayed"></div>

      <div className="flex flex-col lg:flex-row glass-card rounded-[32px] shadow-2xl max-w-5xl w-full overflow-hidden border border-base-300/40 relative z-10">
        {/* Left Side: Editorial Banner */}
        <div className="hidden lg:block lg:w-1/2 relative min-h-[300px] lg:min-h-full bg-[#0a1510]">
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/45 to-black/75 z-10"></div>
          <img
            src="https://i.pinimg.com/736x/38/d6/0f/38d60f4512bb70144cda861a22f42c70.jpg"
            alt="Interior room decorated with premium plants"
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 z-20 p-12 flex flex-col justify-between text-white">
            <Link to="/" className="flex items-center gap-2 text-white">
              <Leaf className="h-6 w-6 text-accent" />
              <span className="text-xl font-bold tracking-wider font-heading">GREENTHUMB</span>
            </Link>
            <div className="space-y-4">
              <p className="text-accent font-semibold tracking-wider text-sm uppercase">Curated Greenery</p>
              <h2 className="text-4xl font-bold font-heading leading-tight max-w-sm">
                Bring nature into your modern sanctuary.
              </h2>
              <p className="text-white/80 text-sm max-w-xs">
                Explore our selection of plants grown with care and delivered directly to your doorstep.
              </p>
            </div>
            <p className="text-white/60 text-sm">&copy; {new Date().getFullYear()} GreenThumb Nursery</p>
          </div>
        </div>

        {/* Right Side: Form Container */}
        <div className="w-full lg:w-1/2 p-8 sm:p-12 lg:p-16 bg-base-200/40 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div className="flex items-center justify-between gap-4">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-base-content/75 hover:text-primary transition-colors"
              >
                <ArrowLeft className="h-4 w-4" /> Back to Home
              </Link>
              <Link to="/" className="lg:hidden inline-flex items-center gap-2 text-primary font-bold font-heading">
                <Leaf className="h-5 w-5 text-accent" />
                <span className="tracking-wider">GREENTHUMB</span>
              </Link>
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight text-base-content font-heading">Welcome back</h1>
              <p className="text-base-content/75 text-sm">Enter your credentials to access your nursery account.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Email Input */}
              <div className="form-control w-full space-y-2">
                <label className="text-sm font-semibold text-base-content/80 ml-1">Email address</label>
                <div className="relative mt-2">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-base-content/40" />
                  <input
                    type="email"
                    name="email"
                    placeholder="name@example.com"
                    className={`input input-bordered w-full pl-12 pr-5 rounded-2xl glass-input ${errors.email ? 'border-error' : ''}`}
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>
                {errors.email && <span className="text-error text-xs mt-1 ml-2 font-medium">{errors.email}</span>}
              </div>

              {/* Password Input */}
              <div className="form-control w-full space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="text-sm font-semibold text-base-content/80">Password</label>
                  <button
                    type="button"
                    onClick={() =>
                      showPopup({
                        title: 'Password Recovery',
                        message: 'Please contact support@greenthumb.com from your registered email address for account recovery assistance.',
                        type: 'info',
                      })
                    }
                    className="text-xs text-primary hover:text-accent font-medium transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative mt-2">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-base-content/40" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Enter your password"
                    className={`input input-bordered w-full pl-12 pr-12 rounded-2xl glass-input ${errors.password ? 'border-error' : ''}`}
                    value={formData.password}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {errors.password && <span className="text-error text-xs mt-1 ml-2 font-medium">{errors.password}</span>}
              </div>

              {errors.form && (
                <div className="p-4 bg-error/10 border border-error/20 rounded-2xl text-center">
                  <p className="text-error text-sm font-semibold">{errors.form}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary w-full h-12 rounded-2xl btn-premium text-sm font-semibold shadow-md flex items-center justify-center gap-2"
              >
                {submitting ? 'Signing In...' : 'Sign In'} <ChevronRight className="h-4 w-4" />
              </button>

              <p className="text-sm text-center text-base-content/70">
                Don&apos;t have an account?{' '}
                <Link to="/register" className="text-primary hover:text-accent font-semibold transition-colors">
                  Create an account
                </Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
