import React, { useState } from 'react';
import { Shield } from 'lucide-react';

const FileShield: React.FC = () => {
  const [currentPage] = useState<'landing' | 'upload' | 'guest' | 'result'>('landing');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div style={{ padding: '24px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Shield color="white" />
          <span style={{ color: 'white', fontWeight: 'bold' }}>FileShield</span>
        </div>
        <h1 style={{ color: 'white', marginTop: '24px' }}>
          Secure. Simple. Shielded File Sharing.
        </h1>
        <p style={{ color: '#9CA3AF', marginTop: '12px' }}>
          Upload and share files securely with automatic encryption and expiry.
        </p>
      </div>
    </div>
  );
};

export default FileShield;