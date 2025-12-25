import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-hot-toast';

const Login = () => {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [timer, setTimer] = useState(0);
  const [otpInputs, setOtpInputs] = useState(['', '', '', '', '', '']);
  
  const { sendOTP, verifyOTP, otpSent, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const from = location.state?.from?.pathname || '/';

  // Timer for OTP resend
  useEffect(() => {
    let interval;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    
    if (!phone || phone.length !== 10) {
      toast.error('Please enter a valid 10-digit phone number');
      return;
    }

    try {
      await sendOTP(`+91${phone}`);
      setTimer(60); // 60 seconds timer
    } catch (error) {
      console.error('OTP send error:', error);
    }
  };

  const handleOtpChange = (index, value) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newOtpInputs = [...otpInputs];
      newOtpInputs[index] = value;
      setOtpInputs(newOtpInputs);
      
      // Auto-focus next input
      if (value && index < 5) {
        document.getElementById(`otp-${index + 1}`).focus();
      }
      
      // Combine all OTP digits
      const combinedOtp = newOtpInputs.join('');
      setOtp(combinedOtp);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpInputs[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`).focus();
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    
    if (otp.length !== 6) {
      toast.error('Please enter 6-digit OTP');
      return;
    }

    try {
      await verifyOTP(`+91${phone}`, otp);
      navigate(from, { replace: true });
    } catch (error) {
      console.error('OTP verification error:', error);
    }
  };

  const handleResendOTP = async () => {
    if (timer > 0) {
      toast.error(`Please wait ${timer} seconds before resending`);
      return;
    }

    try {
      await sendOTP(`+91${phone}`);
      setTimer(60);
      setOtpInputs(['', '', '', '', '', '']);
      setOtp('');
    } catch (error) {
      console.error('Resend OTP error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-8 text-white text-center">
          <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">🏘️</span>
          </div>
          <h1 className="text-3xl font-bold">Gram Samadhan</h1>
          <p className="text-blue-100 mt-2">Community Powered Village Development</p>
        </div>

        {/* Login Form */}
        <div className="p-8">
          {!otpSent ? (
            // Phone Number Form
            <form onSubmit={handlePhoneSubmit}>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Login / Register</h2>
              
              <div className="mb-6">
                <label className="block text-gray-700 font-medium mb-2">
                  Enter Your Phone Number
                </label>
                <div className="flex">
                  <div className="px-4 py-3 bg-gray-100 border border-r-0 border-gray-300 rounded-l-lg">
                    +91
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="flex-1 p-3 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                    maxLength={10}
                  />
                </div>
                <p className="text-sm text-gray-600 mt-2">
                  We'll send a 6-digit OTP to this number
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-50"
              >
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </button>

              <div className="mt-6 text-center text-gray-600">
                <p>By continuing, you agree to our</p>
                <p className="text-sm">
                  <a href="#" className="text-blue-600 hover:underline">Terms of Service</a> and{' '}
                  <a href="#" className="text-blue-600 hover:underline">Privacy Policy</a>
                </p>
              </div>
            </form>
          ) : (
            // OTP Verification Form
            <form onSubmit={handleOtpSubmit}>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Verify OTP</h2>
              <p className="text-gray-600 mb-6">
                Enter the 6-digit code sent to <span className="font-semibold">+91 {phone}</span>
              </p>

              <div className="mb-6">
                <label className="block text-gray-700 font-medium mb-4">
                  Enter OTP
                </label>
                <div className="flex justify-between space-x-2">
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <input
                      key={index}
                      id={`otp-${index}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={otpInputs[index]}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      className="w-12 h-12 text-center text-2xl font-bold border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                      autoFocus={index === 0}
                    />
                  ))}
                </div>
              </div>

              <div className="mb-6">
                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Verify & Continue'}
                </button>
              </div>

              <div className="text-center">
                <p className="text-gray-600">
                  Didn't receive OTP?{' '}
                  <button
                    type="button"
                    onClick={handleResendOTP}
                    disabled={timer > 0}
                    className={`font-semibold ${timer > 0 ? 'text-gray-400' : 'text-blue-600 hover:underline'}`}
                  >
                    {timer > 0 ? `Resend in ${timer}s` : 'Resend OTP'}
                  </button>
                </p>
                
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpInputs(['', '', '', '', '', '']);
                    setOtp('');
                  }}
                  className="mt-4 text-blue-600 hover:underline"
                >
                  ← Change phone number
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;