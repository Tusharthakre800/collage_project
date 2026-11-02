import { useState, useEffect } from 'react';
import { getInitials, getColorFromString } from '../utils/helpers';
import { usersAPI } from '../services/api';

const Avatar = ({ 
  name, 
  profilePicture, 
  size = 'md', 
  className = '',
  alt = 'Avatar'
}) => {
  const sizeClasses = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-16 h-16 text-xl',
    '2xl': 'w-24 h-24 text-2xl',
    '3xl': 'w-32 h-32 text-3xl',
  };

  const ringSizeClasses = {
    xs: 'ring-1',
    sm: 'ring-2',
    md: 'ring-2',
    lg: 'ring-2',
    xl: 'ring-4',
    '2xl': 'ring-4',
    '3xl': 'ring-4',
  };

  const [imageUrl, setImageUrl] = useState(null);
  const [imageError, setImageError] = useState(false);
  const [loading, setLoading] = useState(false);

  const initials = getInitials(name);
  const bgColor = getColorFromString(name);

  // Fetch profile picture as blob and create object URL
  useEffect(() => {
    // Only fetch if profilePicture is a truthy string (object name)
    if (!profilePicture || typeof profilePicture !== 'string' || profilePicture.trim() === '') {
      setImageUrl(null);
      setLoading(false);
      return;
    }

    // Clean up previous URL
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl);
    }

    setLoading(true);
    setImageError(false);

    usersAPI.getProfilePicture()
      .then(response => {
        const blob = new Blob([response.data], { type: response.headers['content-type'] || 'image/jpeg' });
        const url = URL.createObjectURL(blob);
        setImageUrl(url);
        setLoading(false);
      })
      .catch(() => {
        setImageError(true);
        setLoading(false);
      });

    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [profilePicture]);

  // If no profile picture or error, show initials avatar
  if (!profilePicture || imageError) {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-full font-semibold text-white ring-2 ring-white ${sizeClasses[size]} ${ringSizeClasses[size]} ${className}`}
        style={{ backgroundColor: bgColor }}
        aria-label={`${name}'s avatar`}
      >
        {initials}
      </div>
    );
  }

  // Show profile picture with initials fallback on error
  return (
    <div className={`relative inline-block ${className}`}>
      {loading && (
        <div
          className={`inline-flex items-center justify-center rounded-full ${sizeClasses[size]} ${ringSizeClasses[size]}`}
          style={{ backgroundColor: bgColor }}
        >
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      <img
        src={imageUrl}
        alt={alt}
        className={`rounded-full object-cover ring-2 ring-white ${sizeClasses[size]} ${ringSizeClasses[size]} ${loading ? 'hidden' : ''}`}
        onError={() => {
          setImageError(true);
        }}
      />
      {imageError && (
        <div
          className="inline-flex items-center justify-center rounded-full font-semibold text-white"
          style={{ 
            backgroundColor: bgColor,
            width: sizeClasses[size].match(/w-(\d+)/)?.[1] ? `${parseInt(sizeClasses[size].match(/w-(\d+)/)[1]) * 4}px` : '40px',
            height: sizeClasses[size].match(/h-(\d+)/)?.[1] ? `${parseInt(sizeClasses[size].match(/h-(\d+)/)[1]) * 4}px` : '40px',
            fontSize: sizeClasses[size].match(/text-(\w+)/)?.[1] ? `${['xs','sm','base','lg','xl','2xl','3xl'].indexOf(sizeClasses[size].match(/text-(\w+)/)[1]) * 2 + 12}px` : '16px',
          }}
        >
          {initials}
        </div>
      )}
    </div>
  );
};

export default Avatar;