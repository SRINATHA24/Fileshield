import React, { useState, useEffect, useCallback } from "react";
import { Upload, Shield, CheckCircle, AlertCircle, Lock, Zap, Users, Clock, Copy, X, Menu } from "lucide-react";
import { QRCodeSVG } from 'qrcode.react';
import ReactDOMServer from 'react-dom/server';

interface FileShieldState {
  currentPage: "landing"|"upload"|"guest"|"result"|"verify";
  uploadedFile: File | null;
  isDragging: boolean;
  isScanning: boolean;
  scanComplete: boolean;
  downloadLink: string;
  secureLink: string;
  isMenuOpen: boolean;
  copiedLink: boolean;
  uploadProgress: number;
  email: string;
  otpSent: boolean;
  otpError: string;
  otp: string;
  otpVerified: boolean;
  verificationError: string;
}

const FileShield: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<FileShieldState["currentPage"]>("landing");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanComplete, setScanComplete] = useState<boolean>(false);
  const [downloadLink, setDownloadLink] = useState<string>("");
  const [secureLink, setSecureLink] = useState<string>("");
  const [qrData, setQrData] = useState<string>("");
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [email, setEmail] = useState<string>("");
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [otpError, setOtpError] = useState<string>("");
  const [otp, setOtp] = useState<string>("");
  const [otpVerified, setOtpVerified] = useState<boolean>(false);
  const [verificationError, setVerificationError] = useState<string>("");

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('fileId')) {
      setCurrentPage("verify");
    }
  }, []);

  const LandingPage: React.FC = () => {
    const [activeFeature, setActiveFeature] = useState<number>(0);
    interface Feature {
      icon: React.FC<{ size?: number }>;
      title: string;
      desc: string;
    }
    const features: Feature[] = [
      { icon: Lock, title: "End-to-End Encryption", desc: "AES encryption for maximum security" },
      { icon: Zap, title: "Lightning Fast", desc: "Upload and share in seconds" },
      { icon: Clock, title: "Auto-Expiry", desc: "Files auto-delete after set time" },
      { icon: Users, title: "No Account Needed", desc: "Guest uploads supported" }
    ];

    useEffect(() => {
      const interval = setInterval(() => setActiveFeature((prev: number) => (prev + 1) % features.length), 3000);
      return () => clearInterval(interval);
    }, []);

    return (
      <div className="landing-page">
        <div className="blob" style={{ top: '-20%', left: '30%' }}></div>
        <div className="blob" style={{ bottom: '-10%', right: '20%', animationDelay: '-10s' }}></div>

        <div style={{ position: "relative", zIndex: 2 }}>
          <nav className="card" style={{ margin: "24px" }}>
            <div className="status">
              <Shield size={24} />
              <span style={{ fontWeight: 700 }}>FileShield</span>
            </div>
            <button className="button button-secondary" onClick={() => setIsMenuOpen(!isMenuOpen)} aria-label="menu">
              <Menu size={20} />
            </button>
          </nav>

          <div style={{ padding: "24px", textAlign: "center" }}>
            <h1 className="page-transition" style={{ fontSize: "48px", marginBottom: "24px" }}>
              Secure. Simple. Shielded File Sharing.
            </h1>
            <div className="page-transition" style={{ marginTop: "24px" }}>
              <button className="button button-primary" onClick={() => setCurrentPage("upload")}>
                Get Started
              </button>
              <button className="button button-secondary" onClick={() => setCurrentPage("guest")} style={{ marginLeft: "12px" }}>
                Continue as Guest
              </button>
            </div>
          </div>

          <div className="page-transition" style={{ padding: "24px", display: "flex", gap: "16px", flexWrap: "wrap", justifyContent: "center" }}>
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={i} className={`feature-card ${i === activeFeature ? 'active' : ''}`}>
                  <Icon size={24} />
                  <div style={{ fontWeight: 600, marginTop: "8px" }}>{f.title}</div>
                  <div style={{ color: "var(--text-secondary)" }}>{f.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const UploadPage: React.FC = () => {
    const handleDrag = useCallback((e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.type === "dragenter" || e.type === "dragover") setIsDragging(true);
      else if (e.type === "dragleave") setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const files = e.dataTransfer?.files;
      if (files && files[0]) {
        // Check file extension
        const fileExt = files[0].name.split('.').pop()?.toLowerCase();
        const dangerousExtensions = ['exe', 'bat', 'cmd', 'msi', 'vbs', 'js', 'reg', 'com', 'scr', 'ps1'];
        
        if (dangerousExtensions.includes(fileExt || '')) {
          alert('Warning: This file type may be potentially dangerous. Please be cautious.');
        }
        handleFileUpload(files[0]);
      }
    }, []);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) handleFileUpload(e.target.files[0]);
    };

    const handleFileUpload = async (file: File) => {
      setUploadedFile(file);
      setIsScanning(true);
      setUploadProgress(0);
      setScanComplete(false);

      const formData = new FormData();
      formData.append('file', file);

      try {
        // Simulate progress for better UX
        const progressInterval = setInterval(() => {
          setUploadProgress(prev => {
            if (prev >= 90) {
              clearInterval(progressInterval);
              return 90;
            }
            return prev + 10;
          });
        }, 200);

        // Upload the file
        const uploadResponse = await fetch(`http://${window.location.hostname}:3000/upload`, {
          method: 'POST',
          body: formData,
        });

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json();
          throw new Error(errorData.error || 'Upload failed');
        }

        clearInterval(progressInterval);

        const uploadResult = await uploadResponse.json();

  // Store the URLs and server-generated QR (qrData) directly as they are absolute from the server
  setDownloadLink(uploadResult.downloadLink);
  setSecureLink(uploadResult.secureLink);
  // server may return a data URL for the QR (which uses network IP) — prefer that for scanning
  if (uploadResult.qrCode) setQrData(uploadResult.qrCode);

        // Complete the progress and transition
        setUploadProgress(100);
        setIsScanning(false);
        setScanComplete(true);

        // Delay the page transition slightly for better UX
        setTimeout(() => setCurrentPage("result"), 500);

      } catch (error) {
        console.error('Upload failed:', error);
        setIsScanning(false);
        setScanComplete(false);
        setUploadProgress(0);
        alert(error instanceof Error ? error.message : 'Upload failed. Please try again.');
      }
    };

    return (
      <div className="page-transition" style={{ minHeight: "100vh", padding: "24px" }}>
        <div style={{ maxWidth: "900px", margin: "0 auto" }}>
          <div className="card" style={{ marginBottom: "24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div className="status">
              <Shield size={24} />
              <strong>FileShield</strong>
            </div>
            <button className="button button-secondary" onClick={() => setCurrentPage("landing")} aria-label="close">
              <X size={20} />
            </button>
          </div>

          <div className="card">
            <h2>Upload Your File</h2>
            <p className="status">Drag and drop or click to select a file to upload securely</p>

            <div 
              className={`upload-zone ${isDragging ? 'dragging' : ''}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input id="file-upload" type="file" style={{ display: "none" }} onChange={handleFileSelect} />
              {!uploadedFile ? (
                <label htmlFor="file-upload" className="status" style={{ cursor: "pointer" }}>
                  <Upload size={24} />
                  <div>Drop your file here or click to browse</div>
                </label>
              ) : (
                <div>
                  <div style={{ marginTop: "8px" }}>{uploadedFile.name}</div>
                  <div className="status">{(uploadedFile.size / 1024 / 1024).toFixed(2)} MB</div>
                  
                  <div className="progress-bar" style={{ margin: "16px 0" }}>
                    <div 
                      className="progress-bar-fill" 
                      style={{ 
                        width: `${uploadProgress}%`,
                        transition: "width 0.3s ease"
                      }} 
                    />
                  </div>

                  <div className="status" style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    justifyContent: "center",
                    gap: "8px"
                  }}>
                    {isScanning && !scanComplete && (
                      <>
                        <div className="spinner"></div>
                        {uploadProgress < 30 && "Initializing upload..."}
                        {uploadProgress >= 30 && uploadProgress < 60 && "Uploading file..."}
                        {uploadProgress >= 60 && uploadProgress < 90 && "Scanning for viruses..."}
                        {uploadProgress >= 90 && "Finalizing..."}
                      </>
                    )}
                    {scanComplete && (
                      <>
                        <CheckCircle size={20} style={{ color: "var(--success)" }} />
                        <span style={{ color: "var(--success)" }}>File is safe and encrypted!</span>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: "12px", marginTop: "16px" }}>
              <div className="status">
                <Shield size={20} /> AES-256 Encrypted
              </div>
              <div className="status">
                <CheckCircle size={20} /> Virus Scanned
              </div>
              <div className="status">
                <Clock size={20} /> Auto-Expires
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const ResultPage: React.FC = () => {
    const copyToClipboard = () => {
      navigator.clipboard.writeText(secureLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    };

    const downloadQR = async () => {
      try {
        // Extract fileId from download link
        const fileId = downloadLink.split('/').pop();
        if (!fileId) {
          alert('Invalid download link. Cannot extract file ID.');
          return;
        }

        // Get QR code from server
        const response = await fetch(`http://${window.location.hostname}:3000/qr/${fileId}`);
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `Failed to fetch QR code (${response.status})`);
        }

        // Get the blob from response
        const blob = await response.blob();
        if (blob.size === 0) {
          throw new Error('Received empty QR code image');
        }
        const url = URL.createObjectURL(blob);

        // Create download link
        const a = document.createElement('a');
        a.href = url;
        a.download = 'fileshield-qr.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (error) {
        console.error('Error downloading QR code:', error);
        alert(`Failed to download QR code: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`);
      }
    };

    return (
      <div className="page-transition" style={{ minHeight: "100vh", padding: "24px" }}>
        <div style={{ maxWidth: "900px", margin: "0 auto" }}>
          <div className="card" style={{ marginBottom: "24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div className="status">
              <Shield size={24} />
              <strong>FileShield</strong>
            </div>
            <button 
              className="button button-secondary"
              onClick={() => { setCurrentPage("landing"); setUploadedFile(null); setUploadProgress(0); }}
              aria-label="close"
            >
              <X size={20} />
            </button>
          </div>

          <div className="card" style={{ textAlign: "center" }}>
            <div className="success-circle">
              <CheckCircle size={32} style={{ color: "var(--success)" }} />
            </div>
            <h2 style={{ marginTop: "12px" }}>File Uploaded Successfully!</h2>
            <p className="status">Your file is encrypted and ready to share</p>

            <div className="card" style={{ marginTop: "12px" }}>
              <div style={{ fontWeight: 600 }}>{uploadedFile?.name}</div>
              <div className="status">
                Expires in 15 minutes • {(uploadedFile ? (uploadedFile.size / 1024 / 1024).toFixed(2) : "0.00")} MB
              </div>
            </div>

            <div style={{ marginTop: "12px" }}>
              <div className="status" style={{ textAlign: "left", marginBottom: "6px" }}>
                Secure Download Link
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <input value={secureLink} readOnly className="input-field" />
                <button className="button button-primary" onClick={copyToClipboard}>
                  <Copy size={20} /> {copiedLink ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>

            <div style={{ marginTop: "12px" }}>
              <div className="status" style={{ textAlign: "left", marginBottom: "6px" }}>
                QR Code
              </div>
              <div className="qr-container">
                {/* Prefer server-generated QR image (data URL) which encodes the network-accessible link. */}
                {qrData ? (
                  <img src={qrData} alt="QR Code" width={160} height={160} />
                ) : (
                  <QRCodeSVG
                    value={secureLink}
                    size={160}
                    level="H"
                    includeMargin={true}
                    bgColor="#FFFFFF"
                    fgColor="#000000"
                  />
                )}
              </div>
              <div>
                <button className="button button-secondary" onClick={downloadQR}>
                  Download QR Code
                </button>
              </div>
            </div>

            <div style={{ marginTop: "12px" }}>
              <div className="status" style={{ textAlign: "left", marginBottom: "6px" }}>
                Send OTP to Email (Optional)
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  type="email"
                  placeholder="Enter recipient email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                />
                <button
                  className="button button-secondary"
                  onClick={async () => {
                    if (!email) {
                      setOtpError("Please enter an email address");
                      return;
                    }
                    try {
                      const fileId = secureLink.split('/').pop();
                      const response = await fetch(`http://${window.location.hostname}:3000/send-otp`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ fileId, email })
                      });
                      const data = await response.json();
                      if (response.ok) {
                        setOtpSent(true);
                        setOtpError("");
                      } else {
                        setOtpError(data.error);
                      }
                    } catch (error) {
                      setOtpError("Failed to send OTP");
                    }
                  }}
                >
                  {otpSent ? "OTP Sent!" : "Send OTP"}
                </button>
              </div>
              {otpError && (
                <div style={{ color: "var(--error)", fontSize: "13px", marginTop: "4px" }}>
                  {otpError}
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: "8px", justifyContent: "center", marginTop: "12px" }}>
              <button 
                className="button button-primary"
                onClick={() => { setCurrentPage("upload"); setUploadedFile(null); }}
              >
                Upload Another File
              </button>
              <button 
                className="button button-secondary"
                onClick={() => setCurrentPage("landing")}
              >
                Back to Home
              </button>
            </div>
          </div>

          <div className="card" style={{ marginTop: "12px", background: "rgba(99,102,241,0.04)" }}>
            <div className="status">
              <AlertCircle size={20} style={{ color: "var(--info)" }} />
              <div style={{ fontSize: "13px" }}>
                This link will expire automatically after 15 minutes. Share it only with intended recipients.
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const VerifyPage: React.FC = () => {
    const [localEmail, setLocalEmail] = useState<string>("");
    const [localOtp, setLocalOtp] = useState<string>("");
    const urlParams = new URLSearchParams(window.location.search);
    const fileId = urlParams.get('fileId') || '';

    const handleSendOTP = async () => {
      if (!localEmail) {
        setOtpError("Please enter your email address");
        return;
      }
      try {
        const response = await fetch(`http://${window.location.hostname}:3000/send-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileId, email: localEmail })
        });
        const data = await response.json();
        if (response.ok) {
          setOtpSent(true);
          setOtpError("");
        } else {
          setOtpError(data.error);
        }
      } catch (error) {
        setOtpError("Failed to send OTP");
      }
    };

    const handleVerifyOTP = async () => {
      if (!localEmail || !localOtp) {
        setVerificationError("Please enter email and OTP");
        return;
      }
      try {
        const response = await fetch(`http://${window.location.hostname}:3000/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileId, email: localEmail, otp: localOtp })
        });
        const data = await response.json();
        if (response.ok) {
          setOtpVerified(true);
          setVerificationError("");
          // Redirect to download after successful verification
          setTimeout(() => {
            window.location.href = `http://${window.location.hostname}:3000/download/${fileId}`;
          }, 1000);
        } else {
          setVerificationError(data.error);
        }
      } catch (error) {
        setVerificationError("Verification failed");
      }
    };

    return (
      <div className="page-transition" style={{ minHeight: "100vh", padding: "24px" }}>
        <div style={{ maxWidth: "400px", margin: "50px auto" }}>
          <div className="card">
            <div style={{ textAlign: "center", marginBottom: "24px" }}>
              <Shield size={48} style={{ color: "var(--primary)" }} />
              <h2 style={{ marginTop: "12px" }}>🔒 Secure File Download</h2>
              <p className="status">Enter your email and the OTP sent to download the file</p>
            </div>

            <div id="message" style={{ marginBottom: "16px" }}>
              {otpVerified && (
                <div style={{ color: "var(--success)", textAlign: "center", padding: "8px", borderRadius: "4px", background: "rgba(34,197,94,0.1)" }}>
                  ✅ Verification successful! Downloading file...
                </div>
              )}
              {verificationError && (
                <div style={{ color: "var(--error)", textAlign: "center", padding: "8px", borderRadius: "4px", background: "rgba(239,68,68,0.1)" }}>
                  {verificationError}
                </div>
              )}
            </div>

            <input
              type="email"
              placeholder="Enter your email"
              value={localEmail}
              onChange={(e) => setLocalEmail(e.target.value)}
              className="input-field"
              style={{ marginBottom: "12px" }}
              required
            />

            <input
              type="text"
              placeholder="Enter 6-digit OTP"
              value={localOtp}
              onChange={(e) => setLocalOtp(e.target.value)}
              className="input-field"
              maxLength={6}
              style={{ marginBottom: "12px" }}
              required
            />

            <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
              <button className="button button-secondary" onClick={handleSendOTP} style={{ flex: 1 }}>
                {otpSent ? "OTP Sent!" : "Send OTP"}
              </button>
              <button className="button button-primary" onClick={handleVerifyOTP} style={{ flex: 1 }}>
                Verify & Download
              </button>
            </div>

            {otpError && (
              <div style={{ color: "var(--error)", fontSize: "13px", marginTop: "4px" }}>
                {otpError}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="page-transition">
      {currentPage === "landing" && <LandingPage />}
      {(currentPage === "upload" || currentPage === "guest") && <UploadPage />}
      {currentPage === "result" && <ResultPage />}
      {currentPage === "verify" && <VerifyPage />}
    </div>
  );
};

export default FileShield;