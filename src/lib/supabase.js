import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if valid keys were provided and not placeholder defaults
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-project-id')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

// Initial pre-populated Health Clinic Demo Data for instantaneous testing
export const INITIAL_DOCTORS = [
  {
    id: 'doc-1',
    fullName: 'Dr. Sarah Lin, MD',
    specialization: 'Cardiologist',
    department: 'Cardiovascular Care',
    licenseNumber: 'MD-88349-NY',
    consultationFee: 1200,
    availableDays: ['Mon', 'Wed', 'Fri'],
    availableHours: '09:00 AM - 04:00 PM',
    rating: 4.9,
    reviewsCount: 142,
    avatarUrl: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=256',
    bio: 'Board-certified cardiologist specializing in preventive cardiology, heart rhythm monitoring, and non-invasive cardiovascular diagnostics.',
  },
  {
    id: 'doc-2',
    fullName: 'Dr. Marcus Vance, MD',
    specialization: 'Neurologist',
    department: 'Neurology & Brain Sciences',
    licenseNumber: 'MD-77218-CA',
    consultationFee: 1400,
    availableDays: ['Tue', 'Thu', 'Sat'],
    availableHours: '10:00 AM - 05:00 PM',
    rating: 4.8,
    reviewsCount: 98,
    avatarUrl: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=256',
    bio: 'Specialist in neurological disorders, migraine treatments, stroke prevention, and cognitive health optimization.',
  },
  {
    id: 'doc-3',
    fullName: 'Dr. Elena Rostova, MD',
    specialization: 'Pediatrician',
    department: 'Pediatrics & Adolescent Care',
    licenseNumber: 'MD-90412-TX',
    consultationFee: 950,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    availableHours: '08:30 AM - 03:30 PM',
    rating: 5.0,
    reviewsCount: 215,
    avatarUrl: 'https://images.unsplash.com/photo-1594824813581-2292f7b8f2d6?auto=format&fit=crop&q=80&w=256',
    bio: 'Dedicated pediatrician with over 12 years of experience guiding infant development, pediatric immunizations, and chronic childhood illnesses.',
  },
  {
    id: 'doc-4',
    fullName: 'Dr. David Chen, MD',
    specialization: 'Orthopedic Surgeon',
    department: 'Orthopedics & Sports Medicine',
    licenseNumber: 'MD-65239-IL',
    consultationFee: 1300,
    availableDays: ['Mon', 'Wed', 'Thu'],
    availableHours: '09:00 AM - 05:00 PM',
    rating: 4.9,
    reviewsCount: 167,
    avatarUrl: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=256',
    bio: 'Expert in sports injury rehabilitation, arthroscopic surgery, joint preservation, and spine mobility therapy.',
  },
];

export const INITIAL_PATIENTS = [
  {
    id: 'pat-1',
    fullName: 'Alexander Wright',
    dob: '1988-04-14',
    age: 38,
    gender: 'Male',
    phone: '+1 (555) 234-5678',
    email: 'alex.wright@example.com',
    bloodGroup: 'O+',
    allergies: ['Penicillin', 'Sulfa drugs'],
    emergencyContact: {
      name: 'Claire Wright',
      relationship: 'Spouse',
      phone: '+1 (555) 234-5679',
    },
    medicalHistory: 'Mild essential hypertension diagnosed 2021; seasonal allergic rhinitis.',
    registeredDate: '2025-01-15',
  },
  {
    id: 'pat-2',
    fullName: 'Sophia Martinez',
    dob: '1995-11-20',
    age: 30,
    gender: 'Female',
    phone: '+1 (555) 345-6789',
    email: 'sophia.m@example.com',
    bloodGroup: 'A+',
    allergies: ['Peanuts'],
    emergencyContact: {
      name: 'Carlos Martinez',
      relationship: 'Brother',
      phone: '+1 (555) 345-6780',
    },
    medicalHistory: 'Occasional vestibular migraine, managed with lifestyle modifications.',
    registeredDate: '2025-02-10',
  },
  {
    id: 'pat-3',
    fullName: 'Liam Johnson',
    dob: '2016-08-05',
    age: 10,
    gender: 'Male',
    phone: '+1 (555) 456-7890',
    email: 'h.johnson.parent@example.com',
    bloodGroup: 'B+',
    allergies: ['None known'],
    emergencyContact: {
      name: 'Hannah Johnson',
      relationship: 'Mother',
      phone: '+1 (555) 456-7890',
    },
    medicalHistory: 'Childhood asthma; up to date on all school vaccinations.',
    registeredDate: '2025-03-01',
  },
  {
    id: 'pat-4',
    fullName: 'Eleanor Vance',
    dob: '1962-02-19',
    age: 64,
    gender: 'Female',
    phone: '+1 (555) 567-8901',
    email: 'eleanor.v@example.com',
    bloodGroup: 'AB-',
    allergies: ['Aspirin', 'Iodine contrast'],
    emergencyContact: {
      name: 'Robert Vance',
      relationship: 'Son',
      phone: '+1 (555) 567-8909',
    },
    medicalHistory: 'Type 2 diabetes mellitus; Osteoarthritis bilateral knees.',
    registeredDate: '2025-01-20',
  },
];

