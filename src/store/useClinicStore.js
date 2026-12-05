import { create } from 'zustand';
import {
  INITIAL_DOCTORS,
  INITIAL_PATIENTS,
  INITIAL_APPOINTMENTS,
  INITIAL_RECORDS,
  INITIAL_INVOICES,
  INITIAL_NOTIFICATIONS,
} from '../lib/supabase';
import { formatINR } from '../lib/currency';

// Local storage helper keys
const STORAGE_KEY = 'pulsecare_clinic_state_v1';

const getInitialData = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const legacyFees = { 'doc-1': 120, 'doc-2': 140, 'doc-3': 95, 'doc-4': 130 };
      const inrFees = { 'doc-1': 1200, 'doc-2': 1400, 'doc-3': 950, 'doc-4': 1300 };
      const legacyInvoices = { 'inv-1': 130, 'inv-2': 120, 'inv-3': 140 };
      const inrInvoices = { 'inv-1': 1300, 'inv-2': 1200, 'inv-3': 1400 };

      return {
        ...parsed,
        doctors: Array.isArray(parsed.doctors)
          ? parsed.doctors.map((d) =>
              legacyFees[d.id] === d.consultationFee
                ? { ...d, consultationFee: inrFees[d.id] }
                : d
            )
          : INITIAL_DOCTORS,
        invoices: Array.isArray(parsed.invoices)
          ? parsed.invoices.map((inv) =>
              legacyInvoices[inv.id] === Number(inv.amount)
                ? { ...inv, amount: inrInvoices[inv.id] }
                : inv
            )
          : INITIAL_INVOICES,
        notifications: Array.isArray(parsed.notifications)
          ? parsed.notifications.map((n) =>
              typeof n.message === 'string' && n.message.includes('($130.00)')
                ? { ...n, message: n.message.replace('($130.00)', '(₹1,300.00)') }
                : n
            )
          : INITIAL_NOTIFICATIONS,
        uploadedReports: Array.isArray(parsed.uploadedReports) ? parsed.uploadedReports : [],
      };
    }
  } catch (err) {
    console.error('Failed to load clinic state from localStorage:', err);
  }
  return {
    doctors: INITIAL_DOCTORS,
    patients: INITIAL_PATIENTS,
    appointments: INITIAL_APPOINTMENTS,
    medicalRecords: INITIAL_RECORDS,
    invoices: INITIAL_INVOICES,
    notifications: INITIAL_NOTIFICATIONS,
    uploadedReports: [],
  };
};

const initialData = getInitialData();

