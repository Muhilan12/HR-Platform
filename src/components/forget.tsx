import React, { useState, useEffect, useRef } from 'react';
import { Mail, Lock, CheckCircle, AlertCircle, ArrowLeft, Eye, EyeOff, Key, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { API_ENDPOINTS } from '../api/apiConfig'; // Adjust import path as needed

interface ApiError {
  detail?: string | Array<{ type: string; loc: string[]; msg: string; input: any }>;
}

const ForgotPassword = () => {
  const [step, setStep] = useState<'initial' | 'email' | 'verify' | 'reset'>('initial');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState<'success' | 'error'>('success');
  const [validationError, setValidationError] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [activeOtpIndex, setActiveOtpIndex] = useState<number>(0);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      setStep('email');
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  // Resend OTP timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  // Focus the active OTP input
  useEffect(() => {
    if (otpInputRefs.current[activeOtpIndex]) {
      otpInputRefs.current[activeOtpIndex]?.focus();
    }
  }, [activeOtpIndex]);

  const showSuccessPopup = (msg: string) => {
    setPopupType('success');
    setPopupMessage(msg);
    setShowPopup(true);
    setTimeout(() => setShowPopup(false), 3000);
  };

  const showErrorPopup = (msg: string) => {
    setPopupType('error');
    setPopupMessage(msg);
    setShowPopup(true);
    setTimeout(() => setShowPopup(false), 3000);
  };

  // Helper function to extract error message from API response
  const extractErrorMessage = (error: ApiError): string => {
    if (!error.detail) return 'An error occurred';
    
    if (typeof error.detail === 'string') {
      return error.detail;
    }
    
    if (Array.isArray(error.detail)) {
      return error.detail.map(e => e.msg).join(', ');
    }
    
    return 'An error occurred';
  };

  // Handle OTP input change
  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      setActiveOtpIndex(index + 1);
    }
  };

  // Handle OTP key down (for backspace navigation)
  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      setActiveOtpIndex(index - 1);
    }
  };

  // Handle paste in OTP fields
  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text/plain').trim();
    const numbers = pastedData.replace(/\D/g, '').slice(0, 6);
    
    const newOtp = [...otp];
    numbers.split('').forEach((char, index) => {
      if (index < 6) {
        newOtp[index] = char;
      }
    });
    setOtp(newOtp);
    
    const lastFilledIndex = Math.min(numbers.length - 1, 5);
    setActiveOtpIndex(lastFilledIndex);
  };

  // Get complete OTP string
  const getOtpString = () => otp.join('');

  // Step 1: Send OTP
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setValidationError(false);

    if (!email || !email.includes('@')) {
      setValidationError(true);
      showErrorPopup('Please enter a valid email');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(API_ENDPOINTS.SEND_OTP, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        showSuccessPopup('OTP sent to your email! 📧');
        setResendTimer(60);
        setTimeout(() => {
          setStep('verify');
        }, 1500);
      } else {
        const errorMsg = extractErrorMessage(data) || 'Failed to send OTP';
        showErrorPopup(errorMsg);
      }
    } catch (error) {
      console.error('Error sending OTP:', error);
      showErrorPopup('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setValidationError(false);

    const otpString = getOtpString();
    
    if (otpString.length !== 6) {
      setValidationError(true);
      showErrorPopup('Please enter a valid 6-digit OTP');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(API_ENDPOINTS.VERIFY_OTP, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email,
          otp: otpString
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setIsOtpVerified(true);
        showSuccessPopup('OTP verified successfully! 🎉');
        setTimeout(() => {
          setStep('reset');
        }, 1500);
      } else {
        const errorMsg = extractErrorMessage(data) || 'Invalid OTP';
        showErrorPopup(errorMsg);
      }
    } catch (error) {
      console.error('Error verifying OTP:', error);
      showErrorPopup('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Reset Password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setValidationError(false);

    // Password validation
    if (newPassword !== confirmPassword) {
      setValidationError(true);
      showErrorPopup('Passwords do not match');
      setLoading(false);
      return;
    }

    if (newPassword.length < 8) {
      setValidationError(true);
      showErrorPopup('Password must be at least 8 characters long');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(API_ENDPOINTS.RESET_PASSWORD, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email,
          new_password: newPassword
        }),
      });

      const data = await response.json();

      if (response.ok) {
        showSuccessPopup('Password reset successfully! 🎉');
        setTimeout(() => {
          navigate('/login');
        }, 2500);
      } else {
        const errorMsg = extractErrorMessage(data) || 'Failed to reset password';
        showErrorPopup(errorMsg);
      }
    } catch (error) {
      console.error('Error resetting password:', error);
      showErrorPopup('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0) return;
    
    setLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.SEND_OTP, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        showSuccessPopup('New OTP sent! 📧');
        setResendTimer(60);
        setOtp(['', '', '', '', '', '']);
        setActiveOtpIndex(0);
      } else {
        const errorMsg = extractErrorMessage(data) || 'Failed to resend OTP';
        showErrorPopup(errorMsg);
      }
    } catch (error) {
      console.error('Error resending OTP:', error);
      showErrorPopup('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step === 'verify') {
      setStep('email');
      setOtp(['', '', '', '', '', '']);
      setActiveOtpIndex(0);
      setIsOtpVerified(false);
    } else if (step === 'reset') {
      setStep('verify');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '0 16px',
      overflow: 'hidden',
      position: 'relative',
      animation: 'gradientShift 15s ease infinite',
      backgroundSize: '400% 400%'
    }}>
      {/* Animated Background Elements */}
      <div style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none'
      }}>
        <div style={{
          position: 'absolute',
          top: '20%',
          left: '10%',
          width: '300px',
          height: '300px',
          background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 70%)',
          borderRadius: '50%',
          filter: 'blur(40px)',
          animation: 'float 20s ease-in-out infinite'
        }}></div>
        <div style={{
          position: 'absolute',
          bottom: '20%',
          right: '10%',
          width: '400px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0) 70%)',
          borderRadius: '50%',
          filter: 'blur(50px)',
          animation: 'float 25s ease-in-out infinite reverse'
        }}></div>
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '30%',
          width: '200px',
          height: '200px',
          background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 70%)',
          borderRadius: '50%',
          filter: 'blur(30px)',
          animation: 'float 30s ease-in-out infinite'
        }}></div>
      </div>

      {/* Success/Error Popup */}
      {showPopup && (
        <div style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50,
          pointerEvents: 'none',
          padding: '16px'
        }}>
          <div style={{
            transform: showPopup ? 'translateY(0) scale(1)' : 'translateY(-20px) scale(0.9)',
            opacity: showPopup ? 1 : 0,
            transition: 'all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55)'
          }}>
            <div style={{
              padding: '20px 30px',
              borderRadius: '20px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              backdropFilter: 'blur(20px)',
              backgroundColor: popupType === 'success' ? 'rgba(16, 185, 129, 0.9)' : 'rgba(239, 68, 68, 0.9)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              border: '2px solid rgba(255, 255, 255, 0.2)',
              minWidth: '300px',
              transform: 'translateY(0)',
              animation: 'slideUp 0.5s ease-out'
            }}>
              {popupType === 'success' ? (
                <CheckCircle style={{ width: '28px', height: '28px', flexShrink: 0 }} />
              ) : (
                <AlertCircle style={{ width: '28px', height: '28px', flexShrink: 0 }} />
              )}
              <span style={{ 
                fontSize: '18px', 
                fontWeight: 'bold',
                textShadow: '0 2px 4px rgba(0,0,0,0.2)'
              }}>
                {popupMessage}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Back Button */}
      {step !== 'initial' && step !== 'email' && (
        <button
          onClick={handleBack}
          style={{
            position: 'absolute',
            top: '30px',
            left: '30px',
            background: 'rgba(255, 255, 255, 0.2)',
            backdropFilter: 'blur(10px)',
            border: '2px solid rgba(255, 255, 255, 0.3)',
            borderRadius: '50px',
            padding: '12px',
            cursor: 'pointer',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s ease',
            zIndex: 10
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)';
            e.currentTarget.style.transform = 'scale(1.1)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
            e.currentTarget.style.transform = 'scale(1)';
          }}
        >
          <ArrowLeft size={24} />
        </button>
      )}

      {/* Initial Welcome Message */}
      {step === 'initial' && (
        <div style={{
          textAlign: 'center',
          maxWidth: '512px',
          width: '100%',
          animation: 'fadeIn 0.5s ease-out',
          zIndex: 10
        }}>
          <div style={{
            backgroundColor: 'rgba(255, 255, 255, 0.15)',
            backdropFilter: 'blur(20px)',
            borderRadius: '30px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), inset 0 1px 0 0 rgba(255, 255, 255, 0.2)',
            padding: '60px 40px',
            transition: 'all 1s ease',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Glow effect */}
            <div style={{
              position: 'absolute',
              top: '-50%',
              left: '-50%',
              width: '200%',
              height: '200%',
              background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 70%)',
              animation: 'rotate 20s linear infinite'
            }}></div>
            
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '120px',
              height: '120px',
              background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.1) 100%)',
              borderRadius: '50%',
              marginBottom: '30px',
              animation: 'pulse 2s ease-in-out infinite',
              border: '2px solid rgba(255, 255, 255, 0.3)',
              position: 'relative',
              zIndex: 1
            }}>
              <Lock style={{ width: '60px', height: '60px', color: 'white', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }} />
            </div>
            <h1 style={{
              fontSize: '42px',
              fontWeight: 'bold',
              background: 'linear-gradient(90deg, #ffffff 0%, #e2e8f0 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              marginBottom: '20px',
              textShadow: '0 2px 10px rgba(0,0,0,0.2)',
              position: 'relative',
              zIndex: 1
            }}>
              Password Recovery
            </h1>
            <p style={{
              color: 'rgba(255, 255, 255, 0.9)',
              fontSize: '20px',
              marginBottom: '40px',
              lineHeight: '1.6',
              position: 'relative',
              zIndex: 1
            }}>
              Don't worry, we'll help you reset your password securely.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '40px', position: 'relative', zIndex: 1 }}>
              <div style={{
                width: '200px',
                height: '200px',
                background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 70%)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'spinSlow 10s linear infinite'
              }}>
                <div style={{
                  width: '150px',
                  height: '150px',
                  background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0) 70%)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  animation: 'spinSlow 5s linear infinite reverse'
                }}>
                  <div style={{
                    width: '100px',
                    height: '100px',
                    background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 70%)',
                    borderRadius: '50%'
                  }}></div>
                </div>
              </div>
            </div>
            <p style={{ 
              color: 'rgba(255, 255, 255, 0.8)', 
              animation: 'pulse 2s ease-in-out infinite',
              fontSize: '18px',
              position: 'relative',
              zIndex: 1
            }}>
              Initializing secure recovery...
            </p>
          </div>
        </div>
      )}

      {/* Main Container */}
      {step !== 'initial' && (
        <div 
          style={{
            maxWidth: '480px',
            width: '100%',
            position: 'relative',
            transition: 'all 0.8s cubic-bezier(0.68, -0.55, 0.265, 1.55)',
            opacity: 1,
            transform: 'scale(1) rotate(0deg)',
            transformOrigin: 'center center'
          }}
        >
          <div 
            style={{
              backgroundColor: 'rgba(30, 30, 46, 0.85)',
              backdropFilter: 'blur(30px)',
              borderRadius: '30px',
              boxShadow: `
                0 25px 50px -12px rgba(0, 0, 0, 0.4),
                0 0 0 1px rgba(255, 255, 255, 0.1),
                inset 0 1px 0 0 rgba(255, 255, 255, 0.2)
              `,
              padding: '40px',
              transition: 'all 0.5s ease',
              border: validationError ? '2px solid rgba(239, 68, 68, 0.8)' : '1px solid rgba(124, 58, 237, 0.3)',
              animation: validationError ? 'shake 0.5s ease-in-out' : 'none',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {/* Enhanced Glow effect */}
            <div style={{
              position: 'absolute',
              top: '-100px',
              right: '-100px',
              width: '300px',
              height: '300px',
              background: 'radial-gradient(circle, rgba(124, 58, 237, 0.25) 0%, rgba(124, 58, 237, 0) 70%)',
              borderRadius: '50%',
              filter: 'blur(25px)',
              opacity: 0.7
            }}></div>
            
            <div style={{
              position: 'absolute',
              bottom: '-150px',
              left: '-100px',
              width: '400px',
              height: '400px',
              background: 'radial-gradient(circle, rgba(59, 130, 246, 0.2) 0%, rgba(59, 130, 246, 0) 70%)',
              borderRadius: '50%',
              filter: 'blur(30px)',
              opacity: 0.6
            }}></div>

            {/* Header with Icon */}
            <div style={{ textAlign: 'center', marginBottom: '40px', position: 'relative', zIndex: 1 }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '90px',
                height: '90px',
                background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.2) 0%, rgba(59, 130, 246, 0.1) 100%)',
                borderRadius: '50%',
                marginBottom: '20px',
                animation: 'pulse 3s ease-in-out infinite',
                border: '2px solid rgba(124, 58, 237, 0.4)',
                boxShadow: '0 10px 30px rgba(124, 58, 237, 0.3)'
              }}>
                {step === 'email' && <Mail style={{ width: '40px', height: '40px', color: '#c4b5fd' }} />}
                {step === 'verify' && <Key style={{ width: '40px', height: '40px', color: '#93c5fd' }} />}
                {step === 'reset' && <ShieldCheck style={{ width: '40px', height: '40px', color: '#86efac' }} />}
              </div>
              <h2 style={{
                fontSize: '32px',
                fontWeight: 'bold',
                background: step === 'email' 
                  ? 'linear-gradient(90deg, #c4b5fd 0%, #93c5fd 100%)'
                  : step === 'verify'
                  ? 'linear-gradient(90deg, #93c5fd 0%, #86efac 100%)'
                  : 'linear-gradient(90deg, #86efac 0%, #f0abfc 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                marginBottom: '12px',
                textShadow: '0 2px 10px rgba(0,0,0,0.3)'
              }}>
                {step === 'email' && 'Reset Password'}
                {step === 'verify' && 'Verify OTP'}
                {step === 'reset' && 'Set New Password'}
              </h2>
              <p style={{ 
                color: '#cbd5e1',
                fontSize: '16px',
                maxWidth: '300px',
                margin: '0 auto'
              }}>
                {step === 'email' && "Enter your email to receive a verification code"}
                {step === 'verify' && "Enter the 6-digit OTP sent to your email"}
                {step === 'reset' && "Create your new password"}
              </p>
            </div>

            {/* Step Indicator */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '40px',
              position: 'relative',
              zIndex: 1
            }}>
              {['email', 'verify', 'reset'].map((s, index) => (
                <React.Fragment key={s}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: step === s 
                      ? 'linear-gradient(135deg, rgba(124, 58, 237, 0.8) 0%, rgba(59, 130, 246, 0.8) 100%)'
                      : ['verify', 'reset'].includes(step) && index < ['email', 'verify', 'reset'].indexOf(step)
                      ? 'rgba(16, 185, 129, 0.8)'
                      : 'rgba(71, 85, 105, 0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 'bold',
                    border: '2px solid rgba(255, 255, 255, 0.2)',
                    position: 'relative',
                    zIndex: 2,
                    transition: 'all 0.3s ease'
                  }}>
                    {['verify', 'reset'].includes(step) && index < ['email', 'verify', 'reset'].indexOf(step) ? (
                      <CheckCircle size={20} />
                    ) : (
                      index + 1
                    )}
                  </div>
                  {index < 2 && (
                    <div style={{
                      width: '60px',
                      height: '4px',
                      background: ['verify', 'reset'].includes(step) && index < ['email', 'verify', 'reset'].indexOf(step)
                        ? 'linear-gradient(90deg, rgba(16, 185, 129, 0.8) 0%, rgba(16, 185, 129, 0.8) 100%)'
                        : 'rgba(71, 85, 105, 0.5)',
                      margin: '0 4px',
                      borderRadius: '2px',
                      transition: 'all 0.3s ease'
                    }}></div>
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Email Step */}
            {step === 'email' && (
              <div style={{ position: 'relative', zIndex: 1 }}>
                <form onSubmit={handleSendOtp}>
                  <div style={{ marginBottom: '30px' }}>
                    <label style={{
                      display: 'block',
                      color: '#e2e8f0',
                      fontWeight: 600,
                      marginBottom: '12px',
                      fontSize: '16px'
                    }}>
                      Email Address
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Mail style={{
                        position: 'absolute',
                        left: '18px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                        width: '22px',
                        height: '22px',
                        zIndex: 2
                      }} />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '16px 20px 16px 56px',
                          background: 'rgba(30, 41, 59, 0.6)',
                          border: '2px solid rgba(124, 58, 237, 0.3)',
                          borderRadius: '16px',
                          outline: 'none',
                          fontSize: '16px',
                          transition: 'all 0.3s ease',
                          color: '#f1f5f9',
                          backdropFilter: 'blur(10px)',
                          boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.2)'
                        }}
                        placeholder="Enter your email"
                        onFocus={(e) => {
                          e.target.style.borderColor = 'rgba(124, 58, 237, 0.6)';
                          e.target.style.boxShadow = '0 0 0 4px rgba(124, 58, 237, 0.1)';
                          e.target.style.background = 'rgba(30, 41, 59, 0.8)';
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = 'rgba(124, 58, 237, 0.3)';
                          e.target.style.boxShadow = 'inset 0 2px 4px rgba(0, 0, 0, 0.2)';
                          e.target.style.background = 'rgba(30, 41, 59, 0.6)';
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    style={{
                      width: '100%',
                      background: 'linear-gradient(90deg, rgba(124, 58, 237, 0.8) 0%, rgba(59, 130, 246, 0.8) 100%)',
                      color: 'white',
                      padding: '18px',
                      borderRadius: '16px',
                      fontWeight: 'bold',
                      fontSize: '18px',
                      border: '2px solid rgba(255, 255, 255, 0.2)',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      opacity: loading ? 0.7 : 1,
                      transition: 'all 0.3s ease',
                      transform: 'scale(1)',
                      backdropFilter: 'blur(10px)',
                      position: 'relative',
                      overflow: 'hidden',
                      boxShadow: '0 10px 30px rgba(124, 58, 237, 0.3)'
                    }}
                    onMouseEnter={(e) => {
                      if (!loading) {
                        e.currentTarget.style.transform = 'scale(1.02)';
                        e.currentTarget.style.background = 'linear-gradient(90deg, rgba(124, 58, 237, 0.9) 0%, rgba(59, 130, 246, 0.9) 100%)';
                        e.currentTarget.style.boxShadow = '0 20px 40px rgba(124, 58, 237, 0.4)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!loading) {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.background = 'linear-gradient(90deg, rgba(124, 58, 237, 0.8) 0%, rgba(59, 130, 246, 0.8) 100%)';
                        e.currentTarget.style.boxShadow = '0 10px 30px rgba(124, 58, 237, 0.3)';
                      }
                    }}
                  >
                    {loading ? (
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                        <div style={{
                          width: '22px',
                          height: '22px',
                          border: '3px solid white',
                          borderTopColor: 'transparent',
                          borderRadius: '50%',
                          animation: 'spin 1s linear infinite'
                        }}></div>
                        Sending OTP...
                      </span>
                    ) : (
                      'Send Verification Code'
                    )}
                  </button>
                </form>

                <div style={{ textAlign: 'center', marginTop: '30px' }}>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    style={{
                      color: '#94a3b8',
                      fontWeight: 600,
                      fontSize: '15px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 16px',
                      borderRadius: '8px'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#f1f5f9';
                      e.currentTarget.style.transform = 'translateX(-5px)';
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = '#94a3b8';
                      e.currentTarget.style.transform = 'translateX(0)';
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <ArrowLeft size={18} />
                    Back to Login
                  </button>
                </div>
              </div>
            )}

            {/* Verify OTP Step */}
            {step === 'verify' && (
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{
                  backgroundColor: 'rgba(124, 58, 237, 0.1)',
                  border: '2px solid rgba(124, 58, 237, 0.3)',
                  borderRadius: '20px',
                  padding: '20px',
                  marginBottom: '30px',
                  backdropFilter: 'blur(10px)',
                  boxShadow: '0 10px 30px rgba(124, 58, 237, 0.2)'
                }}>
                  <p style={{
                    fontSize: '15px',
                    color: '#cbd5e1',
                    textAlign: 'center',
                    margin: 0,
                    lineHeight: '1.6'
                  }}>
                    We've sent a 6-digit verification code to<br />
                    <strong style={{ color: '#f1f5f9', fontSize: '16px' }}>{email}</strong>
                  </p>
                </div>

                <form onSubmit={handleVerifyOtp}>
                  {/* OTP Section */}
                  <div style={{ marginBottom: '30px' }}>
                    <label style={{
                      display: 'block',
                      color: '#e2e8f0',
                      fontWeight: 600,
                      marginBottom: '12px',
                      fontSize: '16px'
                    }}>
                      Verification Code (6 digits)
                    </label>
                    
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '12px',
                      marginBottom: '8px'
                    }}>
                      {otp.map((digit, index) => (
                        <div
                          key={index}
                          style={{
                            flex: 1,
                            position: 'relative',
                            height: '60px'
                          }}
                        >
                          <input
                            ref={el => { otpInputRefs.current[index] = el; }}
                            type="text"
                            value={digit}
                            onChange={(e) => handleOtpChange(index, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                            onPaste={handleOtpPaste}
                            maxLength={1}
                            style={{
                              width: '100%',
                              height: '100%',
                              background: 'rgba(30, 41, 59, 0.6)',
                              border: activeOtpIndex === index 
                                ? '2px solid rgba(124, 58, 237, 0.8)' 
                                : '2px solid rgba(124, 58, 237, 0.3)',
                              borderRadius: '12px',
                              outline: 'none',
                              fontSize: '28px',
                              textAlign: 'center',
                              fontWeight: 'bold',
                              transition: 'all 0.3s ease',
                              color: '#f1f5f9',
                              backdropFilter: 'blur(10px)',
                              boxShadow: activeOtpIndex === index
                                ? '0 0 15px rgba(124, 58, 237, 0.4), inset 0 2px 4px rgba(0, 0, 0, 0.2)'
                                : 'inset 0 2px 4px rgba(0, 0, 0, 0.2)',
                              cursor: 'text',
                              caretColor: 'transparent'
                            }}
                            onClick={() => setActiveOtpIndex(index)}
                          />
                        </div>
                      ))}
                    </div>
                    
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: '12px'
                    }}>
                      <button
                        type="button"
                        onClick={() => {
                          setOtp(['', '', '', '', '', '']);
                          setActiveOtpIndex(0);
                        }}
                        style={{
                          color: '#94a3b8',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: 500,
                          padding: '6px 12px',
                          borderRadius: '8px',
                          transition: 'all 0.3s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#f1f5f9';
                          e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#94a3b8';
                          e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                      >
                        Clear OTP
                      </button>
                      
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={resendTimer > 0 || loading}
                        style={{
                          color: resendTimer > 0 ? '#64748b' : '#94a3b8',
                          fontWeight: 500,
                          background: 'none',
                          border: 'none',
                          cursor: resendTimer > 0 || loading ? 'not-allowed' : 'pointer',
                          transition: 'all 0.3s ease',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '14px'
                        }}
                        onMouseEnter={(e) => {
                          if (resendTimer === 0 && !loading) {
                            e.currentTarget.style.color = '#f1f5f9';
                            e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (resendTimer === 0 && !loading) {
                            e.currentTarget.style.color = '#94a3b8';
                            e.currentTarget.style.backgroundColor = 'transparent';
                          }
                        }}
                      >
                        {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend Code'}
                        {resendTimer === 0 && !loading && <Mail size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    style={{
                      width: '100%',
                      background: 'linear-gradient(90deg, rgba(59, 130, 246, 0.8) 0%, rgba(16, 185, 129, 0.8) 100%)',
                      color: 'white',
                      padding: '18px',
                      borderRadius: '16px',
                      fontWeight: 'bold',
                      fontSize: '18px',
                      border: '2px solid rgba(255, 255, 255, 0.2)',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      opacity: loading ? 0.7 : 1,
                      transition: 'all 0.3s ease',
                      transform: 'scale(1)',
                      backdropFilter: 'blur(10px)',
                      position: 'relative',
                      overflow: 'hidden',
                      boxShadow: '0 10px 30px rgba(59, 130, 246, 0.3)'
                    }}
                    onMouseEnter={(e) => {
                      if (!loading) {
                        e.currentTarget.style.transform = 'scale(1.02)';
                        e.currentTarget.style.background = 'linear-gradient(90deg, rgba(59, 130, 246, 0.9) 0%, rgba(16, 185, 129, 0.9) 100%)';
                        e.currentTarget.style.boxShadow = '0 20px 40px rgba(59, 130, 246, 0.4)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!loading) {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.background = 'linear-gradient(90deg, rgba(59, 130, 246, 0.8) 0%, rgba(16, 185, 129, 0.8) 100%)';
                        e.currentTarget.style.boxShadow = '0 10px 30px rgba(59, 130, 246, 0.3)';
                      }
                    }}
                  >
                    {loading ? (
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                        <div style={{
                          width: '22px',
                          height: '22px',
                          border: '3px solid white',
                          borderTopColor: 'transparent',
                          borderRadius: '50%',
                          animation: 'spin 1s linear infinite'
                        }}></div>
                        Verifying OTP...
                      </span>
                    ) : (
                      'Verify OTP'
                    )}
                  </button>
                </form>

                <div style={{ textAlign: 'center', marginTop: '30px' }}>
                  <button
                    onClick={() => {
                      setStep('email');
                      setOtp(['', '', '', '', '', '']);
                      setActiveOtpIndex(0);
                      setIsOtpVerified(false);
                    }}
                    style={{
                      color: '#94a3b8',
                      fontWeight: 600,
                      fontSize: '15px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 16px',
                      borderRadius: '8px'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#f1f5f9';
                      e.currentTarget.style.transform = 'translateX(-5px)';
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = '#94a3b8';
                      e.currentTarget.style.transform = 'translateX(0)';
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <ArrowLeft size={18} />
                    Change Email
                  </button>
                </div>
              </div>
            )}

            {/* Reset Password Step */}
            {step === 'reset' && (
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  border: '2px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: '20px',
                  padding: '20px',
                  marginBottom: '30px',
                  backdropFilter: 'blur(10px)',
                  boxShadow: '0 10px 30px rgba(16, 185, 129, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '15px'
                }}>
                  <div style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '50%',
                    background: 'rgba(16, 185, 129, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <CheckCircle size={24} color="#10b981" />
                  </div>
                  <div>
                    <p style={{
                      fontSize: '15px',
                      color: '#cbd5e1',
                      margin: 0,
                      lineHeight: '1.6'
                    }}>
                      OTP Verified Successfully!<br />
                      <span style={{ color: '#86efac', fontSize: '14px' }}>
                        Now you can set your new password
                      </span>
                    </p>
                  </div>
                </div>

                <form onSubmit={handleResetPassword}>
                  <div style={{ marginBottom: '25px' }}>
                    <label style={{
                      display: 'block',
                      color: '#e2e8f0',
                      fontWeight: 600,
                      marginBottom: '12px',
                      fontSize: '16px'
                    }}>
                      New Password
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Lock style={{
                        position: 'absolute',
                        left: '18px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                        width: '22px',
                        height: '22px',
                        zIndex: 2
                      }} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '16px 20px 16px 56px',
                          background: 'rgba(30, 41, 59, 0.6)',
                          border: '2px solid rgba(16, 185, 129, 0.3)',
                          borderRadius: '16px',
                          outline: 'none',
                          fontSize: '16px',
                          transition: 'all 0.3s ease',
                          color: '#f1f5f9',
                          backdropFilter: 'blur(10px)',
                          boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.2)',
                          paddingRight: '56px'
                        }}
                        placeholder="Enter new password"
                        onFocus={(e) => {
                          e.target.style.borderColor = 'rgba(16, 185, 129, 0.6)';
                          e.target.style.boxShadow = '0 0 0 4px rgba(16, 185, 129, 0.1)';
                          e.target.style.background = 'rgba(30, 41, 59, 0.8)';
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                          e.target.style.boxShadow = 'inset 0 2px 4px rgba(0, 0, 0, 0.2)';
                          e.target.style.background = 'rgba(30, 41, 59, 0.6)';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: 'absolute',
                          right: '18px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#94a3b8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '4px'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#f1f5f9';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#94a3b8';
                        }}
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                    <p style={{ 
                      fontSize: '13px', 
                      color: '#94a3b8', 
                      marginTop: '8px',
                      marginLeft: '8px'
                    }}>
                      Must be at least 8 characters long
                    </p>
                  </div>

                  <div style={{ marginBottom: '30px' }}>
                    <label style={{
                      display: 'block',
                      color: '#e2e8f0',
                      fontWeight: 600,
                      marginBottom: '12px',
                      fontSize: '16px'
                    }}>
                      Confirm Password
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Lock style={{
                        position: 'absolute',
                        left: '18px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                        width: '22px',
                        height: '22px',
                        zIndex: 2
                      }} />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '16px 20px 16px 56px',
                          background: 'rgba(30, 41, 59, 0.6)',
                          border: '2px solid rgba(16, 185, 129, 0.3)',
                          borderRadius: '16px',
                          outline: 'none',
                          fontSize: '16px',
                          transition: 'all 0.3s ease',
                          color: '#f1f5f9',
                          backdropFilter: 'blur(10px)',
                          boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.2)',
                          paddingRight: '56px'
                        }}
                        placeholder="Confirm new password"
                        onFocus={(e) => {
                          e.target.style.borderColor = 'rgba(16, 185, 129, 0.6)';
                          e.target.style.boxShadow = '0 0 0 4px rgba(16, 185, 129, 0.1)';
                          e.target.style.background = 'rgba(30, 41, 59, 0.8)';
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                          e.target.style.boxShadow = 'inset 0 2px 4px rgba(0, 0, 0, 0.2)';
                          e.target.style.background = 'rgba(30, 41, 59, 0.6)';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        style={{
                          position: 'absolute',
                          right: '18px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#94a3b8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '4px'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#f1f5f9';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#94a3b8';
                        }}
                      >
                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    style={{
                      width: '100%',
                      background: 'linear-gradient(90deg, rgba(16, 185, 129, 0.8) 0%, rgba(168, 85, 247, 0.8) 100%)',
                      color: 'white',
                      padding: '18px',
                      borderRadius: '16px',
                      fontWeight: 'bold',
                      fontSize: '18px',
                      border: '2px solid rgba(255, 255, 255, 0.2)',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      opacity: loading ? 0.7 : 1,
                      transition: 'all 0.3s ease',
                      transform: 'scale(1)',
                      backdropFilter: 'blur(10px)',
                      position: 'relative',
                      overflow: 'hidden',
                      boxShadow: '0 10px 30px rgba(16, 185, 129, 0.3)'
                    }}
                    onMouseEnter={(e) => {
                      if (!loading) {
                        e.currentTarget.style.transform = 'scale(1.02)';
                        e.currentTarget.style.background = 'linear-gradient(90deg, rgba(16, 185, 129, 0.9) 0%, rgba(168, 85, 247, 0.9) 100%)';
                        e.currentTarget.style.boxShadow = '0 20px 40px rgba(16, 185, 129, 0.4)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!loading) {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.background = 'linear-gradient(90deg, rgba(16, 185, 129, 0.8) 0%, rgba(168, 85, 247, 0.8) 100%)';
                        e.currentTarget.style.boxShadow = '0 10px 30px rgba(16, 185, 129, 0.3)';
                      }
                    }}
                  >
                    {loading ? (
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                        <div style={{
                          width: '22px',
                          height: '22px',
                          border: '3px solid white',
                          borderTopColor: 'transparent',
                          borderRadius: '50%',
                          animation: 'spin 1s linear infinite'
                        }}></div>
                        Resetting Password...
                      </span>
                    ) : (
                      'Reset Password'
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-8px); }
          20%, 40%, 60%, 80% { transform: translateX(8px); }
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes spinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.05); opacity: 1; }
        }

        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        @keyframes float {
          0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
          33% { transform: translateY(-20px) translateX(20px) rotate(120deg); }
          66% { transform: translateY(20px) translateX(-20px) rotate(240deg); }
        }

        @keyframes rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.9);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        /* Placeholder color for inputs */
        ::placeholder {
          color: rgba(148, 163, 184, 0.7) !important;
        }
        
        :-ms-input-placeholder {
          color: rgba(148, 163, 184, 0.7) !important;
        }
        
        ::-ms-input-placeholder {
          color: rgba(148, 163, 184, 0.7) !important;
        }

        /* Hide number input spinners */
        input[type="number"]::-webkit-outer-spin-button,
        input[type="number"]::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        
        input[type="number"] {
          -moz-appearance: textfield;
        }

        /* Custom scrollbar */
        ::-webkit-scrollbar {
          width: 8px;
        }
        
        ::-webkit-scrollbar-track {
          background: rgba(30, 30, 46, 0.5);
          border-radius: 4px;
        }
        
        ::-webkit-scrollbar-thumb {
          background: linear-gradient(135deg, rgba(124, 58, 237, 0.8) 0%, rgba(59, 130, 246, 0.8) 100%);
          border-radius: 4px;
        }
        
        ::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(135deg, rgba(124, 58, 237, 1) 0%, rgba(59, 130, 246, 1) 100%);
        }
      `}</style>
    </div>
  );
};

export default ForgotPassword;