export const INITIAL_APPOINTMENTS = [
  {
    id: 'apt-1',
    patientId: 'pat-1',
    doctorId: 'doc-1',
    appointmentDate: '2026-09-15',
    appointmentTime: '10:00 AM',
    status: 'confirmed',
    reason: 'Quarterly cardiovascular review & ambulatory BP telemetry followup',
    notes: 'Patient reported minor palpitations after heavy physical exertion.',
    createdAt: '2026-09-10T14:30:00Z',
  },
  {
    id: 'apt-2',
    patientId: 'pat-2',
    doctorId: 'doc-2',
    appointmentDate: '2026-09-15',
    appointmentTime: '11:30 AM',
    status: 'scheduled',
    reason: 'Recurrent migraine evaluation & neurological screening',
    notes: 'Aura symptoms reported with light sensitivity.',
    createdAt: '2026-09-11T09:15:00Z',
  },
  {
    id: 'apt-3',
    patientId: 'pat-3',
    doctorId: 'doc-3',
    appointmentDate: '2026-09-16',
    appointmentTime: '02:00 PM',
    status: 'scheduled',
    reason: 'Annual pediatric health checkup & booster immunization',
    notes: 'Growth percentiles tracking normal.',
    createdAt: '2026-09-12T11:00:00Z',
  },
  {
    id: 'apt-4',
    patientId: 'pat-4',
    doctorId: 'doc-4',
    appointmentDate: '2026-09-14',
    appointmentTime: '03:15 PM',
    status: 'completed',
    reason: 'Knee joint mobility assessment & ultrasound check',
    notes: 'Prescribed targeted physical therapy exercises and topical NSAID.',
    createdAt: '2026-09-08T16:20:00Z',
  },
];

export const INITIAL_RECORDS = [
  {
    id: 'rec-1',
    patientId: 'pat-4',
    doctorId: 'doc-4',
    appointmentId: 'apt-4',
    date: '2026-09-14',
    diagnosis: 'Bilateral Knee Osteoarthritis (Grade II)',
    symptoms: 'Morning stiffness lasting 25 mins, localized joint tenderness upon weight bearing.',
    vitals: {
      bp: '128/82 mmHg',
      heartRate: '74 bpm',
      temperature: '98.4 °F',
      spo2: '98%',
    },
    prescriptions: [
      { name: 'Diclofenac Gel 1%', dosage: 'Apply thin layer', frequency: 'Twice daily', duration: '14 days' },
      { name: 'Glucosamine Sulfate 500mg', dosage: '1 capsule', frequency: 'Once daily after breakfast', duration: '30 days' },
    ],
    notes: 'Avoid high-impact jumping; recommended low-impact stationary cycling and physical therapy.',
  },
];

export const INITIAL_INVOICES = [
  {
    id: 'inv-1',
    invoiceNumber: 'INV-2026-001',
    patientId: 'pat-4',
    appointmentId: 'apt-4',
    amount: 1300.00,
    status: 'paid',
    paymentMethod: 'Credit Card',
    dueDate: '2026-09-21',
    paidAt: '2026-09-14T16:00:00Z',
  },
  {
    id: 'inv-2',
    invoiceNumber: 'INV-2026-002',
    patientId: 'pat-1',
    appointmentId: 'apt-1',
    amount: 1200.00,
    status: 'pending',
    paymentMethod: 'Insurance',
    dueDate: '2026-09-22',
    paidAt: null,
  },
  {
    id: 'inv-3',
    invoiceNumber: 'INV-2026-003',
    patientId: 'pat-2',
    appointmentId: 'apt-2',
    amount: 1400.00,
    status: 'unpaid',
    paymentMethod: 'Online/UPI',
    dueDate: '2026-09-22',
    paidAt: null,
  },
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'New Appointment Booked',
    message: 'Alexander Wright scheduled a Cardiology consultation with Dr. Sarah Lin.',
    type: 'appointment',
    time: '10 minutes ago',
    read: false,
  },
  {
    id: 'notif-2',
    title: 'Medical Record Updated',
    message: 'Dr. David Chen published clinical notes for Eleanor Vance.',
    type: 'prescription',
    time: '2 hours ago',
    read: false,
  },
  {
    id: 'notif-3',
    title: 'Payment Received',
    message: 'Invoice INV-2026-001 (₹1,300.00) was marked paid via Credit Card.',
    type: 'billing',
    time: '1 day ago',
    read: true,
  },
];
