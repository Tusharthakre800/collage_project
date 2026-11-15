import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { Loader2, Eye, EyeOff, Shield, AlertCircle, CheckCircle, Key } from 'lucide-react';
import { toast } from 'react-hot-toast';

const FirstTimePasswordChange = () => {
  const { user, login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [passwordData, setPasswordData] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Check if user needs to change password
  const mustChangePassword = location.state?.mustChangePassword || user?.mustChangePassword;

  if (!mustChangePassword && isAuthenticated) {
    // Redirect to appropriate dashboard based on role
    const redirectPath = (user?.role === 'admin' || user?.role === 'superadmin') ? '/admin/dashboard' : '/dashboard';
    navigate(redirectPath, { replace: true });
    return null;
  }

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    if (!passwordData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (passwordData.newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    } else if (!/[a-z]/.test(passwordData.newPassword)) {
      newErrors.newPassword = 'Password must contain at least one lowercase letter';
    } else if (!/[A-Z]/.test(passwordData.newPassword)) {
      newErrors.newPassword = 'Password must contain at least one uppercase letter';
    } else if (!/\d/.test(passwordData.newPassword)) {
      newErrors.newPassword = 'Password must contain at least one number';
    } else if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(passwordData.newPassword)) {
      newErrors.newPassword = 'Password must contain at least one special character (!@#$%^&*...)';
    }

    if (!passwordData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Password requirements
  const passwordRequirements = [
    {
      label: 'At least 8 characters',
      met: passwordData.newPassword.length >= 8,
    },
    {
      label: 'Contains uppercase letter',
      met: /[A-Z]/.test(passwordData.newPassword),
    },
    {
      label: 'Contains lowercase letter',
      met: /[a-z]/.test(passwordData.newPassword),
    },
    {
      label: 'Contains number',
      met: /\d/.test(passwordData.newPassword),
    },
    {
      label: 'Contains special character',
      met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(passwordData.newPassword),
    },
  ];

  const metRequirements = passwordRequirements.filter(r => r.met).length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const response = await authAPI.firstTimePasswordChange({
        newPassword: passwordData.newPassword,
        confirmPassword: passwordData.confirmPassword,
      });

      // Login with new credentials
      await login(response.data.data.user.email, passwordData.newPassword);
      
      toast.success('Password changed successfully! Redirecting to dashboard...');
      
      // Redirect to appropriate dashboard
      const redirectPath = (response.data.data.user.role === 'admin' || response.data.data.user.role === 'superadmin') 
        ? '/admin/dashboard' 
        : '/dashboard';
      navigate(redirectPath, { replace: true });
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to change password';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setPasswordData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600">
            <Shield className="h-8 w-8 text-white" />
          </div>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
          <div className="p-8">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-100 text-amber-600 mb-4">
                <Key className="h-8 w-8" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900">Set Your Password</h1>
              <p className="text-slate-500 mt-2">
                Welcome, {user?.name || 'Administrator'}! This is your first login.
                Please create a secure password for your account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Password Requirements */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-500" />
                  Password Requirements
                </p>
                <div className="space-y-2">
                  {passwordRequirements.map((req, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm">
                      <span className={`flex h-5 w-5 items-center justify-center rounded ${req.met ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                        {req.met ? <CheckCircle className="h-3 w-3" /> : <span className="text-xs">{index + 1}</span>}
                      </span>
                      <span className={`${req.met ? 'text-emerald-700' : 'text-slate-600'}`}>{req.label}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                    style={{ width: `${(metRequirements / passwordRequirements.length) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1 text-right">
                  {metRequirements} of {passwordRequirements.length} requirements met
                </p>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={passwordData.newPassword}
                    onChange={(e) => handleChange('newPassword', e.target.value)}
                    placeholder="Enter new password"
                    className={`input pr-12 ${errors.newPassword && submitted ? 'border-rose-500 focus:ring-rose-500' : ''}`}
                    disabled={loading}
                    autoComplete="new-password"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                  >
                    {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {errors.newPassword && submitted && (
                  <p className="mt-1 text-sm text-rose-500 flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {errors.newPassword}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={passwordData.confirmPassword}
                    onChange={(e) => handleChange('confirmPassword', e.target.value)}
                    placeholder="Confirm new password"
                    className={`input pr-12 ${errors.confirmPassword && submitted ? 'border-rose-500 focus:ring-rose-500' : ''}`}
                    disabled={loading}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {errors.confirmPassword && submitted && (
                  <p className="mt-1 text-sm text-rose-500 flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    Setting Password...
                  </>
                ) : (
                  'Set Password & Continue'
                )}
              </button>
            </form>

            {/* Info */}
            <div className="mt-6 p-4 rounded-xl bg-violet-50 border border-violet-100">
              <p className="text-sm text-violet-700 flex items-start gap-2">
                <Shield className="h-5 w-5 mt-0.5 shrink-0" />
                <span>
                  Your new password will replace the temporary one provided by the Super Admin.
                  You'll use this password for all future logins.
                </span>
              </p>
            </div>
          </div>
        </div>

        <p className="text-center text-sm text-slate-500 mt-6">
          SecureCloud Administrator Portal
        </p>
      </div>
    </div>
  );
};

export default FirstTimePasswordChange;