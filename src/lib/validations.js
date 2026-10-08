import { z } from 'zod';

export const appointmentSchema = z.object({
  patientId: z.string().min(1, 'Please select a patient'),
  doctorId: z.string().min(1, 'Please select a doctor'),
  appointmentDate: z.string().min(1, 'Appointment date is required'),
  appointmentTime: z.string().min(1, 'Appointment time is required'),
  reason: z.string().min(3, 'Reason must be at least 3 characters').max(200, 'Reason too long'),
  notes: z.string().max(500, 'Notes too long').optional().default(''),
});

export const patientSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  dob: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['Male', 'Female', 'Other'], {
    errorMap: () => ({ message: 'Please select a valid gender' }),
  }),
  phone: z.string().min(10, 'Valid 10-digit phone number is required'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  bloodGroup: z.string().min(1, 'Blood group is required'),
  allergies: z.string().optional().default('None'),
  emergencyContactName: z.string().min(2, 'Emergency contact name is required'),
  emergencyContactPhone: z.string().min(10, 'Emergency contact phone is required'),
  medicalHistory: z.string().optional().default(''),
});

export const prescriptionSchema = z.object({
  patientId: z.string().min(1, 'Please select a patient'),
  doctorId: z.string().min(1, 'Please select a doctor'),
  appointmentId: z.string().optional(),
  diagnosis: z.string().min(3, 'Diagnosis is required'),
  symptoms: z.string().min(3, 'Symptoms description is required'),
  bp: z.string().default('120/80'),
  heartRate: z.string().default('72 bpm'),
  temperature: z.string().default('98.6 °F'),
  spo2: z.string().default('99%'),
  medicines: z.string().min(2, 'Prescribed medicines or advice are required'),
  notes: z.string().optional().default(''),
});

export const invoiceSchema = z.object({
  patientId: z.string().min(1, 'Select a patient'),
  appointmentId: z.string().optional(),
  amount: z.number().positive('Amount must be greater than 0'),
  paymentMethod: z.enum(['Cash', 'Credit Card', 'Debit Card', 'Insurance', 'Online/UPI']),
  notes: z.string().optional(),
});

export const authSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  fullName: z.string().min(2, 'Full name is required').optional(),
  role: z.enum(['admin', 'doctor', 'patient']).default('patient'),
});
