import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usersAPI } from '../services/api';
import { validateProfilePicture } from '../utils/helpers';
import {
  User,
  Mail,
  Lock,
  Loader2,
  CheckCircle,
  Eye,
  EyeOff,
  Shield,
  AlertCircle,
  KeyRound,
  Copy,
  Check,
  ArrowRight,
  Fingerprint,
  CalendarDays,
  ShieldCheck,
  Sparkles,
  Camera,
  X,
  Upload,
  CloudUpload,
  Database,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import Avatar from '../components/Avatar';

// Format bytes helper
const formatBytes = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const Profile = () => {
  const { user, updateProfile, changePassword, refreshProfile } = useAuth();

  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // Profile picture state
  const [profilePicture, setProfilePicture] = useState(null);
  const [picturePreview, setPicturePreview] = useState(null);
  const [pictureUploading, setPictureUploading] = useState(false);
  const [pictureError, setPictureError] = useState(null);

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [focusedField, setFocusedField] = useState(null);
  const [copied, setCopied] = useState(false);

  // Keep the form synchronized with the authenticated user.
  useEffect(() => {
    setProfileData({
      name: user?.name || '',
      email: user?.email || '',
    });
  }, [user?.name, user?.email]);

  // Load profile picture from user data
  useEffect(() => {
    setProfilePicture(user?.profilePicture || null);
  }, [user?.profilePicture]);

  const handlePictureChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validation = validateProfilePicture(file);
    if (!validation.valid) {
      setPictureError(validation.error);
      return;
    }

    setPictureError(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPicturePreview(reader.result);
    };
    reader.readAsDataURL(file);
    setProfilePicture(file);
  };

  const handlePictureUpload = async () => {
    if (!profilePicture || pictureUploading) return;
    
    if (typeof profilePicture === 'string') {
      // Already uploaded (existing picture)
      return;
    }

    setPictureUploading(true);
    setPictureError(null);

    try {
      const response = await usersAPI.uploadProfilePicture(profilePicture);
      const updatedUser = response.data.data.user;
      
      // Update the user in auth context
      await refreshProfile();
      
      setPicturePreview(null);
      setProfilePicture(updatedUser.profilePicture);
      toast.success('Profile picture updated successfully');
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to upload profile picture';
      setPictureError(message);
      toast.error(message);
    } finally {
      setPictureUploading(false);
    }
  };

  const handlePictureRemove = async () => {
    if (pictureUploading) return;

    if (!window.confirm('Are you sure you want to remove your profile picture?')) {
      return;
    }

    setPictureUploading(true);
    setPictureError(null);

    try {
      await usersAPI.removeProfilePicture();
      await refreshProfile();
      
      setProfilePicture(null);
      setPicturePreview(null);
      toast.success('Profile picture removed successfully');
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to remove profile picture';
      setPictureError(message);
      toast.error(message);
    } finally {
      setPictureUploading(false);
    }
  };

  const handlePictureCancel = () => {
    if (typeof profilePicture === 'string') {
      // Revert to existing picture
      setPicturePreview(null);
      setProfilePicture(user?.profilePicture || null);
    } else {
      // Clear new file selection
      setProfilePicture(user?.profilePicture || null);
      setPicturePreview(null);
    }
    setPictureError(null);
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfileData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setProfileSaved(false);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    const name = profileData.name.trim();

    if (!name) {
      toast.error('Name cannot be empty');
      return;
    }

    setProfileLoading(true);

    try {
      await updateProfile({
        ...profileData,
        name,
      });

      setProfileData((prev) => ({
        ...prev,
        name,
      }));

      setProfileSaved(true);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          'Failed to update profile'
      );
    } finally {
      setProfileLoading(false);
    }
  };

  const validatePasswordForm = () => {
    const errors = {};

    if (!passwordData.currentPassword) {
      errors.currentPassword = 'Current password is required';
    }

    if (!passwordData.newPassword) {
      errors.newPassword = 'New password is required';
    } else if (passwordData.newPassword.length < 8) {
      errors.newPassword = 'Password must be at least 8 characters';
    } else if (!/[A-Z]/.test(passwordData.newPassword)) {
      errors.newPassword = 'Include at least one uppercase letter';
    } else if (!/[a-z]/.test(passwordData.newPassword)) {
      errors.newPassword = 'Include at least one lowercase letter';
    } else if (!/\d/.test(passwordData.newPassword)) {
      errors.newPassword = 'Include at least one number';
    } else if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(passwordData.newPassword)) {
      errors.newPassword = 'Include at least one special character (!@#$%^&*...)';
    }

    if (
      passwordData.newPassword &&
      passwordData.newPassword === passwordData.currentPassword
    ) {
      errors.newPassword =
        'New password must be different from your current password';
    }

    if (!passwordData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your new password';
    } else if (
      passwordData.newPassword !== passwordData.confirmPassword
    ) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setPasswordErrors(errors);

    return Object.keys(errors).length === 0;
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswordData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setPasswordErrors((prev) => ({
      ...prev,
      [name]: '',
    }));
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (!validatePasswordForm()) return;

    setPasswordLoading(true);

    try {
      await changePassword(
        passwordData.currentPassword,
        passwordData.newPassword
      );

      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      setPasswordErrors({});

      setShowPasswords({
        current: false,
        new: false,
        confirm: false,
      });

      toast.success('Password changed successfully');
    } catch (error) {
      const message =
        error.response?.data?.message ||
        'Failed to change password';

      toast.error(message);

      if (message.toLowerCase().includes('incorrect')) {
        setPasswordErrors({
          currentPassword: 'Current password is incorrect',
        });
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  const passwordRequirements = [
    {
      label: '8+ characters',
      met: passwordData.newPassword.length >= 8,
    },
    {
      label: 'Uppercase',
      met: /[A-Z]/.test(passwordData.newPassword),
    },
    {
      label: 'Lowercase',
      met: /[a-z]/.test(passwordData.newPassword),
    },
    {
      label: 'Number',
      met: /\d/.test(passwordData.newPassword),
    },
    {
      label: 'Special char',
      met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(passwordData.newPassword),
    },
  ];

  const requirementCount = passwordRequirements.filter(
    (item) => item.met
  ).length;

  const passwordStrength = [
    { label: 'Enter a password', color: 'bg-gray-200' },
    { label: 'Very Weak', color: 'bg-rose-500' },
    { label: 'Weak', color: 'bg-rose-500' },
    { label: 'Fair', color: 'bg-amber-500' },
    { label: 'Good', color: 'bg-blue-500' },
    { label: 'Strong', color: 'bg-emerald-500' },
  ][requirementCount];

  const inputClasses = (name) =>
    `w-full rounded-xl border bg-white py-3.5 pl-11 pr-12 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400
    ${
      passwordErrors[name]
        ? 'border-rose-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10'
        : focusedField === name
          ? 'border-indigo-500 ring-4 ring-indigo-500/10'
          : 'border-gray-200 hover:border-gray-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10'
    }`;

  const togglePassword = (key) => {
    setShowPasswords((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleCopyId = async () => {
    if (!user?._id) {
      toast.error('User ID is unavailable');
      return;
    }

    try {
      await navigator.clipboard.writeText(user._id);
      setCopied(true);
      toast.success('User ID copied');

      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      toast.error('Unable to copy User ID');
    }
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Not available';

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Profile hero */}
        <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-violet-900 to-purple-700 p-6 text-white shadow-xl sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-80 w-80 rounded-full bg-fuchsia-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 left-1/3 -z-10 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" />
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
            <div className="relative mx-auto shrink-0 sm:mx-0">
              <Avatar
                name={user?.name}
                profilePicture={picturePreview || (typeof profilePicture === 'string' ? profilePicture : user?.profilePicture)}
                size="3xl"
                className="rounded-full ring-4 ring-white/80 shadow-2xl"
              />
              <label htmlFor="profile-picture-input" title="Change profile picture" className="absolute bottom-1 right-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-4 border-indigo-900 bg-white text-indigo-700 shadow-lg transition hover:scale-105 hover:bg-indigo-50">
                <Camera className="h-5 w-5" />
              </label>
            </div>
            <input
              id="profile-picture-input"
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={handlePictureChange}
              className="hidden"
              disabled={pictureUploading}
            />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-100 backdrop-blur">
                <ShieldCheck className="h-4 w-4 text-emerald-300" /> Account Settings
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Profile Settings</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-indigo-100/85 sm:text-base">Manage your personal information and keep your SecureCloud account protected.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3 sm:justify-start">
                <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-2 text-sm font-semibold text-emerald-200"><ShieldCheck className="h-4 w-4" /> Protected account</span>
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white"><CalendarDays className="h-4 w-4" /> Member since {memberSince}</span>
              </div>
            </div>
            <div className="hidden shrink-0 items-center justify-center lg:flex">
              <div className="flex h-36 w-36 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/80 shadow-inner backdrop-blur-sm">
                <CloudUpload className="h-20 w-20 stroke-[1.2]" />
              </div>
            </div>
          </div>
        </section>

        {/* Responsive content grid */}
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
          <div className="space-y-6">
            {/* Profile picture card */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><Camera className="h-5 w-5" /></div>
                <div><h2 className="font-bold text-slate-900">Profile Picture</h2><p className="mt-0.5 text-xs text-slate-500">Upload a photo to personalize your account.</p></div>
              </div>
              <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
                <Avatar name={user?.name} profilePicture={picturePreview || (typeof profilePicture === 'string' ? profilePicture : user?.profilePicture)} size="2xl" className="mx-auto shrink-0 rounded-full ring-4 ring-indigo-50 sm:mx-0" />
                <div className="min-w-0 flex-1 text-center sm:text-left">
                  <p className="font-semibold text-slate-900">{picturePreview ? 'New picture selected' : profilePicture && typeof profilePicture === 'string' ? 'Current profile picture' : 'No picture uploaded'}</p>
                  <p className="mt-1 text-sm text-slate-500">JPG, JPEG, PNG or WebP · Maximum 2 MB</p>
                  {pictureError && <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-rose-600 sm:justify-start"><AlertCircle className="h-4 w-4 shrink-0" />{pictureError}</p>}
                  <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                    {picturePreview ? <>
                      <button type="button" onClick={handlePictureUpload} disabled={pictureUploading} className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-50">{pictureUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{pictureUploading ? 'Uploading...' : 'Save picture'}</button>
                      <button type="button" onClick={handlePictureCancel} disabled={pictureUploading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><X className="h-4 w-4" /> Cancel</button>
                    </> : <label htmlFor="profile-picture-input" className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"><Upload className="h-4 w-4" /> Change picture</label>}
                    {profilePicture && typeof profilePicture === 'string' && !picturePreview && <button type="button" onClick={handlePictureRemove} disabled={pictureUploading} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"><X className="h-4 w-4" /> Remove</button>}
                  </div>
                </div>
              </div>
            </section>

            {/* Password card */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><KeyRound className="h-5 w-5" /></div>
                <div><h2 className="font-bold text-slate-900">Change Password</h2><p className="mt-0.5 text-xs text-slate-500">Use a strong password to protect your files.</p></div>
              </div>
              <form onSubmit={handlePasswordSubmit} className="space-y-4 p-5 sm:p-6">
                {[
                  { name: 'currentPassword', label: 'Current Password', key: 'current', placeholder: 'Enter current password' },
                  { name: 'newPassword', label: 'New Password', key: 'new', placeholder: 'Enter new password' },
                  { name: 'confirmPassword', label: 'Confirm New Password', key: 'confirm', placeholder: 'Confirm new password' },
                ].map((field) => <div key={field.name}>
                  <label htmlFor={field.name} className="mb-2 block text-sm font-semibold text-slate-700">{field.label}</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input id={field.name} name={field.name} type={showPasswords[field.key] ? 'text' : 'password'} autoComplete={field.key === 'current' ? 'current-password' : 'new-password'} value={passwordData[field.name]} onChange={handlePasswordChange} onFocus={() => setFocusedField(field.name)} onBlur={() => setFocusedField(null)} placeholder={field.placeholder} disabled={passwordLoading} className={`w-full rounded-xl border bg-slate-50 py-3 pl-10 pr-11 text-sm text-slate-900 outline-none transition focus:bg-white focus:ring-4 focus:ring-violet-500/10 ${passwordErrors[field.name] ? 'border-rose-400' : 'border-slate-200 focus:border-violet-500'}`} />
                    <button type="button" aria-label={showPasswords[field.key] ? 'Hide password' : 'Show password'} onClick={() => togglePassword(field.key)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-violet-600">{showPasswords[field.key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                  </div>
                  {passwordErrors[field.name] && <p className="mt-1.5 text-xs text-rose-600">{passwordErrors[field.name]}</p>}
                </div>)}
                {passwordData.newPassword && <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center justify-between text-xs"><span className="font-semibold text-slate-600">Password strength</span><span className="font-bold text-violet-600">{passwordStrength.label}</span></div>
                  <div className="mt-3 flex gap-1.5">{passwordRequirements.map((item) => <div key={item.label} className={`h-1.5 flex-1 rounded-full ${item.met ? passwordStrength.color : 'bg-slate-200'}`} />)}</div>
                  <div className="mt-3 grid grid-cols-2 gap-2">{passwordRequirements.map((item) => <span key={item.label} className={`text-xs ${item.met ? 'text-emerald-600' : 'text-slate-500'}`}>{item.met ? '✓' : '○'} {item.label}</span>)}</div>
                </div>}
                <button type="submit" disabled={passwordLoading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/15 transition hover:from-violet-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{passwordLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}{passwordLoading ? 'Updating password...' : 'Update Password'}</button>
              </form>
            </section>
          </div>

          <div className="space-y-6">
            {/* Personal information card */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><User className="h-5 w-5" /></div>
                <div><h2 className="font-bold text-slate-900">Personal Information</h2><p className="mt-0.5 text-xs text-slate-500">Update your account details.</p></div>
              </div>
              <form onSubmit={handleProfileSubmit} className="space-y-5 p-5 sm:p-6">
                <div><label htmlFor="name" className="mb-2 block text-sm font-semibold text-slate-700">Full Name</label><div className="relative"><User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input id="name" name="name" type="text" autoComplete="name" value={profileData.name} onChange={handleProfileChange} maxLength={100} required disabled={profileLoading} placeholder="Enter your full name" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10" /></div></div>
                <div><label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">Email Address</label><div className="relative"><Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input id="email" name="email" type="email" autoComplete="email" value={profileData.email} readOnly className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 py-3 pl-10 pr-11 text-sm text-slate-500" /><Lock className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /></div><p className="mt-2 text-xs text-slate-500">Your email address cannot be changed here.</p></div>
                <button type="submit" disabled={profileLoading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/15 transition hover:from-violet-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{profileLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : profileSaved ? <CheckCircle className="h-4 w-4" /> : <Check className="h-4 w-4" />}{profileLoading ? 'Saving changes...' : profileSaved ? 'Saved successfully' : 'Save Changes'}</button>
              </form>
            </section>

            {/* Storage Information */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Database className="h-5 w-5" /></div>
                <div><h2 className="font-bold text-slate-900">Storage</h2><p className="mt-0.5 text-xs text-slate-500">View your storage allocation and usage.</p></div>
              </div>
              <div className="p-5 sm:p-6">
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-slate-700">Storage Usage</span>
                      <span className="text-sm font-semibold text-slate-900">
                        {user?.storageUsagePercent || 0}%
                      </span>
                    </div>
                    <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                        style={{ width: `${user?.storageUsagePercent || 0}%` }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50">
                      <p className="text-xs text-slate-500">Total Allocated</p>
                      <p className="text-lg font-bold text-slate-900 mt-1">
                        {formatBytes(user?.storageLimit || 0)}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50">
                      <p className="text-xs text-slate-500">Used</p>
                      <p className="text-lg font-bold text-slate-900 mt-1">
                        {formatBytes(user?.storageUsed || 0)}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50">
                      <p className="text-xs text-slate-500">Available</p>
                      <p className="text-lg font-bold text-emerald-600 mt-1">
                        {formatBytes(user?.availableStorage || 0)}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                      <p className="text-xs text-emerald-700">Base Storage</p>
                      <p className="text-lg font-bold text-emerald-900 mt-1">
                        {formatBytes(300 * 1024 * 1024)}
                      </p>
                      <p className="text-xs text-emerald-600 mt-1">Guaranteed</p>
                    </div>
                    <div className="p-4 rounded-xl bg-violet-50 border border-violet-100">
                      <p className="text-xs text-violet-700">Additional Storage</p>
                      <p className="text-lg font-bold text-violet-900 mt-1">
                        {formatBytes(user?.additionalStorage || 0)}
                      </p>
                      <p className="text-xs text-violet-600 mt-1">Up to 200 MB</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Account information */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><Fingerprint className="h-5 w-5" /></div>
                <div><h2 className="font-bold text-slate-900">Account Information</h2><p className="mt-0.5 text-xs text-slate-500">Your SecureCloud account details.</p></div>
              </div>
              <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 sm:p-6">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4"><div className="flex items-center gap-3"><div className="rounded-lg bg-white p-2.5 text-violet-600 shadow-sm"><CalendarDays className="h-5 w-5" /></div><div className="min-w-0"><p className="text-xs text-slate-500">Member Since</p><p className="mt-1 text-sm font-bold text-slate-900">{memberSince}</p></div></div></div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4"><div className="flex items-center gap-3"><div className="rounded-lg bg-white p-2.5 text-violet-600 shadow-sm"><Fingerprint className="h-5 w-5" /></div><div className="min-w-0 flex-1"><p className="text-xs text-slate-500">User ID</p><p className="mt-1 break-all font-mono text-xs font-semibold text-slate-800">{user?._id || 'Not available'}</p></div><button type="button" onClick={handleCopyId} disabled={!user?._id} title="Copy User ID" className="shrink-0 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:border-violet-200 hover:text-violet-600 disabled:opacity-50">{copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}</button></div></div>
              </div>
            </section>

            {/* Security note */}
            <section className="flex items-start gap-4 rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 p-5 sm:p-6">
              <div className="shrink-0 rounded-xl bg-white p-3 text-violet-600 shadow-sm"><Shield className="h-6 w-6" /></div>
              <div><h2 className="font-bold text-slate-900">Your Security Matters</h2><p className="mt-1 text-sm leading-6 text-slate-600">Keep your account information updated and use a strong, unique password to protect your cloud storage.</p></div>
            </section>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 pb-2 text-xs text-slate-400"><Sparkles className="h-4 w-4 text-violet-400" /> SecureCloud · Your files, safely stored.</div>
      </div>
    </div>
  );
};

export default Profile;
