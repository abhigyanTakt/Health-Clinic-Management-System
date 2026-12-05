import os
import sqlite3
import hashlib
import hmac
import uuid
import time
from typing import Optional, Dict, Any, List

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(CURRENT_DIR)
DATA_DIR = os.path.join(BACKEND_DIR, 'data')
os.makedirs(DATA_DIR, exist_ok=True)
DB_PATH = os.path.join(DATA_DIR, 'pulsecare.db')

def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON;')
    return conn

def hash_password(password: str) -> str:
    salt = uuid.uuid4().hex
    pwd_hash = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), bytes.fromhex(salt), 100000).hex()
    return f'{salt}:{pwd_hash}'

def verify_password(password: str, stored_hash: str) -> bool:
    try:
        if not password or ':' not in stored_hash:
            return False
        salt, expected_hash = stored_hash.split(':', 1)
        calc_hash = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), bytes.fromhex(salt), 100000).hex()
        return hmac.compare_digest(calc_hash, expected_hash)
    except Exception:
        return False

def init_db():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE,
            phone TEXT UNIQUE,
            dial_code TEXT DEFAULT '+91',
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('doctor', 'patient')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS doctor_profiles (
            user_id TEXT PRIMARY KEY,
            specialization TEXT NOT NULL,
            clinic_name TEXT NOT NULL,
            years_experience INTEGER DEFAULT 1,
            license_number TEXT,
            bio TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS patient_profiles (
            user_id TEXT PRIMARY KEY,
            age INTEGER DEFAULT 30,
            gender TEXT DEFAULT 'Male',
            medical_history TEXT,
            blood_group TEXT,
            emergency_contact TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    ''')

    conn.commit()

    cursor.execute('SELECT COUNT(*) FROM users')
    count = cursor.fetchone()[0]
    if count == 0:
        doc_id = 'doc-1'
        doc_pwd = hash_password('Doctor@123')
        cursor.execute('''
            INSERT OR IGNORE INTO users (id, full_name, email, phone, dial_code, password_hash, role)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (doc_id, 'Dr. Sarah Lin, MD', 'dr.sarah.lin@pulsecare.health', '9876543210', '+91', doc_pwd, 'doctor'))

        cursor.execute('''
            INSERT OR IGNORE INTO doctor_profiles (user_id, specialization, clinic_name, years_experience)
            VALUES (?, ?, ?, ?)
        ''', (doc_id, 'Cardiology & Preventive Medicine', 'PulseCare Metro Health Center', 8))

        pat_id = 'pat-1'
        pat_pwd = hash_password('Patient@123')
        cursor.execute('''
            INSERT OR IGNORE INTO users (id, full_name, email, phone, dial_code, password_hash, role)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (pat_id, 'Alexander Wright', 'alex.wright@example.com', '9876543211', '+91', pat_pwd, 'patient'))

        cursor.execute('''
            INSERT OR IGNORE INTO patient_profiles (user_id, age, gender, medical_history)
            VALUES (?, ?, ?, ?)
        ''', (pat_id, 38, 'Male', 'Mild essential hypertension; penicillin allergy.'))

        conn.commit()

    conn.close()

init_db()

def register_user(data: Dict[str, Any]) -> Dict[str, Any]:
    conn = get_connection()
    cursor = conn.cursor()

    full_name = data.get('full_name', '').strip()
    email = data.get('email', '').strip().lower() if data.get('email') else None
    phone = data.get('phone', '').strip() if data.get('phone') else None
    dial_code = data.get('dial_code', '+91').strip()
    password = (data.get('password') or '').strip()
    role = data.get('role', 'patient').strip().lower()

    if not full_name:
        conn.close()
        raise ValueError('Full name is required')
    if not email and not phone:
        conn.close()
        raise ValueError('Either email or phone number is required')
    if len(password) < 6:
        conn.close()
        raise ValueError('Password must be at least 6 characters')
    if role not in ('doctor', 'patient'):
        conn.close()
        raise ValueError('Role must be doctor or patient')

    if email:
        cursor.execute('SELECT id, role FROM users WHERE email = ?', (email,))
        existing = cursor.fetchone()
        if existing:
            conn.close()
            raise ValueError(f'An account with email {email} already exists. Please sign in.')

    if phone:
        clean_phone = ''.join(filter(str.isdigit, phone))
        cursor.execute('SELECT id, role FROM users WHERE phone = ?', (clean_phone,))
        existing = cursor.fetchone()
        if existing:
            conn.close()
            raise ValueError(f'An account with phone number {phone} already exists. Please sign in.')
    else:
        clean_phone = None

    user_id = f'{role}-{uuid.uuid4().hex[:8]}'
    pwd_hash = hash_password(password)

    cursor.execute('''
        INSERT INTO users (id, full_name, email, phone, dial_code, password_hash, role)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (user_id, full_name, email, clean_phone, dial_code, pwd_hash, role))

    if role == 'doctor':
        doc_prof = data.get('doctor_profile') or {}
        spec = doc_prof.get('specialization', 'General Medicine')
        clinic = doc_prof.get('clinic_name', 'PulseCare Main Center')
        exp = int(doc_prof.get('years_experience', 5) or 5)
        license_num = doc_prof.get('license_number', f'MD-{uuid.uuid4().hex[:6].upper()}')
        cursor.execute('''
            INSERT INTO doctor_profiles (user_id, specialization, clinic_name, years_experience, license_number)
            VALUES (?, ?, ?, ?, ?)
        ''', (user_id, spec, clinic, exp, license_num))
    else:
        pat_prof = data.get('patient_profile') or {}
        age = int(pat_prof.get('age', 30) or 30)
        gender = pat_prof.get('gender', 'Male')
        history = pat_prof.get('medical_history', 'None reported')
        blood_group = pat_prof.get('blood_group', 'O+')
        cursor.execute('''
            INSERT INTO patient_profiles (user_id, age, gender, medical_history, blood_group)
            VALUES (?, ?, ?, ?, ?)
        ''', (user_id, age, gender, history, blood_group))

    conn.commit()
    conn.close()

    return get_user_by_id(user_id)

def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute('SELECT * FROM users WHERE id = ?', (user_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None

    user = dict(row)
    user.pop('password_hash', None)
    user['fullName'] = user['full_name']
    user['dialCode'] = user.get('dial_code', '+91')

    if user['role'] == 'doctor':
        cursor.execute('SELECT * FROM doctor_profiles WHERE user_id = ?', (user_id,))
        p_row = cursor.fetchone()
        user['doctorProfile'] = {
            'specialization': p_row['specialization'] if p_row else 'General Medicine',
            'clinicName': p_row['clinic_name'] if p_row else 'PulseCare Clinic',
            'yearsExperience': p_row['years_experience'] if p_row else 5,
            'licenseNumber': p_row['license_number'] if p_row else None
        } if p_row else None
        user['patientProfile'] = None
    else:
        cursor.execute('SELECT * FROM patient_profiles WHERE user_id = ?', (user_id,))
        p_row = cursor.fetchone()
        user['patientProfile'] = {
            'age': p_row['age'] if p_row else 30,
            'gender': p_row['gender'] if p_row else 'Male',
            'medicalHistory': p_row['medical_history'] if p_row else 'None reported',
            'bloodGroup': p_row['blood_group'] if p_row else 'O+'
        } if p_row else None
        user['doctorProfile'] = None

    conn.close()
    return user

def authenticate_user(identifier: str, password: Optional[str] = None, is_otp_verified: bool = False) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()

    ident = identifier.strip().lower()
    clean_ident = ''.join(filter(str.isdigit, ident))

    if '@' in ident:
        cursor.execute('SELECT * FROM users WHERE LOWER(email) = ?', (ident,))
    elif len(clean_ident) >= 5:
        cursor.execute('''
            SELECT * FROM users 
            WHERE phone = ? OR (length(?) >= 10 AND phone LIKE ?)
        ''', (clean_ident, clean_ident, f'%{clean_ident[-10:]}'))
    else:
        conn.close()
        return None
    
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None

    user_dict = dict(row)
    user_id = user_dict['id']
    stored_hash = user_dict.get('password_hash', '')

    conn.close()

    if is_otp_verified:
        return get_user_by_id(user_id)

    if password and verify_password(password, stored_hash):
        return get_user_by_id(user_id)

    return None

def list_all_users() -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT id, full_name, email, phone, dial_code, role, created_at FROM users ORDER BY created_at DESC')
    rows = cursor.fetchall()
    users = [dict(r) for r in rows]
    conn.close()
    return users