export const useClinicStore = create((set, get) => ({
  // Authentication & Role State
  currentUser: {
    id: 'user-admin-1',
    fullName: 'Dr. Evelyn Reed (Chief Medical Officer)',
    email: 'evelyn.reed@pulsecare-clinic.com',
    role: 'admin', // 'admin' | 'doctor' | 'patient'
  },
  activeRole: 'admin',
  activeTab: 'overview', // 'overview' | 'appointments' | 'patients' | 'doctors' | 'records' | 'billing'
  searchQuery: '',
  isAuthModalOpen: false,

  // Clinic Data
  doctors: initialData.doctors,
  patients: initialData.patients,
  appointments: initialData.appointments,
  medicalRecords: initialData.medicalRecords,
  invoices: initialData.invoices,
  notifications: initialData.notifications,
  uploadedReports: initialData.uploadedReports || [],

  // Persist helper
  persistState: () => {
    try {
      const state = get();
      const payload = {
        doctors: state.doctors,
        patients: state.patients,
        appointments: state.appointments,
        medicalRecords: state.medicalRecords,
        invoices: state.invoices,
        notifications: state.notifications,
        uploadedReports: state.uploadedReports,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
    }
  },

  // Actions
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setIsAuthModalOpen: (isOpen) => set({ isAuthModalOpen: isOpen }),

  setActiveRole: (role) => {
    const roleProfiles = {
      admin: {
        id: 'user-admin-1',
        fullName: 'Dr. Evelyn Reed (Chief Medical Officer)',
        email: 'evelyn.reed@pulsecare-clinic.com',
        role: 'admin',
      },
      doctor: {
        id: 'user-doc-1',
        fullName: 'Dr. Sarah Lin, MD (Cardiologist)',
        email: 'sarah.lin@pulsecare-clinic.com',
        role: 'doctor',
      },
      patient: {
        id: 'user-pat-1',
        fullName: 'Alexander Wright (Patient)',
        email: 'alex.wright@example.com',
        role: 'patient',
      },
    };
    set({
      activeRole: role,
      currentUser: roleProfiles[role] || roleProfiles.admin,
    });
  },

  setCurrentUser: (user) => {
    set({ currentUser: user, activeRole: user.role || 'patient' });
  },

  // --- APPOINTMENTS ---
  bookAppointment: (newAppointment) => {
    const id = `apt-${Date.now()}`;
    const appointment = {
      id,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
      ...newAppointment,
    };

    const patient = get().patients.find((p) => p.id === newAppointment.patientId);
    const doctor = get().doctors.find((d) => d.id === newAppointment.doctorId);

    // Auto generate notification
    const notification = {
      id: `notif-${Date.now()}`,
      title: 'Appointment Scheduled',
      message: `${patient?.fullName || 'Patient'} booked with ${doctor?.fullName || 'Doctor'} on ${newAppointment.appointmentDate} at ${newAppointment.appointmentTime}.`,
      type: 'appointment',
      time: 'Just now',
      read: false,
    };

    // Auto generate invoice if fee exists
    const invoice = doctor?.consultationFee
      ? {
          id: `inv-${Date.now()}`,
          invoiceNumber: `INV-${Date.now().toString().slice(-5)}`,
          patientId: newAppointment.patientId,
          appointmentId: id,
          amount: doctor.consultationFee,
          status: 'pending',
          paymentMethod: 'Insurance',
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          paidAt: null,
        }
      : null;

    set((state) => ({
      appointments: [appointment, ...state.appointments],
      notifications: [notification, ...state.notifications],
      invoices: invoice ? [invoice, ...state.invoices] : state.invoices,
    }));

    get().persistState();
  },

  updateAppointmentStatus: (appointmentId, status) => {
    set((state) => ({
      appointments: state.appointments.map((a) =>
        a.id === appointmentId ? { ...a, status } : a
      ),
    }));
    get().persistState();
  },

  cancelAppointment: (appointmentId) => {
    set((state) => ({
      appointments: state.appointments.map((a) =>
        a.id === appointmentId ? { ...a, status: 'cancelled' } : a
      ),
    }));
    get().persistState();
  },

  // --- PATIENTS ---
  addPatient: (patientData) => {
    const newPatient = {
      id: `pat-${Date.now()}`,
      registeredDate: new Date().toISOString().split('T')[0],
      ...patientData,
      allergies: typeof patientData.allergies === 'string'
        ? patientData.allergies.split(',').map((s) => s.trim()).filter(Boolean)
        : patientData.allergies || [],
      emergencyContact: {
        name: patientData.emergencyContactName || '',
        relationship: 'Primary Contact',
        phone: patientData.emergencyContactPhone || '',
      },
    };

    const notification = {
      id: `notif-${Date.now()}`,
      title: 'New Patient Registered',
      message: `${newPatient.fullName} joined the clinic records.`,
      type: 'general',
      time: 'Just now',
      read: false,
    };

    set((state) => ({
      patients: [newPatient, ...state.patients],
      notifications: [notification, ...state.notifications],
    }));
    get().persistState();
  },

  // --- MEDICAL RECORDS ---
  addMedicalRecord: (recordData) => {
    const newRecord = {
      id: `rec-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      ...recordData,
      vitals: {
        bp: recordData.bp || '120/80 mmHg',
        heartRate: recordData.heartRate || '72 bpm',
        temperature: recordData.temperature || '98.6 °F',
        spo2: recordData.spo2 || '99%',
      },
      prescriptions: typeof recordData.medicines === 'string'
        ? [{ name: recordData.medicines, dosage: 'As directed', frequency: 'Daily', duration: '7 days' }]
        : recordData.prescriptions || [],
    };

    const patient = get().patients.find((p) => p.id === recordData.patientId);

    const notification = {
      id: `notif-${Date.now()}`,
      title: 'Clinical Note Added',
      message: `Medical notes and prescription generated for ${patient?.fullName || 'Patient'}.`,
      type: 'prescription',
      time: 'Just now',
      read: false,
    };

    set((state) => ({
      medicalRecords: [newRecord, ...state.medicalRecords],
      notifications: [notification, ...state.notifications],
    }));
    get().persistState();
  },

  // --- PATIENT UPLOADED REPORTS & SCANS ---
  addUploadedReport: (reportData) => {
    const newReport = {
      id: `rep-${Date.now()}`,
      uploadedAt: new Date().toISOString().split('T')[0],
      ...reportData,
    };

    const patient = get().patients.find((p) => p.id === reportData.patientId);
    const notification = {
      id: `notif-${Date.now()}`,
      title: 'Medical Report Uploaded',
      message: `${reportData.patientName || patient?.fullName || 'Patient'} uploaded "${newReport.title || newReport.fileName}".`,
      type: 'prescription',
      time: 'Just now',
      read: false,
    };

    set((state) => ({
      uploadedReports: [newReport, ...state.uploadedReports],
      notifications: [notification, ...state.notifications],
    }));
    get().persistState();
    return newReport;
  },

  deleteUploadedReport: (reportId) => {
    set((state) => ({
      uploadedReports: state.uploadedReports.filter((r) => r.id !== reportId),
    }));
    get().persistState();
  },

  // --- BILLING / INVOICES ---
  toggleInvoicePaid: (invoiceId) => {
    set((state) => ({
      invoices: state.invoices.map((inv) => {
        if (inv.id === invoiceId) {
          const isCurrentlyPaid = inv.status === 'paid';
          return {
            ...inv,
            status: isCurrentlyPaid ? 'pending' : 'paid',
            paidAt: isCurrentlyPaid ? null : new Date().toISOString(),
          };
        }
        return inv;
      }),
    }));
    get().persistState();
  },

  payInvoice: (invoiceId, paymentMethod = 'Online/UPI') => {
    const target = get().invoices.find((inv) => inv.id === invoiceId);
    if (!target) return;

    const notification = {
      id: `notif-${Date.now()}`,
      title: 'Payment Received',
      message: `Invoice ${target.invoiceNumber} (${formatINR(target.amount, { decimals: true })}) was paid via ${paymentMethod}.`,
      type: 'billing',
      time: 'Just now',
      read: false,
    };

    set((state) => ({
      invoices: state.invoices.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              status: 'paid',
              paymentMethod,
              paidAt: new Date().toISOString(),
            }
          : inv
      ),
      notifications: [notification, ...state.notifications],
    }));
    get().persistState();
  },

  // --- NOTIFICATIONS ---
  markAllNotificationsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    }));
    get().persistState();
  },

  markNotificationRead: (id) => {
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
    get().persistState();
  },

  // Reset to default sample clinic data
  resetDemoData: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({
      doctors: INITIAL_DOCTORS,
      patients: INITIAL_PATIENTS,
      appointments: INITIAL_APPOINTMENTS,
      medicalRecords: INITIAL_RECORDS,
      invoices: INITIAL_INVOICES,
      notifications: INITIAL_NOTIFICATIONS,
      uploadedReports: [],
    });
  },
}));
