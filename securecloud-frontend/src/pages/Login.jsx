
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Lock,
  Mail,
  ShieldCheck,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  FileLock2,
  Shield,
  Users,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);

    try {
      const result = await login(formData.email.trim(), formData.password);
      toast.success('Welcome back!');
      
      // Check if first-time password change is required
      if (result.mustChangePassword) {
        navigate('/first-time-password-change', { state: { mustChangePassword: true } });
      } else {
        // Redirect based on role
        const redirectPath = (result.user?.role === 'admin' || result.user?.role === 'superadmin') 
          ? '/admin/dashboard' 
          : '/dashboard';
        navigate(redirectPath);
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        'Unable to sign in. Please try again.';

      toast.error(message);

      setErrors({
        password: 'Invalid email or password. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const features = [
    {
      icon: ShieldCheck,
      title: 'Advanced Encryption',
      description: 'AES-256-GCM file protection.',
    },
    {
      icon: Cloud,
      title: 'Secure Cloud Storage',
      description: 'Keep your important files secure.',
    },
    {
      icon: FileLock2,
      title: 'Private File Access',
      description: 'Access files through your account.',
    },
    {
      icon: Users,
      title: 'Access Anywhere',
      description: 'Your files whenever you need them.',
    },
  ];

  return (
    <main className="login-page">
      {/* Left promotional panel */}
      <section className="login-promo">
        <div className="login-brand">
          <div className="login-brand-icon">
            <Cloud size={25} />
          </div>

          <span>
            Secure<span className="login-brand-highlight">Cloud</span>
          </span>
        </div>

        <div className="login-promo-content">
          <div className="login-badge">
            <ShieldCheck size={16} />
            Your privacy comes first
          </div>

          <h1>
            Your files.
            <br />
            Your privacy.
            <br />
            <span>Your control.</span>
          </h1>

          <p className="login-promo-description">
            A smarter way to store, protect, and access your important
            files from anywhere.
          </p>

          <div className="login-illustration" aria-hidden="true">
            <div className="login-illustration-glow" />

            <div className="login-cloud-box">
              <Cloud size={76} strokeWidth={1.3} />

              <div className="login-lock-bubble">
                <Lock size={23} />
              </div>
            </div>

            <div className="login-floating-icon login-floating-left">
              <FileLock2 size={23} />
            </div>

            <div className="login-floating-icon login-floating-right">
              <Shield size={23} />
            </div>
          </div>

          <div className="login-feature-list">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div className="login-feature" key={feature.title}>
                  <div className="login-feature-icon">
                    <Icon size={19} />
                  </div>

                  <div>
                    <h2>{feature.title}</h2>
                    <p>{feature.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <footer className="login-promo-footer">
          <span>© {new Date().getFullYear()} SecureCloud</span>

          <span className="login-footer-security">
            <Lock size={13} />
            Privacy matters
          </span>
        </footer>
      </section>

      {/* Right login panel */}
      <section className="login-form-panel">
        <div className="login-form-container">
          {/* Mobile logo */}
          <Link to="/" className="login-mobile-brand">
            <div className="login-mobile-brand-icon">
              <Cloud size={24} />
            </div>

            <span>
              Secure<span>Cloud</span>
            </span>
          </Link>

          <div className="login-heading-icon">
            <ShieldCheck size={29} />
          </div>

          <div className="login-heading">
            <p className="login-eyebrow">WELCOME BACK</p>

            <h2>Sign in to your account</h2>

            <p>
              Enter your credentials to securely access your files.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="login-form"
          >
            {/* Email */}
            <div className="login-field">
              <label htmlFor="email">Email address</label>

              <div
                className={`login-input-wrap ${
                  errors.email ? 'login-input-error' : ''
                }`}
              >
                <Mail size={19} className="login-input-icon" />

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={loading}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? 'login-email-error' : undefined
                  }
                />
              </div>

              {errors.email && (
                <p
                  id="login-email-error"
                  className="login-error-message"
                  role="alert"
                >
                  <AlertCircle size={14} />
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="login-field">
              <div className="login-password-label">
                <label htmlFor="password">Password</label>

                <Link to="/forgot-password">
                  Forgot password?
                </Link>
              </div>

              <div
                className={`login-input-wrap ${
                  errors.password ? 'login-input-error' : ''
                }`}
              >
                <Lock size={19} className="login-input-icon" />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  disabled={loading}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? 'login-password-error' : undefined
                  }
                />

                <button
                  type="button"
                  className="login-show-password"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {errors.password && (
                <p
                  id="login-password-error"
                  className="login-error-message"
                  role="alert"
                >
                  <AlertCircle size={14} />
                  {errors.password}
                </p>
              )}
            </div>

            {/* Remember me */}
            <label className="login-remember">
              <input type="checkbox" />
              <span>Remember me</span>
            </label>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="login-submit"
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="login-spinner" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in securely
                  <ArrowRight size={19} />
                </>
              )}
            </button>
          </form>

          {/* Security note */}
          <div className="login-security-note">
            <div className="login-security-icon">
              <Lock size={18} />
            </div>

            <div>
              <h3>Your privacy is our priority</h3>
              <p>
                Sign in to manage your files in your private cloud storage.
              </p>
            </div>
          </div>

          {/* Register link */}
          <p className="login-register">
            Don't have an account?{' '}
            <Link to="/register">Create an account</Link>
          </p>

          <div className="login-protected">
            <CheckCircle2 size={15} />
            Protected account access
          </div>
        </div>

        <p className="login-mobile-footer">
          © {new Date().getFullYear()} SecureCloud
        </p>
      </section>
    </main>
  );
};

export default Login;
