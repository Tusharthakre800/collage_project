import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Lock,
  ShieldCheck,
  Cloud,
  Loader2,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { authAPI } from '../services/api';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [tokenValid, setTokenValid] = useState(null);
  const [success, setSuccess] = useState(false);

  // Check reset token availability.
  useEffect(() => {
    if (!token) {
      setTokenValid(false);
      return;
    }

    // Actual token validation happens on backend during submission.
    setTokenValid(true);
  }, [token]);

  // Password requirements.
  const passwordRequirements = [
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
    {
      label: 'Contains special character',
      met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(formData.password),
    },
  ];

  // Validate form.
  const validateForm = () => {
    const newErrors = {};

    if (!formData.password) {
      newErrors.password = 'New password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (!/[a-z]/.test(formData.password)) {
      newErrors.password =
        'Password must contain at least one lowercase letter';
    } else if (!/[A-Z]/.test(formData.password)) {
      newErrors.password =
        'Password must contain at least one uppercase letter';
    } else if (!/\d/.test(formData.password)) {
      newErrors.password =
        'Password must contain at least one number';
    } else if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(formData.password)) {
      newErrors.password =
        'Password must contain at least one special character (!@#$%^&*...)';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (
      formData.password !== formData.confirmPassword
    ) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Submit password reset.
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    if (!token) {
      toast.error('Invalid reset token');
      return;
    }

    setLoading(true);

    try {
      await authAPI.resetPassword(token, {
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });

      setSuccess(true);

      toast.success(
        'Password reset successfully. You can now log in.'
      );

      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Unable to reset password. Please try again.';

      if (
        message.toLowerCase().includes('expired') ||
        message.toLowerCase().includes('invalid')
      ) {
        setTokenValid(false);
      }

      setErrors({ form: message });
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // Handle input changes.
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

    if (errors.form) {
      setErrors((prev) => ({
        ...prev,
        form: '',
      }));
    }
  };

  // Invalid token screen.
  if (tokenValid === false) {
    return (
      <main className="login-page">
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
              A smarter way to store, protect, and access your
              important files from anywhere.
            </p>

            <footer className="login-promo-footer">
              <span>© {new Date().getFullYear()} SecureCloud</span>

              <span className="login-footer-security">
                <Lock size={13} />
                Privacy matters
              </span>
            </footer>
          </div>
        </section>

        <section className="login-form-panel">
          <div className="login-form-container">
            <Link to="/" className="login-mobile-brand">
              <div className="login-mobile-brand-icon">
                <Cloud size={24} />
              </div>

              <span>
                Secure<span>Cloud</span>
              </span>
            </Link>

            <div className="login-heading-icon">
              <AlertCircle size={29} className="text-rose-500" />
            </div>

            <div className="login-heading">
              <p className="login-eyebrow">INVALID LINK</p>

              <h2>Reset link expired or invalid</h2>

              <p>
                This password reset link has expired or is invalid.
                For security reasons, reset links expire after 15 minutes.
              </p>
            </div>

            <div className="login-success-actions">
              <Link
                to="/forgot-password"
                className="login-submit"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                }}
              >
                <RotateCcw size={19} className="mr-2" />
                Request new reset link
              </Link>
            </div>

            <p className="login-register">
              <Link
                to="/login"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                ← Back to sign in
              </Link>
            </p>
          </div>
        </section>
      </main>
    );
  }

  // Success screen.
  if (success) {
    return (
      <main className="login-page">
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
              A smarter way to store, protect, and access your
              important files from anywhere.
            </p>

            <footer className="login-promo-footer">
              <span>© {new Date().getFullYear()} SecureCloud</span>

              <span className="login-footer-security">
                <Lock size={13} />
                Privacy matters
              </span>
            </footer>
          </div>
        </section>

        <section className="login-form-panel">
          <div className="login-form-container">
            <Link to="/" className="login-mobile-brand">
              <div className="login-mobile-brand-icon">
                <Cloud size={24} />
              </div>

              <span>
                Secure<span>Cloud</span>
              </span>
            </Link>

            <div className="login-heading-icon">
              <CheckCircle2 size={29} className="text-emerald-500" />
            </div>

            <div className="login-heading">
              <p className="login-eyebrow">SUCCESS</p>

              <h2>Password reset complete</h2>

              <p>
                Your password has been updated successfully.
                Redirecting to sign in...
              </p>
            </div>

            <div className="login-success">
              <div className="login-success-icon">
                <CheckCircle2 size={28} />
              </div>

              <h3>All set!</h3>

              <p>
                You can now log in with your new password.
              </p>
            </div>

            <p className="login-register">
              <Link
                to="/login"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                ← Back to sign in
              </Link>
            </p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="login-page">

      {/* Animated password requirement styles */}
      <style>{`
        .password-strength {
          margin: 4px 0 22px;
        }

        .password-strength-bars {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 7px;
          margin-bottom: 13px;
        }

        .password-strength-bar {
          height: 5px;
          border-radius: 999px;
          background: #e5e7eb;
          transition:
            background 350ms ease,
            transform 350ms ease,
            box-shadow 350ms ease;
        }

        .password-strength-bar.active {
          background: #10b981;
          transform: scaleY(1.15);
          box-shadow: 0 0 8px rgba(16, 185, 129, 0.2);
          animation: securecloud-strength-fill 350ms ease;
        }

        .password-requirements {
          display: flex;
          flex-wrap: wrap;
          gap: 10px 16px;
        }

        .password-requirement {
          display: flex;
          align-items: center;
          gap: 5px;
          color: #94a3b8;
          font-size: 13px;
          transition:
            color 250ms ease,
            transform 250ms ease;
        }

        .password-requirement.active {
          color: #059669;
          animation: securecloud-requirement-pop 350ms ease;
        }

        .requirement-icon {
          flex-shrink: 0;
          color: #cbd5e1;
          transition:
            color 250ms ease,
            transform 300ms ease;
        }

        .password-requirement.active .requirement-icon {
          color: #059669;
          transform: scale(1.12);
        }

        @keyframes securecloud-requirement-pop {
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

        @keyframes securecloud-strength-fill {
          from {
            transform: scaleX(0.5) scaleY(1);
            transform-origin: left;
          }

          to {
            transform: scaleX(1) scaleY(1.15);
            transform-origin: left;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .password-strength-bar,
          .password-requirement,
          .requirement-icon {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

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
              <ShieldCheck size={23} />
            </div>

            <div className="login-floating-icon login-floating-right">
              <RotateCcw size={23} />
            </div>
          </div>

          <footer className="login-promo-footer">
            <span>© {new Date().getFullYear()} SecureCloud</span>

            <span className="login-footer-security">
              <Lock size={13} />
              Privacy matters
            </span>
          </footer>
        </div>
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
            <ShieldCheck size={29} />
          </div>

          <div className="login-heading">
            <p className="login-eyebrow">NEW PASSWORD</p>

            <h2>Create a new password</h2>

            <p>
              Your new password must be different from previous
              passwords. Make it strong and unique.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="login-form"
          >

            {/* New Password */}
            <div className="login-field">
              <label htmlFor="password">New password</label>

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
                  placeholder="Enter new password"
                  value={formData.password}
                  onChange={handleChange}
                  disabled={loading}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password
                      ? 'reset-password-error'
                      : 'password-requirements'
                  }
                />

                <button
                  type="button"
                  className="login-show-password"
                  onClick={() =>
                    setShowPassword((prev) => !prev)
                  }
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
                  id="reset-password-error"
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
                className="password-strength"
                aria-live="polite"
              >
                {/* Four animated bars */}
                <div className="password-strength-bars">
                  {passwordRequirements.map((req, index) => (
                    <div
                      key={index}
                      className={`password-strength-bar ${
                        req.met ? 'active' : ''
                      }`}
                    />
                  ))}
                </div>

                {/* Requirement labels */}
                <div className="password-requirements">
                  {passwordRequirements.map((req, index) => (
                    <div
                      key={index}
                      className={`password-requirement ${
                        req.met ? 'active' : ''
                      }`}
                    >
                      <CheckCircle2
                        size={14}
                        className="requirement-icon"
                      />

                      <span>{req.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="login-field">
              <label htmlFor="confirmPassword">
                Confirm new password
              </label>

              <div
                className={`login-input-wrap ${
                  errors.confirmPassword ? 'login-input-error' : ''
                }`}
              >
                <Lock size={19} className="login-input-icon" />

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={
                    showConfirmPassword ? 'text' : 'password'
                  }
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  disabled={loading}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword
                      ? 'reset-confirm-error'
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
                    showConfirmPassword
                      ? 'Hide password'
                      : 'Show password'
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
                  id="reset-confirm-error"
                  className="login-error-message"
                  role="alert"
                >
                  <AlertCircle size={14} />
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            {/* Form-level error */}
            {errors.form && (
              <div className="login-form-error" role="alert">
                <AlertCircle size={14} />
                {errors.form}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="login-submit"
            >
              {loading ? (
                <>
                  <Loader2
                    size={19}
                    className="login-spinner"
                  />
                  Resetting...
                </>
              ) : (
                <>
                  Reset password
                  <ArrowRight size={19} />
                </>
              )}
            </button>
          </form>

          {/* Back to login */}
          <p className="login-register">
            <Link
              to="/login"
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              ← Back to sign in
            </Link>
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

export default ResetPassword;