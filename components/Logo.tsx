import React, { useState } from 'react';
import { Layers } from 'lucide-react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const Logo: React.FC<LogoProps> = ({ className = '', size = 'md' }) => {
  const [imgError, setImgError] = useState(false);

  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24'
  };

  // Fallback component if image fails to load
  if (imgError) {
    return (
      <div 
        className={`relative ${sizeClasses[size]} ${className} flex items-center justify-center bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg shadow-lg border border-blue-400/30 overflow-hidden`}
        title="Capital Flow"
      >
        <Layers className="text-white w-2/3 h-2/3 opacity-90" />
      </div>
    );
  }

  return (
    <div className={`relative ${sizeClasses[size]} ${className} flex items-center justify-center`}>
      <img 
        src="/logo.png"
        alt="Capital Flow Logo" 
        className="w-full h-full object-contain drop-shadow-lg"
        onError={(e) => {
            e.currentTarget.style.display = 'none'; // Ensure broken image icon is hidden immediately
            setImgError(true);
        }}
        referrerPolicy="no-referrer"
      />
    </div>
  );
};

export default Logo;