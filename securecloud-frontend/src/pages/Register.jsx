
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Shield,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Cloud,
  ShieldCheck,
  FileLock2,
  Users,
  ArrowRight,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Password requirements
  const requirements = [
    {
      label: 'At least 8 characters',
      met: formData.password.length >= 8,
    },
    {
      label: 'Contains uppercase letter',
      met: /[A-Z]/.test(formData.password),
    },
    {
      label: 'Contains lowercase letter',
      met: /[a-z]/.test(formData.password),
    },
    {
      label: 'Contains number',
      met: /\d/.test(formData.password),
    },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: '',
    }));
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!formData.name.trim()) {
      nextErrors.name = 'Full name is required';
    } else if (formData.name.trim().length < 2) {
      nextErrors.name = 'Name must contain at least 2 characters';
    }

    if (!formData.email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)
    ) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (!formData.password) {
      nextErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      nextErrors.password =
        'Password must contain at least 8 characters';
    } else if (!/[A-Z]/.test(formData.password)) {
      nextErrors.password =
        'Password must contain an uppercase letter';
    } else if (!/[a-z]/.test(formData.password)) {
      nextErrors.password =
        'Password must contain a lowercase letter';
    } else if (!/\d/.test(formData.password)) {
      nextErrors.password =
        'Password must contain a number';
    }

    if (!formData.confirmPassword) {
      nextErrors.confirmPassword =
        'Please confirm your password';
    } else if (
      formData.password !== formData.confirmPassword
    ) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);

    try {
      await register(
        formData.name.trim(),
        formData.email.trim(),
        formData.password
      );

      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (error) {
      const message =
        error.response?.data?.message ||
        'Registration failed. Please try again.';

      toast.error(message);

      if (
        message.toLowerCase().includes('already exists') ||
        message.toLowerCase().includes('duplicate')
      ) {
        setErrors((prev) => ({
          ...prev,
          email: 'An account with this email already exists',
        }));
      }
    } finally {
      setLoading(false);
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
    <>
      {/* Password requirement animations */}
      <style>{`
        .register-password-strength {
          margin-top: 12px;
          animation: register-strength-enter 300ms ease;
        }

        .register-strength-bars {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 7px;
          margin-bottom: 12px;
        }

        .register-strength-bar {
          height: 5px;
          border-radius: 999px;
          background: #e5e7eb;
          transition:
            background 350ms ease,
            transform 350ms ease,
            box-shadow 350ms ease;
        }

        .register-strength-bar.active {
          background: #10b981;
          transform: scaleY(1.15);
          box-shadow: 0 0 8px rgba(16, 185, 129, 0.2);
          animation: register-strength-fill 350ms ease;
        }

        .register-password-requirements {
          display: flex;
          flex-wrap: wrap;
          gap: 10px 14px;
        }

        .register-password-requirement {
          display: flex;
          align-items: center;
          gap: 5px;
          color: #94a3b8;
          font-size: 12px;
          transition:
            color 250ms ease,
            transform 250ms ease;
        }

        .register-password-requirement.active {
          color: #059669;
          animation: register-requirement-pop 350ms ease;
        }

        .register-password-requirement svg {
          flex-shrink: 0;
          color: #cbd5e1;
          transition:
            color 250ms ease,
            transform 300ms ease;
        }

        .register-password-requirement.active svg {
          color: #059669;
          transform: scale(1.12);
        }

        @keyframes register-strength-fill {
          from {
            transform: scaleX(0.5) scaleY(1);
            transform-origin: left;
          }

          to {
            transform: scaleX(1) scaleY(1.15);
            transform-origin: left;
          }
        }

        @keyframes register-requirement-pop {
          0% {
            opacity: 0.5;
            transform: translateY(3px) scale(0.95);
          }

          60% {
            transform: translateY(-2px) scale(1.04);
          }

          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes register-strength-enter {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .register-password-strength,
          .register-strength-bar,
          .register-password-requirement,
          .register-password-requirement svg {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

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

        {/* Right form panel */}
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
              <User size={29} />
            </div>

            <div className="login-heading">
              <p className="login-eyebrow">CREATE ACCOUNT</p>

              <h2>Create your account</h2>

              <p>
                Enter your details to get started with secure cloud storage.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="login-form"
            >
              {/* Name */}
              <div className="login-field">
                <label htmlFor="name">Full name</label>

                <div
                  className={`login-input-wrap ${
                    errors.name ? 'login-input-error' : ''
                  }`}
                >
                  <User size={19} className="login-input-icon" />

                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={loading}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={
                      errors.name ? 'register-name-error' : undefined
                    }
                  />
                </div>

                {errors.name && (
                  <p
                    id="register-name-error"
                    className="login-error-message"
                    role="alert"
                  >
                    <AlertCircle size={14} />
                    {errors.name}
                  </p>
                )}
              </div>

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
                      errors.email ? 'register-email-error' : undefined
                    }
                  />
                </div>

                {errors.email && (
                  <p
                    id="register-email-error"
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
                <label htmlFor="password">Password</label>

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
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={loading}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password
                        ? 'register-password-error'
                        : 'password-requirements'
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
                    id="register-password-error"
                    className="login-error-message"
                    role="alert"
                  >
                    <AlertCircle size={14} />
                    {errors.password}
                  </p>
                )}

                {/* Animated Password Requirements */}
                <div
                  id="password-requirements"
                  className="register-password-strength"
                  aria-live="polite"
                >
                  <div className="register-strength-bars">
                    {requirements.map((req, index) => (
                      <div
                        key={index}
                        className={`register-strength-bar ${
                          req.met ? 'active' : ''
                        }`}
                      />
                    ))}
                  </div>

                  <div className="register-password-requirements">
                    {requirements.map((req, index) => (
                      <div
                        key={index}
                        className={`register-password-requirement ${
                          req.met ? 'active' : ''
                        }`}
                      >
                        <CheckCircle2 size={13} />
                        <span>{req.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="login-field">
                <label htmlFor="confirmPassword">Confirm password</label>

                <div
                  className={`login-input-wrap ${
                    errors.confirmPassword ? 'login-input-error' : ''
                  }`}
                >
                  <Lock size={19} className="login-input-icon" />

                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    disabled={loading}
                    aria-invalid={Boolean(errors.confirmPassword)}
                    aria-describedby={
                      errors.confirmPassword
                        ? 'register-confirm-error'
                        : undefined
                    }
                  />

                  <button
                    type="button"
                    className="login-show-password"
                    onClick={() =>
                      setShowConfirmPassword((prev) => !prev)
                    }
                    aria-label={
                      showConfirmPassword ? 'Hide password' : 'Show password'
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>

                {errors.confirmPassword && (
                  <p
                    id="register-confirm-error"
                    className="login-error-message"
                    role="alert"
                  >
                    <AlertCircle size={14} />
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="login-submit"
              >
                {loading ? (
                  <>
                    <Loader2 size={19} className="login-spinner" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Create account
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
                  Create an account to manage your files in your private cloud storage.
                </p>
              </div>
            </div>

            {/* Login link */}
            <p className="login-register">
              Already have an account?{' '}
              <Link to="/login">Sign in</Link>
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
    </>
  );
};

export default Register;
