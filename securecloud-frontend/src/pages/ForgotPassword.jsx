import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  ShieldCheck,
  Cloud,
  Loader2,
  ArrowRight,
  Lock,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { authAPI } from '../services/api';

const ForgotPassword = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const validateEmail = (value) => {
    if (!value.trim()) {
      return 'Email address is required';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return 'Please enter a valid email address';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const emailError = validateEmail(email);
    if (emailError) {
      setError(emailError);
      return;
    }

    setLoading(true);
    setError('');

    try {
      await authAPI.forgotPassword({ email: email.trim() });
      
      setSuccess(true);
      toast.success('If an account with that email exists, a password reset link has been sent.');
    } catch (err) {
      const message = err.response?.data?.message || 'Unable to process request. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setEmail(e.target.value);
    if (error) setError('');
  };

  const handleResend = async () => {
    if (!email.trim()) return;
    
    setLoading(true);
    setError('');
    
    try {
      await authAPI.forgotPassword({ email: email.trim() });
      toast.success('Password reset link has been sent again.');
    } catch (err) {
      const message = err.response?.data?.message || 'Unable to resend. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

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
              <RotateCcw size={23} />
            </div>

            <div className="login-floating-icon login-floating-right">
              <ShieldCheck size={23} />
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
            <p className="login-eyebrow">RESET PASSWORD</p>

            <h2>Forgot your password?</h2>

            {success ? (
              <p>
                We've sent a password reset link to <strong>{email}</strong>.
                Please check your inbox (and spam folder) and follow the link to
                create a new password.
              </p>
            ) : (
              <p>
                No worries. Enter your email address and we'll send you a secure
                link to reset your password.
              </p>
            )}
          </div>

          {!success && (
            <form onSubmit={handleSubmit} noValidate className="login-form">
              {/* Email */}
              <div className="login-field">
                <label htmlFor="email">Email address</label>

                <div
                  className={`login-input-wrap ${error ? 'login-input-error' : ''}`}
                >
                  <Mail size={19} className="login-input-icon" />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={handleChange}
                    disabled={loading}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'forgot-email-error' : undefined}
                  />
                </div>

                {error && (
                  <p
                    id="forgot-email-error"
                    className="login-error-message"
                    role="alert"
                  >
                    <AlertCircle size={14} />
                    {error}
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
                    Sending...
                  </>
                ) : (
                  <>
                    Send reset link
                    <ArrowRight size={19} />
                  </>
                )}
              </button>
            </form>
          )}

          {success && (
            <div className="login-success">
              <div className="login-success-icon">
                <CheckCircle2 size={28} />
              </div>
              <h3>Check your email</h3>
              <p>
                A password reset link has been sent to <strong>{email}</strong>.
                The link expires in 15 minutes for security.
              </p>
              
              <div className="login-success-actions">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={loading}
                  className="login-resend"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="login-spinner" />
                      Resending...
                    </>
                  ) : (
                    <>
                      <RotateCcw size={16} />
                      Resend email
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Back to login */}
          <p className="login-register">
            <Link to="/login" style={{ textDecoration: 'none', color: 'inherit' }}>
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

export default ForgotPassword;