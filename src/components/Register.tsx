import React, { useState, useEffect } from "react";
import { API_ENDPOINTS } from "../api/apiConfig";
import { Link, useNavigate } from "react-router-dom";
import "../styles/login.scss";

type MessageType = {
  text: string;
  type: "success" | "error" | "";
};

type ValidationErrors = {
  name?: string;
  phone?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

const Register = () => {
  const [showSplash, setShowSplash] = useState(true);
  const navigate = useNavigate();
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);

  const [message, setMessage] = useState<MessageType>({
    text: "",
    type: "",
  });

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  /* Splash screen timer */
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  /* Auto-hide message */
  useEffect(() => {
    if (message.text && message.type === "error") {
      const timer = setTimeout(() => {
        setMessage({ text: "", type: "" });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  /* Validate form on field change */
  useEffect(() => {
    if (touchedFields.size > 0) {
      validateForm();
    }
  }, [form, touchedFields]);

  const validateForm = () => {
    const errors: ValidationErrors = {};

    // Name validation
    if (touchedFields.has("name") && !form.name.trim()) {
      errors.name = "Name is required";
    }

    // Phone validation
    if (touchedFields.has("phone") && !form.phone.trim()) {
      errors.phone = "Phone number is required";
    } else if (form.phone.trim() && !/^\d{10}$/.test(form.phone.trim())) {
      errors.phone = "Please enter a valid 10-digit phone number";
    }

    // Email validation
    if (touchedFields.has("email") && !form.email.trim()) {
      errors.email = "Email is required";
    } else if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
    ) {
      errors.email = "Please enter a valid email address";
    }

    // Password validation
    if (touchedFields.has("password") && !form.password) {
      errors.password = "Password is required";
    } else if (form.password && form.password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }

    // Confirm password validation
    if (touchedFields.has("confirmPassword") && !form.confirmPassword) {
      errors.confirmPassword = "Please confirm your password";
    } else if (form.password && form.confirmPassword && form.password !== form.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleBlur = (fieldName: string) => {
    setTouchedFields(prev => new Set(prev).add(fieldName));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const showRequiredFieldsError = () => {
    const emptyFields = [];
    
    if (!form.name.trim()) emptyFields.push("Name");
    if (!form.phone.trim()) emptyFields.push("Phone");
    if (!form.email.trim()) emptyFields.push("Email");
    if (!form.password) emptyFields.push("Password");
    if (!form.confirmPassword) emptyFields.push("Confirm Password");

    if (emptyFields.length > 0) {
      setMessage({
        text: `Please fill in all required fields`,
        type: "error",
      });
      
      // Mark all empty fields as touched
      emptyFields.forEach(field => {
        const fieldName = field.toLowerCase().replace(" ", "");
        if (fieldName === "confirmpassword") {
          setTouchedFields(prev => new Set(prev).add("confirmPassword"));
        } else {
          setTouchedFields(prev => new Set(prev).add(fieldName));
        }
      });
    }

    return emptyFields.length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Check if all required fields are filled
    if (!showRequiredFieldsError()) {
      return;
    }

    // Validate the form
    if (!validateForm()) {
      setMessage({
        text: "Please fix the validation errors before submitting.",
        type: "error",
      });
      return;
    }

    /* Frontend validation */
    if (form.password !== form.confirmPassword) {
      setMessage({
        text: "Passwords do not match!",
        type: "error",
      });
      setValidationErrors(prev => ({
        ...prev,
        confirmPassword: "Passwords do not match"
      }));
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(API_ENDPOINTS.REGISTER, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          email: form.email,
          password: form.password,
        }),
      });

      const data = await res.json();

      /* Handle backend errors */
      if (!res.ok) {
        let errorText = "Registration failed. Please try again.";

        if (typeof data.detail === "string") {
          errorText = data.detail;
        } else if (Array.isArray(data.detail)) {
          errorText = data.detail.map((err: any) => err.msg).join(", ");
        }

        setMessage({
          text: errorText,
          type: "error",
        });
        setIsSubmitting(false);
        return;
      }

      /* Success - Show overlay */
      setRegistrationSuccess(true);
      setShowSuccessOverlay(true);

      // Clear form data
      setForm({
        name: "",
        phone: "",
        email: "",
        password: "",
        confirmPassword: "",
      });

      // Clear touched fields and validation errors
      setTouchedFields(new Set());
      setValidationErrors({});
      setIsSubmitting(false);

      setTimeout(() => {
        navigate("/login");
      }, 3000);
    } catch (error) {
      setMessage({
        text: "Mobile Already Exist",
        type: "error",
      });
      setIsSubmitting(false);
    }
  };

  const getInputClassName = (fieldName: keyof ValidationErrors) => {
    const hasError = touchedFields.has(fieldName) && validationErrors[fieldName];
    return hasError ? "form-input error" : "form-input";
  };

  const getInputStyle = (fieldName: keyof ValidationErrors) => {
    if (validationErrors[fieldName]) {
      return {
        borderColor: "#ef4444",
        boxShadow: "0 0 0 1px #ef4444",
      };
    }
    return {};
  };

  return (
    <div className="login-wrapper">
      {/* Success Overlay - Full Screen */}
      {showSuccessOverlay && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(16, 185, 129, 0.97)",
            zIndex: 10000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            animation: "fadeIn 0.5s ease-out",
          }}
        >
          <div
            style={{
              textAlign: "center",
              color: "white",
              animation: "scaleIn 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55)",
            }}
          >
            {/* Animated Checkmark Circle */}
            <div
              style={{
                width: "140px",
                height: "140px",
                borderRadius: "50%",
                backgroundColor: "rgba(255, 255, 255, 0.2)",
                margin: "0 auto 32px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
                animation: "checkmarkBounce 0.8s ease-out 0.3s both",
              }}
            >
              <svg
                width="80"
                height="80"
                viewBox="0 0 80 80"
                style={{
                  animation: "drawCheck 0.8s ease-out 0.5s both",
                }}
              >
                <path
                  d="M20 42 L35 57 L60 25"
                  fill="none"
                  stroke="white"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="100"
                  strokeDashoffset="100"
                  style={{
                    animation: "drawPath 0.8s ease-out 0.6s forwards",
                  }}
                />
              </svg>
            </div>

            {/* Success Message */}
            <h1
              style={{
                fontSize: "42px",
                fontWeight: "700",
                marginBottom: "16px",
                animation: "slideUp 0.6s ease-out 0.8s both",
                textShadow: "0 2px 20px rgba(0, 0, 0, 0.1)",
              }}
            >
              Registration Successful!
            </h1>
            <p
              style={{
                fontSize: "20px",
                marginBottom: "8px",
                opacity: 0.95,
                animation: "slideUp 0.6s ease-out 1s both",
              }}
            >
              Welcome To Our Part Of HR Family! 🎉
            </p>
            <p
              style={{
                fontSize: "16px",
                opacity: 0.85,
                animation: "slideUp 0.6s ease-out 1.2s both",
              }}
            >
              Redirecting you to login...
            </p>

            {/* Loading Dots */}
            <div
              style={{
                marginTop: "32px",
                display: "flex",
                gap: "12px",
                justifyContent: "center",
                animation: "fadeIn 0.5s ease-out 1.4s both",
              }}
            >
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  style={{
                    width: "12px",
                    height: "12px",
                    borderRadius: "50%",
                    backgroundColor: "white",
                    animation: `bounce 1s ease-in-out ${i * 0.15}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Error Message Popup - Top Center */}
      {message.text && message.type === "error" && (
        <div
          style={{
            position: "fixed",
            top: "24px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 9999,
            animation: "slideInDown 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55)",
          }}
        >
          <div
            style={{
              backgroundColor: "#ef4444",
              color: "white",
              padding: "18px 28px",
              borderRadius: "16px",
              boxShadow: "0 12px 40px rgba(0, 0, 0, 0.25)",
              display: "flex",
              alignItems: "center",
              gap: "14px",
              minWidth: "360px",
              maxWidth: "500px",
              position: "relative",
              backdropFilter: "blur(10px)",
              border: "2px solid rgba(255, 255, 255, 0.2)",
            }}
          >
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                backgroundColor: "rgba(255, 255, 255, 0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                fontSize: "22px",
                fontWeight: "bold",
              }}
            >
              ✕
            </div>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontSize: "14px",
                  fontWeight: "600",
                  marginBottom: "4px",
                  opacity: 0.9,
                }}
              >
                Error
              </div>
              <div
                style={{
                  fontSize: "15px",
                  lineHeight: "1.4",
                }}
              >
                {message.text}
              </div>
            </div>
            <button
              onClick={() => setMessage({ text: "", type: "" })}
              style={{
                background: "rgba(255, 255, 255, 0.2)",
                border: "none",
                color: "white",
                fontSize: "20px",
                cursor: "pointer",
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(255, 255, 255, 0.3)";
                e.currentTarget.style.transform = "scale(1.1)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(255, 255, 255, 0.2)";
                e.currentTarget.style.transform = "scale(1)";
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Add animation keyframes */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes scaleIn {
          from {
            transform: scale(0.5);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }

        @keyframes checkmarkBounce {
          0% {
            transform: scale(0);
            opacity: 0;
          }
          50% {
            transform: scale(1.1);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        @keyframes drawPath {
          to {
            stroke-dashoffset: 0;
          }
        }

        @keyframes slideUp {
          from {
            transform: translateY(30px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        @keyframes bounce {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-12px);
          }
        }
        
        @keyframes slideInDown {
          from {
            transform: translateX(-50%) translateY(-100%);
            opacity: 0;
          }
          to {
            transform: translateX(-50%) translateY(0);
            opacity: 1;
          }
        }
        
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        
        .form-input.error {
          border-color: #ef4444 !important;
          box-shadow: 0 0 0 1px #ef4444 !important;
          animation: shake 0.3s ease-in-out;
        }
        
        .required-dot {
          color: #ef4444;
          margin-left: 4px;
        }

        .login-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      `}</style>

      {/* Splash Screen */}
      {showSplash && (
        <div className="splash-screen">
          <div className="splash-content">
            <h1 className="splash-title">Create Account</h1>
            <div className="splash-loader"></div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className={`login-container ${!showSplash ? "show" : ""}`}>
        {/* Left Section */}
        <div className="login-left">
          <div className="animated-image">
            <div className="circle circle-1"></div>
            <div className="circle circle-2"></div>
            <div className="circle circle-3"></div>

            <div className="illustration">
              <img
                src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR7QzRyJw07jCCQs0aS34TRBG8Wal49-fF4_Q&s"
                alt="HR Illustration"
                style={{ width: "100%", height: "auto", borderRadius: "10px" }}
              />
            </div>

            <h2 className="left-title">Join Us Today</h2>
            <p className="left-subtitle">
              Create your account and get started.....
            </p>
          </div>
        </div>

        {/* Right Section */}
        <div className="login-right">
          <div className="login-box">
            <h2 className="login-title">Sign Up</h2>
            <p className="login-subtitle">
              Fill in the details to create your account
            </p>

            <form className="login-form" onSubmit={handleSubmit}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: "20px",
                }}
              >
                <div className="form-group">
                  <label>
                    Full Name<span className="required-dot">*</span>
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    placeholder="Enter your name"
                    onChange={handleChange}
                    onBlur={() => handleBlur("name")}
                    className={getInputClassName("name")}
                    style={getInputStyle("name")}
                    disabled={isSubmitting}
                  />
                  {validationErrors.name && (
                    <div style={{ color: "#ef4444", fontSize: "12px", marginTop: "4px" }}>
                      {validationErrors.name}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label>
                    Phone Number<span className="required-dot">*</span>
                  </label>
                  <input
                    name="phone"
                    value={form.phone}
                    placeholder="Enter phone number"
                    onChange={handleChange}
                    onBlur={() => handleBlur("phone")}
                    className={getInputClassName("phone")}
                    style={getInputStyle("phone")}
                    disabled={isSubmitting}
                  />
                  {validationErrors.phone && (
                    <div style={{ color: "#ef4444", fontSize: "12px", marginTop: "4px" }}>
                      {validationErrors.phone}
                    </div>
                  )}
                </div>

                <div className="form-group" style={{ gridColumn: "span 2" }}>
                  <label>
                    Email<span className="required-dot">*</span>
                  </label>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    placeholder="Enter email"
                    onChange={handleChange}
                    onBlur={() => handleBlur("email")}
                    className={getInputClassName("email")}
                    style={getInputStyle("email")}
                    disabled={isSubmitting}
                  />
                  {validationErrors.email && (
                    <div style={{ color: "#ef4444", fontSize: "12px", marginTop: "4px" }}>
                      {validationErrors.email}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label>
                    Password<span className="required-dot">*</span>
                  </label>
                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    placeholder="Create password"
                    onChange={handleChange}
                    onBlur={() => handleBlur("password")}
                    className={getInputClassName("password")}
                    style={getInputStyle("password")}
                    disabled={isSubmitting}
                  />
                  {validationErrors.password && (
                    <div style={{ color: "#ef4444", fontSize: "12px", marginTop: "4px" }}>
                      {validationErrors.password}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label>
                    Confirm Password<span className="required-dot">*</span>
                  </label>
                  <input
                    name="confirmPassword"
                    type="password"
                    value={form.confirmPassword}
                    placeholder="Confirm password"
                    onChange={handleChange}
                    onBlur={() => handleBlur("confirmPassword")}
                    className={getInputClassName("confirmPassword")}
                    style={getInputStyle("confirmPassword")}
                    disabled={isSubmitting}
                  />
                  {validationErrors.confirmPassword && (
                    <div style={{ color: "#ef4444", fontSize: "12px", marginTop: "4px" }}>
                      {validationErrors.confirmPassword}
                    </div>
                  )}
                </div>
              </div>

              <button 
                type="submit" 
                className="login-button"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Creating Account..." : "Create Account"}
              </button>
            </form>

            <div className="signup-link">
              Already have an account? <Link to="/login">Sign In</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;