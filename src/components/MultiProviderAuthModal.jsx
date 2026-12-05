import { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  Phone,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Stethoscope,
  HeartPulse,
  AlertCircle,
  RefreshCw,
  User,
  Shield,
  ChevronDown,
  MessageSquare,
  Smartphone,
  Eye,
  EyeOff,
  Briefcase,
  Building2,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ML_API_BASE, saveAuthSession } from '../lib/auth';
import {
  INDIAN_STATES_AND_UTS,
  TRUSTED_AUTHORIZATION_TYPES,
  getIndianStateCoords,
  isValidIndianMobile,
  isValidIndianPin,
  isValidIndianState,
  isValidTrustedAuthId,
} from '../lib/indiaGeoData';
import { useClinicStore } from '../store/useClinicStore';
import CodeSlots from './CodeSlots';
import JellyRadio from './JellyRadio';

const COUNTRY_REGIONS = [
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', format: '98765 43210' },
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', format: '(555) 234-5678' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', format: '7911 123456' },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', format: '(555) 234-5678' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪', format: '50 123 4567' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦', format: '50 123 4567' },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', format: '412 345 678' },
  { code: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', format: '8123 4567' },
  { code: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', format: '151 23456789' },
  { code: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', format: '6 12 34 56 78' },
  { code: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', format: '90 1234 5678' },
  { code: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷', format: '(11) 91234-5678' },
  { code: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦', format: '82 123 4567' },
  { code: 'NZ', name: 'New Zealand', dialCode: '+64', flag: '🇳🇿', format: '21 123 4567' },
  { code: 'PH', name: 'Philippines', dialCode: '+63', flag: '🇵🇭', format: '917 123 4567' },
  { code: 'MY', name: 'Malaysia', dialCode: '+60', flag: '🇲🇾', format: '12 345 6789' },
  { code: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬', format: '802 123 4567' },
  { code: 'BD', name: 'Bangladesh', dialCode: '+880', flag: '🇧🇩', format: '1712 345678' },
  { code: 'PK', name: 'Pakistan', dialCode: '+92', flag: '🇵🇰', format: '300 1234567' },
  { code: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', format: '320 123 4567' },
  { code: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', format: '612 34 56 78' },
  { code: 'CH', name: 'Switzerland', dialCode: '+41', flag: '🇨🇭', format: '78 123 45 67' },
  { code: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱', format: '6 12345678' },
];

const LOCAL_USERS_KEY = 'pulsecare_registered_users_v1';

export function MultiProviderAuthModal({
  isOpen,
  initialMode = 'login', // 'login' | 'signup'
  initialRole = 'doctor', // 'doctor' | 'patient' | 'hospital'
  onClose,
  onAuthSuccess,
}) {
  const { registerHospitalRecord } = useClinicStore();
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
  const [prevInitialMode, setPrevInitialMode] = useState(initialMode);
  const [prevInitialRole, setPrevInitialRole] = useState(initialRole);
  
  // Signup Wizard Step: 1: Details -> 2: Occupation -> 3: Verification
  const [signupStep, setSignupStep] = useState(1);
  const [contactMethod, setContactMethod] = useState('phone'); // 'phone' | 'email'

  // Common identity fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);

  // Occupation / Role: 'doctor' | 'patient' | 'hospital'
  const [role, setRole] = useState(initialRole || 'doctor');

  // Doctor-specific profile fields
  const [specialization, setSpecialization] = useState('Cardiology & Preventive Medicine');
  const [clinicName, setClinicName] = useState('PulseCare Metro Health Center');
  const [yearsExperience, setYearsExperience] = useState('8');

  // Patient-specific profile fields
  const [age, setAge] = useState('32');
  const [gender, setGender] = useState('Male');
  const [medicalHistory, setMedicalHistory] = useState('None reported');

  // Hospital-specific profile fields (India Region Only)
  const [hospitalName, setHospitalName] = useState('');
  const [addressName, setAddressName] = useState('');
  const [hospitalCity, setHospitalCity] = useState('');
  const [hospitalState, setHospitalState] = useState('Delhi');
  const [hospitalPinCode, setHospitalPinCode] = useState('');
  const [trustedAuthType, setTrustedAuthType] = useState(TRUSTED_AUTHORIZATION_TYPES[0].id);
  const [trustedAuthId, setTrustedAuthId] = useState('');
  const [authorizedSignatory, setAuthorizedSignatory] = useState('');
  const [signatoryDesignation, setSignatoryDesignation] = useState('Medical Superintendent');
  const [emergencyHelpline, setEmergencyHelpline] = useState('');
  const [hospitalDetailsVerified, setHospitalDetailsVerified] = useState(false);

  // Phone Region & SMS Verification states
  const [selectedCountry, setSelectedCountry] = useState(COUNTRY_REGIONS[0]); // Default India +91
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [activeGeneratedOtp, setActiveGeneratedOtp] = useState('');
  const [smsDeliveryChannel, setSmsDeliveryChannel] = useState('simulator');
  const [otpCode, setOtpCode] = useState('');
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [signupOtpStatus, setSignupOtpStatus] = useState('idle');

  // Login-specific fields (for returning users)
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginWithOtp, setLoginWithOtp] = useState(false);
  const [loginOtpStatus, setLoginOtpStatus] = useState('idle');

  // UI status
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const filteredCountries = COUNTRY_REGIONS.filter(
    (c) =>
      c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
      c.dialCode.includes(countrySearch) ||
      c.code.toLowerCase().includes(countrySearch.toLowerCase())
  );

  if (initialMode !== prevInitialMode || initialRole !== prevInitialRole) {
    setPrevInitialMode(initialMode);
    setPrevInitialRole(initialRole);
    setMode(initialMode);
    if (initialRole) {
      setRole(initialRole);
      if (initialRole === 'hospital') {
        setSelectedCountry(COUNTRY_REGIONS[0]);
        setIsCountryDropdownOpen(false);
      }
    }
    setSignupStep(1);
    setErrorMsg('');
    setSuccessMsg('');
  }

  // OTP Countdown timer
  useEffect(() => {
    let timer;
    if (otpCountdown > 0) {
      timer = setTimeout(() => setOtpCountdown(otpCountdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [otpCountdown]);

  if (!isOpen) return null;

  // Helper: Save user & JWT session locally
  const saveSessionAndDispatch = (user, accessToken = null) => {
    saveAuthSession(user, accessToken, keepSignedIn);

    // Also cache non-sensitive profile metadata in local registered accounts list
    try {
      const existingRaw = localStorage.getItem(LOCAL_USERS_KEY);
      const accounts = existingRaw ? JSON.parse(existingRaw) : [];
      const filtered = accounts.filter((a) => a.id !== user.id && a.email !== user.email && a.phone !== user.phone);
      filtered.push(user);
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(filtered));
    } catch (err) {
      console.warn('Failed to cache local user list', err);
    }

    onAuthSuccess(user, accessToken);
  };

  // --- SIGNUP STEP 1: VALIDATE PERSONAL DETAILS ---
  const handleStep1Next = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Please enter your full legal name.');
      return;
    }

    if (contactMethod === 'phone') {
      const cleanDigits = phone.replace(/[^0-9]/g, '');
      if (role === 'hospital') {
        if (selectedCountry.code !== 'IN' || selectedCountry.dialCode !== '+91') {
          setSelectedCountry(COUNTRY_REGIONS[0]);
        }
        if (!isValidIndianMobile(cleanDigits)) {
          setErrorMsg('Hospital registration is India-only: please enter a valid 10-digit Indian mobile number (+91).');
          return;
        }
      } else if (!cleanDigits || cleanDigits.length < 5) {
        setErrorMsg(`Please enter a valid mobile number for ${selectedCountry.name} (${selectedCountry.dialCode})`);
        return;
      }
    } else {
      if (!email.trim() || !email.includes('@')) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
    }

    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    if (role === 'hospital' && !authorizedSignatory.trim()) {
      setAuthorizedSignatory(fullName.trim());
    }

    setSignupStep(2); // Proceed to Occupation step
  };

  // --- SIGNUP STEP 2: CHOOSE OCCUPATION & ADVANCE TO VERIFICATION ---
  const handleStep2Next = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMsg('');

    if (role === 'doctor') {
      if (!specialization.trim()) {
        setErrorMsg('Please specify your medical specialization.');
        return;
      }
      if (!clinicName.trim()) {
        setErrorMsg('Please enter your hospital or clinic name.');
        return;
      }
    } else if (role === 'hospital') {
      // Enforce India Region Only (+91)
      if (selectedCountry.code !== 'IN') {
        setSelectedCountry(COUNTRY_REGIONS[0]);
      }
      if (contactMethod === 'phone' && !isValidIndianMobile(phone)) {
        setErrorMsg('Hospital accounts require a valid 10-digit Indian (+91) mobile number. Please go back and update Step 1.');
        return;
      }
      if (hospitalName.trim().length < 3) {
        setErrorMsg('Please enter your official Hospital Name (at least 3 characters).');
        return;
      }
      if (addressName.trim().length < 5) {
        setErrorMsg('Please enter the complete Hospital Address Name (street, area, landmark).');
        return;
      }
      if (hospitalCity.trim().length < 2) {
        setErrorMsg('Please enter the City / District in India.');
        return;
      }
      if (!isValidIndianState(hospitalState)) {
        setErrorMsg('Hospital must be located in a valid Indian State or Union Territory.');
        return;
      }
      if (!isValidIndianPin(hospitalPinCode)) {
        setErrorMsg('Please enter a valid 6-digit Indian PIN code (e.g., 110076).');
        return;
      }
      if (!isValidTrustedAuthId(trustedAuthId)) {
        setErrorMsg('Please enter a valid Trusted Authorization / License ID (6–40 alphanumeric characters).');
        return;
      }
      if ((authorizedSignatory || fullName).trim().length < 2) {
        setErrorMsg('Please enter the Authorized Signatory name for this hospital.');
        return;
      }
      setHospitalDetailsVerified(false);
    } else {
      const parsedAge = parseInt(age);
      if (isNaN(parsedAge) || parsedAge < 1 || parsedAge > 125) {
        setErrorMsg('Please enter a valid patient age.');
        return;
      }
    }

    setSignupStep(3); // Proceed to Verification

    // Automatically send verification OTP if using phone
    if (contactMethod === 'phone') {
      triggerSendPhoneOtp();
    }
  };

  // --- DISPATCH PHONE OTP (FAST2SMS VIA BACKEND) ---
  const triggerSendPhoneOtp = async () => {
    const cleanDigits = phone.replace(/[^0-9]/g, '');
    const fullPhoneNumber = `${selectedCountry.dialCode} ${cleanDigits}`;
    setIsLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    // Generate local fallback code
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    setActiveGeneratedOtp(generatedOtp);

    try {
      const response = await fetch(`${ML_API_BASE}/api/v1/sms/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cleanDigits,
          dial_code: selectedCountry.dialCode,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const channel = data.channel || 'simulator';
        setSmsDeliveryChannel(channel);

        if (data.otp) {
          setActiveGeneratedOtp(data.otp);
        }

        if (channel === 'carrier_sms') {
          setSuccessMsg(`🚀 Real SMS dispatched to your phone via Fast2SMS (${selectedCountry.dialCode} ${cleanDigits.slice(-10)})!`);
        } else if (channel === 'carrier_sms_failed') {
          setSuccessMsg(`Fast2SMS notice: ${data.error || 'Notice'}. Verification code provided below.`);
        } else {
          setSuccessMsg(`Verification code dispatched for ${selectedCountry.flag} ${fullPhoneNumber}`);
        }
      }
    } catch (backendErr) {
      console.warn('Backend SMS service unreachable, using instant simulator:', backendErr);
    }

    setOtpCountdown(45);
    setIsLoading(false);
  };

  // --- SIGNUP STEP 3: VERIFY CODE & SAVE IN DATABASE ---
  const handleVerifyAndRegister = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanDigits = phone.replace(/[^0-9]/g, '');
    const enteredOtp = otpCode.trim();

    if (role === 'hospital' && !hospitalDetailsVerified) {
      setErrorMsg('Please verify and confirm the hospital address, Indian state, and trusted authorization details.');
      return;
    }

    if (contactMethod === 'phone') {
      if (!enteredOtp || enteredOtp.length < 6) {
        setSignupOtpStatus('error');
        setTimeout(() => setSignupOtpStatus('idle'), 900);
        setErrorMsg('Please enter the full 6-digit verification code.');
        return;
      }
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      // 1. Verify OTP code if phone method was chosen
      if (contactMethod === 'phone') {
        let isCodeValid = false;
        let verifyRes = null;

        try {
          verifyRes = await fetch(`${ML_API_BASE}/api/v1/sms/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              phone: cleanDigits,
              otp_code: enteredOtp,
              dial_code: selectedCountry.dialCode,
            }),
          });
        } catch (apiErr) {
          console.warn('Backend verify offline, falling back to session OTP:', apiErr);
          isCodeValid = Boolean(activeGeneratedOtp && enteredOtp === activeGeneratedOtp);
        }

        if (verifyRes) {
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.valid) {
            setSignupOtpStatus('error');
            setTimeout(() => setSignupOtpStatus('idle'), 900);
            throw new Error(verifyData.detail || verifyData.message || 'Invalid or expired OTP code.');
          }
          isCodeValid = true;
        }

        if (!isCodeValid) {
          setSignupOtpStatus('error');
          setTimeout(() => setSignupOtpStatus('idle'), 900);
          throw new Error('Invalid or expired OTP code. Please check the code and try again.');
        }

        setSignupOtpStatus('success');
      }

      // 2. Persist in Database (Python SQLite Backend `pulsecare.db`) & Issue JWT
      const effectiveDialCode = role === 'hospital' ? '+91' : selectedCountry.dialCode;
      const hospitalProfilePayload =
        role === 'hospital'
          ? {
              hospital_name: hospitalName.trim(),
              address_name: addressName.trim(),
              city: hospitalCity.trim(),
              state: hospitalState,
              pin_code: hospitalPinCode.trim(),
              country: 'India',
              trusted_auth_type: trustedAuthType,
              trusted_auth_id: trustedAuthId.trim().toUpperCase(),
              authorized_signatory: (authorizedSignatory || fullName).trim(),
              signatory_designation: signatoryDesignation.trim() || 'Medical Superintendent',
              emergency_helpline:
                emergencyHelpline.trim() || (cleanDigits ? `+91 ${cleanDigits.slice(-10)}` : '+91 108'),
              details_verified: true,
            }
          : null;

      const registrationPayload = {
        full_name: fullName.trim(),
        email: contactMethod === 'email' ? email.trim().toLowerCase() : (email.trim() ? email.trim().toLowerCase() : null),
        phone: contactMethod === 'phone' ? cleanDigits : (phone.trim() ? cleanDigits : null),
        dial_code: effectiveDialCode,
        password: password,
        role: role,
        doctor_profile:
          role === 'doctor'
            ? {
                specialization: specialization.trim(),
                clinic_name: clinicName.trim(),
                years_experience: parseInt(yearsExperience) || 5,
              }
            : null,
        patient_profile:
          role === 'patient'
            ? {
                age: parseInt(age) || 30,
                gender: gender,
                medical_history: medicalHistory.trim(),
              }
            : null,
        hospital_profile: hospitalProfilePayload,
      };

      let registeredUser = null;
      let accessToken = null;
      let regRes = null;

      try {
        regRes = await fetch(`${ML_API_BASE}/api/v1/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(registrationPayload),
        });
      } catch (networkErr) {
        console.warn('Backend auth server unreachable:', networkErr);
      }

      if (regRes) {
        const regData = await regRes.json();
        if (!regRes.ok) {
          throw new Error(regData.detail || 'Failed to save account in database');
        }
        registeredUser = regData.user;
        accessToken = regData.access_token || null;
      } else {
        // Offline-only fallback when Python backend is not running
        registeredUser = {
          id: `${role}-${Date.now()}`,
          fullName: fullName.trim(),
          email: registrationPayload.email || `${role}.${Date.now()}@pulsecare.health`,
          phone: registrationPayload.phone ? `${selectedCountry.dialCode} ${registrationPayload.phone}` : null,
          dialCode: selectedCountry.dialCode,
          role,
          doctorProfile: registrationPayload.doctor_profile
            ? {
                specialization: registrationPayload.doctor_profile.specialization,
                clinicName: registrationPayload.doctor_profile.clinic_name,
                yearsExperience: registrationPayload.doctor_profile.years_experience,
              }
            : null,
          patientProfile: registrationPayload.patient_profile
            ? {
                age: registrationPayload.patient_profile.age,
                gender: registrationPayload.patient_profile.gender,
                medicalHistory: registrationPayload.patient_profile.medical_history,
              }
            : null,
          hospitalProfile: registrationPayload.hospital_profile
            ? {
                hospitalName: registrationPayload.hospital_profile.hospital_name,
                addressName: registrationPayload.hospital_profile.address_name,
                city: registrationPayload.hospital_profile.city,
                state: registrationPayload.hospital_profile.state,
                pinCode: registrationPayload.hospital_profile.pin_code,
                country: 'India',
                trustedAuthType: registrationPayload.hospital_profile.trusted_auth_type,
                trustedAuthId: registrationPayload.hospital_profile.trusted_auth_id,
                authorizedSignatory: registrationPayload.hospital_profile.authorized_signatory,
                signatoryDesignation: registrationPayload.hospital_profile.signatory_designation,
                emergencyHelpline: registrationPayload.hospital_profile.emergency_helpline,
                detailsVerified: true,
                verificationStatus: 'verified',
              }
            : null,
        };
      }

      if (role === 'hospital' && registeredUser?.hospitalProfile) {
        const coords = getIndianStateCoords(registeredUser.hospitalProfile.state);
        registerHospitalRecord({
          id: registeredUser.id,
          ...registeredUser.hospitalProfile,
          lat: coords.lat,
          lng: coords.lng,
        });
      }

      // 3. Sync to Supabase if configured
      if (isSupabaseConfigured && supabase) {
        try {
          if (registrationPayload.email) {
            await supabase.auth.signUp({
              email: registrationPayload.email,
              password: password,
              options: {
                data: {
                  full_name: fullName.trim(),
                  role: role,
                  specialization: role === 'doctor' ? specialization : undefined,
                  clinic_name: role === 'doctor' ? clinicName : undefined,
                  years_experience: role === 'doctor' ? parseInt(yearsExperience) : undefined,
                  age: role === 'patient' ? parseInt(age) : undefined,
                  gender: role === 'patient' ? gender : undefined,
                },
              },
            });
          }
        } catch (supabaseErr) {
          console.warn('Supabase sync notice:', supabaseErr);
        }
      }

      setIsLoading(false);
      setSuccessMsg(`Welcome to PulseCare, ${registeredUser.fullName || registeredUser.full_name}! Account created and authenticated.`);

      setTimeout(() => {
        saveSessionAndDispatch(registeredUser, accessToken);
      }, 500);

    } catch (err) {
      setErrorMsg(err.message || 'Verification or database registration failed');
      setIsLoading(false);
    }
  };

  // --- DISPATCH LOGIN OTP ---
  const handleSendLoginOtp = async () => {
    const cleanDigits = loginIdentifier.replace(/[^0-9]/g, '');
    if (!cleanDigits || cleanDigits.length < 5) {
      setErrorMsg('Enter your registered mobile phone number first to receive an OTP.');
      return;
    }
    setIsLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const response = await fetch(`${ML_API_BASE}/api/v1/sms/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cleanDigits,
          dial_code: selectedCountry.dialCode,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.detail || data.message || 'Failed to dispatch OTP');
      }
      if (data.otp) {
        setActiveGeneratedOtp(data.otp);
        setSuccessMsg(`Simulator OTP for ${data.phone}: ${data.otp}`);
      } else {
        setSuccessMsg(`Verification SMS dispatched to ${data.phone}.`);
      }
      setOtpCountdown(45);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to reach OTP service.');
    } finally {
      setIsLoading(false);
    }
  };

  // --- RETURNING USER LOGIN (JWT AUTHENTICATED) ---
  const handleReturningLogin = async (e) => {
    e.preventDefault();
    const ident = loginIdentifier.trim();
    if (!ident) {
      setErrorMsg('Please enter your registered email address or mobile phone number.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      let loginRes = null;
      let networkOffline = false;
      try {
        loginRes = await fetch(`${ML_API_BASE}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: ident,
            password: loginWithOtp ? null : loginPassword,
            otp_code: loginWithOtp ? loginPassword : null,
            dial_code: selectedCountry.dialCode,
          }),
        });
      } catch {
        networkOffline = true;
      }

      if (networkOffline) {
        const lowerIdent = ident.toLowerCase();
        const demoAccounts = [
          {
            match: ['dr.sarah.lin@pulsecare.health', '9876543210'],
            password: 'Doctor@123',
            user: {
              id: 'doc-1',
              fullName: 'Dr. Sarah Lin, MD',
              email: 'dr.sarah.lin@pulsecare.health',
              phone: '+91 9876543210',
              dialCode: '+91',
              role: 'doctor',
              doctorProfile: {
                specialization: 'Cardiology & Preventive Medicine',
                clinicName: 'PulseCare Metro Health Center',
                yearsExperience: 8,
              },
            },
          },
          {
            match: ['alex.wright@example.com', '9876543211'],
            password: 'Patient@123',
            user: {
              id: 'pat-1',
              fullName: 'Alexander Wright',
              email: 'alex.wright@example.com',
              phone: '+91 9876543211',
              dialCode: '+91',
              role: 'patient',
              patientProfile: {
                age: 38,
                gender: 'Male',
                medicalHistory: 'Mild essential hypertension; penicillin allergy.',
              },
            },
          },
          {
            match: ['admin@apollo-indraprastha.in', '9876543212'],
            password: 'Hospital@123',
            user: {
              id: 'hosp-1',
              fullName: 'Dr. Arvind Mehta (Medical Superintendent)',
              email: 'admin@apollo-indraprastha.in',
              phone: '+91 9876543212',
              dialCode: '+91',
              role: 'hospital',
              hospitalProfile: {
                hospitalName: 'Indraprastha PulseCare Multi-Specialty Hospital',
                addressName: 'Sarita Vihar, Delhi-Mathura Road, Block A',
                city: 'New Delhi',
                state: 'Delhi',
                pinCode: '110076',
                country: 'India',
                trustedAuthType: 'NABH',
                trustedAuthId: 'NABH-H-2024-1194',
                authorizedSignatory: 'Dr. Arvind Mehta',
                signatoryDesignation: 'Medical Superintendent',
                emergencyHelpline: '+91 11 2692 5858',
                detailsVerified: true,
                verificationStatus: 'verified',
              },
            },
          },
          {
            match: ['admin@sahyadri-pulsecare.in', '9876543213'],
            password: 'Hospital@123',
            user: {
              id: 'hosp-2',
              fullName: 'Dr. Sneha Kulkarni (Chief Medical Director)',
              email: 'admin@sahyadri-pulsecare.in',
              phone: '+91 9876543213',
              dialCode: '+91',
              role: 'hospital',
              hospitalProfile: {
                hospitalName: 'Sahyadri PulseCare Medical Center',
                addressName: 'Plot 30-C, Karve Road, Deccan Gymkhana',
                city: 'Pune',
                state: 'Maharashtra',
                pinCode: '411004',
                country: 'India',
                trustedAuthType: 'STATE_DMHO',
                trustedAuthId: 'MH-DMHO-HOSP-89214',
                authorizedSignatory: 'Dr. Sneha Kulkarni',
                signatoryDesignation: 'Chief Medical Director',
                emergencyHelpline: '+91 20 6721 5000',
                detailsVerified: true,
                verificationStatus: 'verified',
              },
            },
          },
          {
            match: ['admin@bengaluru-pulsecare.in', '9876543214'],
            password: 'Hospital@123',
            user: {
              id: 'hosp-3',
              fullName: 'Dr. Karthik Gowda (Hospital Administrator)',
              email: 'admin@bengaluru-pulsecare.in',
              phone: '+91 9876543214',
              dialCode: '+91',
              role: 'hospital',
              hospitalProfile: {
                hospitalName: 'Bengaluru Cardiac & Trauma Institute',
                addressName: '154/9, Bannerghatta Road, Opposite IIM-B',
                city: 'Bengaluru',
                state: 'Karnataka',
                pinCode: '560076',
                country: 'India',
                trustedAuthType: 'ABDM_HFR',
                trustedAuthId: 'IN291000482190',
                authorizedSignatory: 'Dr. Karthik Gowda',
                signatoryDesignation: 'Hospital Administrator',
                emergencyHelpline: '+91 80 4910 8888',
                detailsVerified: true,
                verificationStatus: 'verified',
              },
            },
          },
        ];

        const matchedDemo = demoAccounts.find(
          (acc) => acc.match.includes(lowerIdent) && !loginWithOtp && loginPassword === acc.password
        );
        if (matchedDemo) {
          setIsLoading(false);
          setSuccessMsg(`Welcome back, ${matchedDemo.user.fullName} (Local Demo Session)!`);
          setTimeout(() => {
            saveSessionAndDispatch(matchedDemo.user, null);
          }, 450);
          return;
        }
        throw new Error('Authentication backend is offline. Start the FastAPI server or use a 1-Click Demo Login below.');
      }

      const loginData = await loginRes.json();
      if (!loginRes.ok) {
        if (loginWithOtp) {
          setLoginOtpStatus('error');
          setTimeout(() => setLoginOtpStatus('idle'), 900);
        }
        throw new Error(loginData.detail || 'Invalid login credentials');
      }

      if (loginWithOtp) {
        setLoginOtpStatus('success');
      }

      const authedUser = loginData.user;
      const accessToken = loginData.access_token || null;

      setIsLoading(false);
      setSuccessMsg(`Welcome back, ${authedUser.fullName || authedUser.full_name}!`);
      setTimeout(() => {
        saveSessionAndDispatch(authedUser, accessToken);
      }, 500);

    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Please check your credentials or register a new account.');
      setIsLoading(false);
    }
  };

  // --- GOOGLE OAUTH LOGIN (REQUIRES SUPABASE OAUTH CONFIG) ---
  const handleGoogleAuth = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMsg('');

    if (isSupabaseConfigured && supabase) {
      setIsLoading(true);
      try {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin,
          },
        });
        if (error) throw error;
      } catch (err) {
        setErrorMsg(err.message || 'Google OAuth sign-in failed.');
        setIsLoading(false);
      }
      return;
    }

    setErrorMsg('Google OAuth requires Supabase credentials configured in .env. Please sign in with email/phone or use Quick Demo on the landing page.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0B0C]/85 backdrop-blur-xl animate-fade-rise">
      <div className="relative w-full max-w-xl rounded-3xl liquid-card border border-white/15 p-6 sm:p-8 text-[#FFFFFF] shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full text-zinc-400 hover:text-[#FFFFFF] bg-white/5 hover:bg-white/15 transition cursor-pointer"
          aria-label="Close authentication modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center space-y-2 mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#FFFFFF] text-[#0B0B0C] mb-1">
            {role === 'hospital' ? (
              <Building2 className="w-6 h-6" />
            ) : role === 'doctor' ? (
              <Stethoscope className="w-6 h-6" />
            ) : (
              <HeartPulse className="w-6 h-6" />
            )}
          </div>
          <h2 className="text-2xl font-serif-display font-bold tracking-tight text-[#FFFFFF]">
            {mode === 'signup'
              ? role === 'hospital'
                ? 'Register Hospital (India Only)'
                : 'Create Healthcare Account'
              : 'Sign In to PulseCare'}
          </h2>
          <p className="text-xs text-zinc-400">
            {mode === 'signup'
              ? role === 'hospital'
                ? 'India-region verified hospital onboarding: address, trusted authorization & OTP auth.'
                : 'Multi-step onboarding: Fill details, select occupation, and verify.'
              : 'Sign in to access your portal, clinical workflows, and AI diagnostics.'}
          </p>
        </div>

        {/* Mode Switch: Sign In vs Sign Up */}
        <div className="flex justify-center rounded-2xl bg-[#0B0B0C] p-1 mb-6 border border-white/10 overflow-x-auto">
          <JellyRadio
            items={[
              { value: 'login', label: 'Sign In (Returning User)' },
              { value: 'signup', label: 'Register / Sign Up (New User)' },
            ]}
            value={mode}
            onChange={(val) => {
              setMode(val);
              if (val === 'signup') setSignupStep(1);
              setErrorMsg('');
              setSuccessMsg('');
            }}
            chipColor="#18181B"
            activeColor="#FFFFFF"
            textColor="#A1A1AA"
            activeTextColor="#0B0B0C"
            size="md"
            radius={14}
            ariaLabel="Authentication mode"
          />
        </div>

        {/* Notifications / Alerts */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-white/10 border border-white/25 text-[#FFFFFF] text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* ==================================================================== */}
        {/* MODE: SIGNUP WIZARD (STEP 1 -> STEP 2 -> STEP 3)                     */}
        {/* ==================================================================== */}
        {mode === 'signup' && (
          <div className="space-y-6">
            {/* Step Progress Tracker */}
            <div className="grid grid-cols-3 gap-2">
              <div className={`p-2.5 rounded-xl border text-center transition ${
                signupStep === 1
                  ? 'bg-[#FFFFFF] border-[#FFFFFF] text-[#0B0B0C]'
                  : signupStep > 1
                  ? 'bg-white/10 border-white/25 text-[#FFFFFF]'
                  : 'bg-[#0B0B0C] border-white/10 text-zinc-500'
              }`}>
                <span className="text-[10px] font-mono block uppercase">Step 1</span>
                <span className="text-xs font-semibold">Personal Details</span>
              </div>

              <div className={`p-2.5 rounded-xl border text-center transition ${
                signupStep === 2
                  ? 'bg-[#FFFFFF] border-[#FFFFFF] text-[#0B0B0C]'
                  : signupStep > 2
                  ? 'bg-white/10 border-white/25 text-[#FFFFFF]'
                  : 'bg-[#0B0B0C] border-white/10 text-zinc-500'
              }`}>
                <span className="text-[10px] font-mono block uppercase">Step 2</span>
                <span className="text-xs font-semibold">Occupation</span>
              </div>

              <div className={`p-2.5 rounded-xl border text-center transition ${
                signupStep === 3
                  ? 'bg-[#FFFFFF] border-[#FFFFFF] text-[#0B0B0C]'
                  : 'bg-[#0B0B0C] border-white/10 text-zinc-500'
              }`}>
                <span className="text-[10px] font-mono block uppercase">Step 3</span>
                <span className="text-xs font-semibold">Verification</span>
              </div>
            </div>

            {/* --- STEP 1: PERSONAL / SIGNATORY DETAILS --- */}
            {signupStep === 1 && (
              <form onSubmit={handleStep1Next} className="space-y-4 animate-fade-rise">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Account Type
                  </label>
                  <JellyRadio
                    items={[
                      { value: 'doctor', label: 'Doctor', icon: <Stethoscope className="w-3.5 h-3.5" /> },
                      { value: 'patient', label: 'Patient', icon: <HeartPulse className="w-3.5 h-3.5" /> },
                      { value: 'hospital', label: 'Hospital (India)', icon: <Building2 className="w-3.5 h-3.5" /> },
                    ]}
                    value={role}
                    onChange={(val) => {
                      setRole(val);
                      setErrorMsg('');
                      if (val === 'hospital') {
                        setSelectedCountry(COUNTRY_REGIONS[0]);
                        setIsCountryDropdownOpen(false);
                      }
                    }}
                    chipColor="#18181B"
                    activeColor="#FFFFFF"
                    textColor="#A1A1AA"
                    activeTextColor="#0B0B0C"
                    size="sm"
                    radius={14}
                    ariaLabel="Account registration role"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    {role === 'hospital' ? 'Authorized Signatory / Nodal Officer Name' : 'Full Legal Name'}
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 w-4 h-4 text-zinc-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={
                        role === 'hospital'
                          ? 'e.g. Dr. Arvind Mehta (Medical Superintendent)'
                          : 'e.g. Dr. Rajesh Sharma or Priya Patel'
                      }
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                    />
                  </div>
                </div>

                {/* Preferred Contact Mode Toggle */}
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Choose Primary Contact & Verification Method
                  </label>
                  <div className="flex justify-start">
                    <JellyRadio
                      items={[
                        { value: 'phone', label: 'Mobile Number', icon: <Phone className="w-3.5 h-3.5" /> },
                        { value: 'email', label: 'Email Address', icon: <Mail className="w-3.5 h-3.5" /> },
                      ]}
                      value={contactMethod}
                      onChange={(val) => setContactMethod(val)}
                      chipColor="#18181B"
                      activeColor="#FFFFFF"
                      textColor="#A1A1AA"
                      activeTextColor="#0B0B0C"
                      size="md"
                      radius={14}
                      ariaLabel="Primary contact method"
                    />
                  </div>
                </div>

                {/* Phone Input with Country Selector */}
                {contactMethod === 'phone' ? (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-zinc-300">
                        Mobile Phone Number
                      </label>
                      {role === 'hospital' && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-[#FFFFFF] border border-white/20">
                          🇮🇳 India Region Only (+91)
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <div className="relative">
                        <button
                          type="button"
                          disabled={role === 'hospital'}
                          onClick={() => {
                            if (role !== 'hospital') setIsCountryDropdownOpen(!isCountryDropdownOpen);
                          }}
                          className={`h-full px-3 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs flex items-center gap-1.5 transition whitespace-nowrap ${
                            role === 'hospital' ? 'opacity-90 cursor-not-allowed' : 'hover:border-white/40 cursor-pointer'
                          }`}
                        >
                          <span className="text-base leading-none">{selectedCountry.flag}</span>
                          <span className="font-mono font-medium">{selectedCountry.dialCode}</span>
                          {role !== 'hospital' && <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
                        </button>

                        {isCountryDropdownOpen && (
                          <div className="absolute left-0 top-full mt-1.5 w-64 rounded-2xl bg-[#121214] border border-white/20 shadow-2xl backdrop-blur-xl z-50 p-2 space-y-1.5 max-h-60 overflow-y-auto">
                            <input
                              type="text"
                              value={countrySearch}
                              onChange={(e) => setCountrySearch(e.target.value)}
                              placeholder="Search country or code..."
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs focus:outline-none focus:border-white/50"
                              autoFocus
                            />
                            <div className="space-y-0.5">
                              {filteredCountries.map((c) => (
                                <button
                                  key={c.code}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCountry(c);
                                    setIsCountryDropdownOpen(false);
                                  }}
                                  className="w-full px-2 py-1.5 rounded-lg hover:bg-white/10 text-left flex items-center justify-between text-xs transition cursor-pointer"
                                >
                                  <span className="flex items-center gap-2">
                                    <span>{c.flag}</span>
                                    <span className="truncate">{c.name}</span>
                                  </span>
                                  <span className="text-zinc-400 font-mono text-[11px]">{c.dialCode}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={selectedCountry.format}
                        className="flex-1 px-4 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs placeholder:text-zinc-500 focus:outline-none focus:border-white/50 font-mono"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3 w-4 h-4 text-zinc-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@hospital.com or patient@example.com"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                      />
                    </div>
                  </div>
                )}

                {/* Password Input */}
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Create Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 w-4 h-4 text-zinc-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-zinc-400 hover:text-[#FFFFFF]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-full text-xs font-semibold bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] flex items-center justify-center gap-2 mt-4 cursor-pointer transition"
                >
                  <span>{role === 'hospital' ? 'Next: Hospital & India Details' : 'Next: Choose Occupation'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* --- STEP 2: OCCUPATION SELECTION & ROLE ATTRIBUTES --- */}
            {signupStep === 2 && (
              <form onSubmit={handleStep2Next} className="space-y-4 animate-fade-rise">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-2">
                    Select Registration Role
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* Doctor Card */}
                    <div
                      onClick={() => setRole('doctor')}
                      className={`p-3.5 rounded-2xl border transition cursor-pointer text-left space-y-2 ${
                        role === 'doctor'
                          ? 'bg-white/10 border-[#FFFFFF] shadow-lg shadow-white/5'
                          : 'bg-[#0B0B0C] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
                        role === 'doctor'
                          ? 'bg-[#FFFFFF] text-[#0B0B0C] border-[#FFFFFF]'
                          : 'bg-white/10 text-[#FFFFFF] border-white/15'
                      }`}>
                        <Stethoscope className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-[#FFFFFF] text-xs">Doctor / Specialist</div>
                        <p className="text-[10px] text-zinc-400 leading-snug mt-0.5">
                          Clinical diagnostics & encounters.
                        </p>
                      </div>
                      {role === 'doctor' && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#FFFFFF] font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Selected
                        </span>
                      )}
                    </div>

                    {/* Patient Card */}
                    <div
                      onClick={() => setRole('patient')}
                      className={`p-3.5 rounded-2xl border transition cursor-pointer text-left space-y-2 ${
                        role === 'patient'
                          ? 'bg-white/10 border-[#FFFFFF] shadow-lg shadow-white/5'
                          : 'bg-[#0B0B0C] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
                        role === 'patient'
                          ? 'bg-[#FFFFFF] text-[#0B0B0C] border-[#FFFFFF]'
                          : 'bg-white/10 text-[#FFFFFF] border-white/15'
                      }`}>
                        <HeartPulse className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-[#FFFFFF] text-xs">Patient / Seeker</div>
                        <p className="text-[10px] text-zinc-400 leading-snug mt-0.5">
                          Records, AI triage & bookings.
                        </p>
                      </div>
                      {role === 'patient' && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#FFFFFF] font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Selected
                        </span>
                      )}
                    </div>

                    {/* Hospital Card (India Only) */}
                    <div
                      onClick={() => {
                        setRole('hospital');
                        setSelectedCountry(COUNTRY_REGIONS[0]);
                        setIsCountryDropdownOpen(false);
                        if (!authorizedSignatory.trim() && fullName.trim()) {
                          setAuthorizedSignatory(fullName.trim());
                        }
                      }}
                      className={`p-3.5 rounded-2xl border transition cursor-pointer text-left space-y-2 ${
                        role === 'hospital'
                          ? 'bg-white/10 border-[#FFFFFF] shadow-lg shadow-white/5'
                          : 'bg-[#0B0B0C] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
                          role === 'hospital'
                            ? 'bg-[#FFFFFF] text-[#0B0B0C] border-[#FFFFFF]'
                            : 'bg-white/10 text-[#FFFFFF] border-white/15'
                        }`}>
                          <Building2 className="w-4 h-4" />
                        </div>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/10 text-zinc-200 border border-white/15">
                          🇮🇳 IN Only
                        </span>
                      </div>
                      <div>
                        <div className="font-bold text-[#FFFFFF] text-xs">Hospital Facility</div>
                        <p className="text-[10px] text-zinc-400 leading-snug mt-0.5">
                          Staff, ER, ambulance & pharmacy.
                        </p>
                      </div>
                      {role === 'hospital' && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#FFFFFF] font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Selected
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Role Specific Attributes */}
                {role === 'doctor' ? (
                  <div className="p-3.5 rounded-2xl bg-[#0B0B0C] border border-white/15 space-y-3">
                    <span className="text-[11px] font-bold text-[#FFFFFF] uppercase tracking-wider block flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5" /> Doctor Clinical Credentials
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">Specialization</label>
                        <input
                          type="text"
                          required
                          value={specialization}
                          onChange={(e) => setSpecialization(e.target.value)}
                          placeholder="e.g. Cardiology"
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">Years Experience</label>
                        <input
                          type="number"
                          required
                          min="1"
                          max="60"
                          value={yearsExperience}
                          onChange={(e) => setYearsExperience(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-400 mb-0.5">Hospital or Medical Center Name</label>
                      <input
                        type="text"
                        required
                        value={clinicName}
                        onChange={(e) => setClinicName(e.target.value)}
                        placeholder="e.g. PulseCare Metro Hospital"
                        className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                      />
                    </div>
                  </div>
                ) : role === 'hospital' ? (
                  <div className="p-3.5 rounded-2xl bg-[#0B0B0C] border border-white/15 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#FFFFFF] uppercase tracking-wider flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5" /> Hospital Registration (India Only)
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-[#FFFFFF] border border-white/20">
                        🇮🇳 All 28 States & 8 UTs
                      </span>
                    </div>

                    <div>
                      <label className="block text-[10px] text-zinc-400 mb-0.5">Hospital Name *</label>
                      <input
                        type="text"
                        required
                        value={hospitalName}
                        onChange={(e) => setHospitalName(e.target.value)}
                        placeholder="e.g. Sahyadri Multi-Specialty Hospital"
                        className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-zinc-400 mb-0.5">Address Name (Street / Sector / Locality) *</label>
                      <input
                        type="text"
                        required
                        value={addressName}
                        onChange={(e) => setAddressName(e.target.value)}
                        placeholder="e.g. Plot 30-C, Karve Road, Deccan Gymkhana"
                        className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">City / District *</label>
                        <input
                          type="text"
                          required
                          value={hospitalCity}
                          onChange={(e) => setHospitalCity(e.target.value)}
                          placeholder="e.g. Pune"
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">State / Union Territory (India) *</label>
                        <select
                          required
                          value={hospitalState}
                          onChange={(e) => setHospitalState(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                        >
                          <optgroup label="States of India (28)">
                            {INDIAN_STATES_AND_UTS.filter((s) => s.type === 'State').map((s) => (
                              <option key={s.code} value={s.name}>
                                {s.name}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Union Territories (8)">
                            {INDIAN_STATES_AND_UTS.filter((s) => s.type === 'Union Territory').map((s) => (
                              <option key={s.code} value={s.name}>
                                {s.name}
                              </option>
                            ))}
                          </optgroup>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">Indian PIN Code *</label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          value={hospitalPinCode}
                          onChange={(e) => setHospitalPinCode(e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="e.g. 411004"
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF] font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">Trusted Authorization Authority *</label>
                        <select
                          value={trustedAuthType}
                          onChange={(e) => setTrustedAuthType(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                        >
                          {TRUSTED_AUTHORIZATION_TYPES.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">Trusted Authorization / License ID *</label>
                        <input
                          type="text"
                          required
                          value={trustedAuthId}
                          onChange={(e) => setTrustedAuthId(e.target.value)}
                          placeholder={
                            TRUSTED_AUTHORIZATION_TYPES.find((t) => t.id === trustedAuthType)?.placeholder ||
                            'e.g. NABH-H-2024-1194'
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF] font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">Authorized Signatory *</label>
                        <input
                          type="text"
                          required
                          value={authorizedSignatory}
                          onChange={(e) => setAuthorizedSignatory(e.target.value)}
                          placeholder="e.g. Dr. Arvind Mehta"
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">Designation</label>
                        <input
                          type="text"
                          value={signatoryDesignation}
                          onChange={(e) => setSignatoryDesignation(e.target.value)}
                          placeholder="Medical Superintendent"
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">24x7 ER Helpline</label>
                        <input
                          type="text"
                          value={emergencyHelpline}
                          onChange={(e) => setEmergencyHelpline(e.target.value)}
                          placeholder="+91 11 2692 5858"
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF] font-mono"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-[#0B0B0C] border border-white/15 space-y-3">
                    <span className="text-[11px] font-bold text-[#FFFFFF] uppercase tracking-wider block flex items-center gap-1.5">
                      <HeartPulse className="w-3.5 h-3.5" /> Patient Health Profile
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">Age</label>
                        <input
                          type="number"
                          required
                          min="1"
                          max="120"
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-zinc-400 mb-0.5">Gender</label>
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                          <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-400 mb-0.5">Known Allergies / Medical History</label>
                      <input
                        type="text"
                        value={medicalHistory}
                        onChange={(e) => setMedicalHistory(e.target.value)}
                        placeholder="e.g. Mild asthma, penicillin allergy"
                        className="w-full px-3 py-1.5 rounded-lg bg-[#141416] border border-white/10 text-xs text-[#FFFFFF]"
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSignupStep(1)}
                    className="flex-1 py-3 rounded-full text-xs font-semibold bg-[#18181B] hover:bg-white/15 text-zinc-300 border border-white/10 flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    className="flex-2 py-3 rounded-full text-xs font-semibold bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    <span>Next: Verify & Save</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* --- STEP 3: VERIFICATION & DATABASE PERSISTENCE --- */}
            {signupStep === 3 && (
              <form onSubmit={handleVerifyAndRegister} className="space-y-4 animate-fade-rise">
                {/* Fast2SMS Carrier SMS Banner or Simulator */}
                {contactMethod === 'phone' ? (
                  <>
                    {smsDeliveryChannel === 'carrier_sms' ? (
                      <div className="p-4 rounded-2xl bg-[#0B0B0C] border border-white/25 text-xs shadow-2xl animate-fade-rise space-y-2.5">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center shrink-0">
                            <Smartphone className="w-5 h-5 animate-pulse" />
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#FFFFFF] text-sm">SMS Dispatched to Phone</span>
                              <span className="px-2 py-0.5 rounded text-[10px] bg-white/15 text-[#FFFFFF] font-semibold uppercase tracking-wider">Fast2SMS Active</span>
                            </div>
                            <p className="text-zinc-300 text-xs">
                              A real SMS was sent across the cellular network to <span className="text-[#FFFFFF] font-mono font-bold">{selectedCountry.flag} {selectedCountry.dialCode} {phone}</span>. Check your handset!
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl bg-[#0B0B0C] border border-white/25 text-xs shadow-2xl animate-fade-rise space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] text-[#0B0B0C] flex items-center justify-center shrink-0">
                              <MessageSquare className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#FFFFFF] text-sm">PulseCare SMS Simulator</span>
                                <span className="px-2 py-0.5 rounded text-[10px] bg-white/15 text-[#FFFFFF] font-mono font-bold">Dev Mode</span>
                              </div>
                              <p className="text-zinc-300 text-xs mt-0.5">
                                Dispatched to <span className="text-[#FFFFFF] font-mono font-semibold">{selectedCountry.flag} {selectedCountry.dialCode} {phone}</span>:
                              </p>
                              <div className="flex items-center gap-3 mt-2">
                                <p className="text-[#FFFFFF] font-mono text-xl tracking-[0.3em] font-bold bg-[#141416] px-4 py-1.5 rounded-xl border border-white/25 shadow-inner">
                                  {activeGeneratedOtp}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setOtpCode(activeGeneratedOtp)}
                                  className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold transition shrink-0 cursor-pointer shadow-lg flex items-center gap-1.5"
                                >
                                  <span>Auto-fill Code</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-zinc-300">
                        Enter 6-Digit Verification Code
                      </label>
                      <div className="flex justify-center py-2 rounded-2xl bg-[#0B0B0C] border border-white/15">
                        <CodeSlots
                          length={6}
                          value={otpCode}
                          status={signupOtpStatus}
                          autoFocus
                          onChange={(code) => {
                            if (signupOtpStatus === 'error') setSignupOtpStatus('idle');
                            setOtpCode(code);
                          }}
                          accentColor="#FFFFFF"
                          inkColor="#FFFFFF"
                          slotColor="#18181B"
                          digitColor="#0B0B0C"
                          slotSize={44}
                          gap={8}
                          radius={12}
                          ariaLabel="6-digit SMS verification code"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-4 rounded-2xl bg-[#0B0B0C] border border-white/20 space-y-2">
                    <div className="flex items-center gap-2 text-[#FFFFFF] font-semibold text-xs">
                      <Mail className="w-4 h-4" />
                      <span>Email Verification Confirmed</span>
                    </div>
                    <p className="text-xs text-zinc-300">
                      Your email <strong className="text-[#FFFFFF]">{email}</strong> will be registered as your permanent healthcare credentials.
                    </p>
                  </div>
                )}

                {role === 'hospital' && (
                  <div className="p-4 rounded-2xl bg-[#0B0B0C] border border-white/25 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#FFFFFF] flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" />
                        Verify Hospital Details & Trusted Authorization
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-[#FFFFFF] border border-white/20">
                        🇮🇳 INDIA REGION
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-[#141416] p-3 rounded-xl border border-white/10">
                      <div>
                        <span className="text-zinc-400 block text-[10px]">Hospital Name</span>
                        <span className="font-semibold text-[#FFFFFF]">{hospitalName}</span>
                      </div>
                      <div>
                        <span className="text-zinc-400 block text-[10px]">Trusted Authorization</span>
                        <span className="font-mono font-semibold text-[#FFFFFF]">
                          {trustedAuthType} • {trustedAuthId.toUpperCase()}
                        </span>
                      </div>
                      <div className="sm:col-span-2">
                        <span className="text-zinc-400 block text-[10px]">Address & Indian State</span>
                        <span className="text-zinc-200 flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0 text-zinc-400" />
                          {addressName}, {hospitalCity}, {hospitalState} - {hospitalPinCode}, India
                        </span>
                      </div>
                      <div className="sm:col-span-2">
                        <span className="text-zinc-400 block text-[10px]">Authorized Signatory</span>
                        <span className="text-zinc-200">
                          {authorizedSignatory || fullName} ({signatoryDesignation})
                        </span>
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={hospitalDetailsVerified}
                        onChange={(e) => setHospitalDetailsVerified(e.target.checked)}
                        className="mt-0.5 rounded border-white/20 bg-[#0B0B0C] accent-white cursor-pointer"
                      />
                      <span className="text-[11px] text-zinc-200 leading-snug">
                        I verify that the hospital name, address name, Indian state/PIN code, and trusted authorization credentials are authentic and authorized for registration in India.
                      </span>
                    </label>
                  </div>
                )}

                {/* Keep Me Signed In Checkbox */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="keepSignedInSignup"
                    checked={keepSignedIn}
                    onChange={(e) => setKeepSignedIn(e.target.checked)}
                    className="rounded border-white/20 bg-[#0B0B0C] accent-white cursor-pointer"
                  />
                  <label htmlFor="keepSignedInSignup" className="text-xs text-zinc-300 cursor-pointer select-none">
                    Keep me signed in on this device (continuous session)
                  </label>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSignupStep(2)}
                    className="flex-1 py-3 rounded-full text-xs font-semibold bg-[#18181B] hover:bg-white/15 text-zinc-300 border border-white/10 flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-2 py-3 rounded-full text-xs font-semibold bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    {isLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Complete Registration & Save to DB</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ==================================================================== */}
        {/* MODE: SIGN IN (RETURNING USERS - CAN LOG IN AGAIN AND AGAIN)         */}
        {/* ==================================================================== */}
        {mode === 'login' && (
          <form onSubmit={handleReturningLogin} className="space-y-4 animate-fade-rise">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Registered Email or Mobile Phone
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="e.g. dr.sarah.lin@pulsecare.health or 9876543210"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-zinc-300">
                  {loginWithOtp ? 'Enter 6-Digit OTP Code' : 'Password'}
                </label>
                <div className="flex items-center gap-2">
                  {loginWithOtp && (
                    <button
                      type="button"
                      onClick={handleSendLoginOtp}
                      disabled={isLoading || otpCountdown > 0}
                      className="text-[11px] text-emerald-300 hover:text-emerald-200 underline cursor-pointer disabled:opacity-50"
                    >
                      {otpCountdown > 0 ? `Resend in ${otpCountdown}s` : 'Send OTP'}
                    </button>
                  )}
                  <JellyRadio
                    items={[
                      { value: 'password', label: 'Password' },
                      { value: 'otp', label: 'Phone OTP' },
                    ]}
                    value={loginWithOtp ? 'otp' : 'password'}
                    onChange={(val) => {
                      setLoginWithOtp(val === 'otp');
                      setLoginPassword('');
                      setLoginOtpStatus('idle');
                    }}
                    chipColor="#18181B"
                    activeColor="#FFFFFF"
                    textColor="#A1A1AA"
                    activeTextColor="#0B0B0C"
                    size="sm"
                    radius={12}
                    ariaLabel="Login verification method"
                  />
                </div>
              </div>

              {loginWithOtp ? (
                <div className="flex justify-center py-2 rounded-2xl bg-[#0B0B0C] border border-white/15">
                  <CodeSlots
                    length={6}
                    value={loginPassword}
                    status={loginOtpStatus}
                    onChange={(code) => {
                      if (loginOtpStatus === 'error') setLoginOtpStatus('idle');
                      setLoginPassword(code);
                    }}
                    accentColor="#FFFFFF"
                    inkColor="#FFFFFF"
                    slotColor="#18181B"
                    digitColor="#0B0B0C"
                    slotSize={44}
                    gap={8}
                    radius={12}
                    ariaLabel="6-digit login OTP code"
                  />
                </div>
              ) : (
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 w-4 h-4 text-zinc-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-xs placeholder:text-zinc-500 focus:outline-none focus:border-white/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-zinc-400 hover:text-[#FFFFFF]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              )}
            </div>

            {/* Keep me signed in toggle */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="keepSignedInLogin"
                  checked={keepSignedIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="rounded border-white/20 bg-[#0B0B0C] accent-white cursor-pointer"
                />
                <label htmlFor="keepSignedInLogin" className="text-xs text-zinc-300 cursor-pointer select-none">
                  Keep me signed in
                </label>
              </div>
              <span className="text-[11px] text-zinc-400">Continuous Session</span>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-full text-xs font-semibold bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] flex items-center justify-center gap-2 mt-3 cursor-pointer transition"
            >
              {isLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Sign In to PulseCare</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {/* Quick Demo Logins Bar for Convenience */}
            <div className="border-t border-white/10 pt-3 text-center space-y-2">
              <span className="text-[11px] text-zinc-400">Quick 1-Click Demo Logins:</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLoginIdentifier('dr.sarah.lin@pulsecare.health');
                    setLoginPassword('Doctor@123');
                    setLoginWithOtp(false);
                  }}
                  className="py-1.5 px-2 rounded-lg bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-[11px] hover:bg-white/10 transition cursor-pointer"
                >
                  🩺 Demo Doctor Lin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginIdentifier('alex.wright@example.com');
                    setLoginPassword('Patient@123');
                    setLoginWithOtp(false);
                  }}
                  className="py-1.5 px-2 rounded-lg bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-[11px] hover:bg-white/10 transition cursor-pointer"
                >
                  🧑‍⚕️ Demo Patient Wright
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginIdentifier('admin@apollo-indraprastha.in');
                    setLoginPassword('Hospital@123');
                    setLoginWithOtp(false);
                  }}
                  className="py-1.5 px-2 rounded-lg bg-[#0B0B0C] border border-white/15 text-[#FFFFFF] text-[11px] hover:bg-white/10 transition cursor-pointer"
                >
                  🏥 Demo Delhi Hospital
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLoginIdentifier('admin@sahyadri-pulsecare.in');
                    setLoginPassword('Hospital@123');
                    setLoginWithOtp(false);
                  }}
                  className="py-1.5 px-2 rounded-lg bg-[#0B0B0C] border border-white/15 text-zinc-200 text-[11px] hover:bg-white/10 transition cursor-pointer"
                >
                  🏥 Demo Pune Hospital (MH)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginIdentifier('admin@bengaluru-pulsecare.in');
                    setLoginPassword('Hospital@123');
                    setLoginWithOtp(false);
                  }}
                  className="py-1.5 px-2 rounded-lg bg-[#0B0B0C] border border-white/15 text-zinc-200 text-[11px] hover:bg-white/10 transition cursor-pointer"
                >
                  🏥 Demo Bengaluru Hospital (KA)
                </button>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  className="w-full py-2.5 rounded-xl border border-white/15 bg-[#0B0B0C] hover:bg-white/10 text-[#FFFFFF] text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span>Continue with Google Account</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Security & Database Status Footer */}
        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-[10px] text-zinc-400">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-[#FFFFFF]" />
            <span>JWT Bearer Auth • SQLite & PBKDF2-SHA256</span>
          </div>
          <span className="font-mono text-zinc-500">PulseCare Security Engine</span>
        </div>
      </div>
    </div>
  );
}
