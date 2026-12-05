import os
import re
import json
import sqlite3
import hashlib
import hmac
import uuid
from typing import Optional, Dict, Any, List

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(CURRENT_DIR)
DATA_DIR = os.path.join(BACKEND_DIR, 'data')
os.makedirs(DATA_DIR, exist_ok=True)
DB_PATH = os.path.join(DATA_DIR, 'pulsecare.db')

# Official 28 States + 8 Union Territories of India (36 total)
INDIAN_STATES_AND_UTS = {
    'andhra pradesh': 'Andhra Pradesh',
    'arunachal pradesh': 'Arunachal Pradesh',
    'assam': 'Assam',
    'bihar': 'Bihar',
    'chhattisgarh': 'Chhattisgarh',
    'goa': 'Goa',
    'gujarat': 'Gujarat',
    'haryana': 'Haryana',
    'himachal pradesh': 'Himachal Pradesh',
    'jharkhand': 'Jharkhand',
    'karnataka': 'Karnataka',
    'kerala': 'Kerala',
    'madhya pradesh': 'Madhya Pradesh',
    'maharashtra': 'Maharashtra',
    'manipur': 'Manipur',
    'meghalaya': 'Meghalaya',
    'mizoram': 'Mizoram',
    'nagaland': 'Nagaland',
    'odisha': 'Odisha',
    'punjab': 'Punjab',
    'rajasthan': 'Rajasthan',
    'sikkim': 'Sikkim',
    'tamil nadu': 'Tamil Nadu',
    'telangana': 'Telangana',
    'tripura': 'Tripura',
    'uttar pradesh': 'Uttar Pradesh',
    'uttarakhand': 'Uttarakhand',
    'west bengal': 'West Bengal',
    'andaman and nicobar islands': 'Andaman and Nicobar Islands',
    'chandigarh': 'Chandigarh',
    'dadra and nagar haveli and daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
    'delhi': 'Delhi',
    'jammu and kashmir': 'Jammu and Kashmir',
    'ladakh': 'Ladakh',
    'lakshadweep': 'Lakshadweep',
    'puducherry': 'Puducherry',
}

ALLOWED_ROLES = ('doctor', 'patient', 'hospital', 'admin')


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


def _migrate_users_role_constraint(conn: sqlite3.Connection) -> None:
    """Safely upgrade legacy users table CHECK(role IN ('doctor', 'patient')) to include hospital/admin."""
    cursor = conn.cursor()
    cursor.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'")
    row = cursor.fetchone()
    if not row or not row['sql']:
        return
    table_sql = row['sql'].lower()
    if "'hospital'" in table_sql:
        return

    cursor.execute('PRAGMA foreign_keys = OFF;')
    cursor.execute('''
        CREATE TABLE users_migrated (
            id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE,
            phone TEXT UNIQUE,
            dial_code TEXT DEFAULT '+91',
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('doctor', 'patient', 'hospital', 'admin')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    ''')
    cursor.execute('''
        INSERT INTO users_migrated (id, full_name, email, phone, dial_code, password_hash, role, created_at, updated_at)
        SELECT id, full_name, email, phone, dial_code, password_hash, role, created_at, updated_at FROM users;
    ''')
    cursor.execute('DROP TABLE users;')
    cursor.execute('ALTER TABLE users_migrated RENAME TO users;')
    conn.commit()
    cursor.execute('PRAGMA foreign_keys = ON;')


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
            role TEXT NOT NULL CHECK(role IN ('doctor', 'patient', 'hospital', 'admin')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    ''')
    conn.commit()

    _migrate_users_role_constraint(conn)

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

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS hospital_profiles (
            user_id TEXT PRIMARY KEY,
            hospital_name TEXT NOT NULL,
            address_name TEXT NOT NULL,
            city TEXT NOT NULL,
            state TEXT NOT NULL,
            pin_code TEXT NOT NULL,
            country TEXT NOT NULL DEFAULT 'India',
            trusted_auth_type TEXT NOT NULL,
            trusted_auth_id TEXT NOT NULL,
            authorized_signatory TEXT NOT NULL,
            signatory_designation TEXT DEFAULT 'Medical Superintendent',
            emergency_helpline TEXT,
            details_verified INTEGER NOT NULL DEFAULT 1,
            verification_status TEXT NOT NULL DEFAULT 'verified',
            verified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS hospital_operations_state (
            hospital_id TEXT PRIMARY KEY,
            state_json TEXT NOT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (hospital_id) REFERENCES users(id) ON DELETE CASCADE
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

    # Ensure demo verified Indian hospitals exist for immediate hospital portal testing
    demo_hospitals = [
        (
            'hosp-1',
            'Dr. Arvind Mehta (Medical Superintendent)',
            'admin@apollo-indraprastha.in',
            '9876543212',
            'Indraprastha PulseCare Multi-Specialty Hospital',
            'Sarita Vihar, Delhi-Mathura Road, Block A',
            'New Delhi',
            'Delhi',
            '110076',
            'NABH',
            'NABH-H-2024-1194',
            'Dr. Arvind Mehta',
            'Medical Superintendent',
            '+91 11 2692 5858',
        ),
        (
            'hosp-2',
            'Dr. Sneha Kulkarni (Chief Medical Director)',
            'admin@sahyadri-pulsecare.in',
            '9876543213',
            'Sahyadri PulseCare Medical Center',
            'Plot 30-C, Karve Road, Deccan Gymkhana',
            'Pune',
            'Maharashtra',
            '411004',
            'STATE_DMHO',
            'MH-DMHO-HOSP-89214',
            'Dr. Sneha Kulkarni',
            'Chief Medical Director',
            '+91 20 6721 5000',
        ),
        (
            'hosp-3',
            'Dr. Karthik Gowda (Hospital Administrator)',
            'admin@bengaluru-pulsecare.in',
            '9876543214',
            'Bengaluru Cardiac & Trauma Institute',
            '154/9, Bannerghatta Road, Opposite IIM-B',
            'Bengaluru',
            'Karnataka',
            '560076',
            'ABDM_HFR',
            'IN291000482190',
            'Dr. Karthik Gowda',
            'Hospital Administrator',
            '+91 80 4910 8888',
        ),
    ]
    hosp_pwd = hash_password('Hospital@123')
    for (
        h_id,
        h_signatory_full,
        h_email,
        h_phone,
        h_name,
        h_addr,
        h_city,
        h_state,
        h_pin,
        h_auth_type,
        h_auth_id,
        h_signatory,
        h_desig,
        h_helpline,
    ) in demo_hospitals:
        cursor.execute('SELECT id FROM users WHERE id = ?', (h_id,))
        if not cursor.fetchone():
            cursor.execute('''
                INSERT OR IGNORE INTO users (id, full_name, email, phone, dial_code, password_hash, role)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (h_id, h_signatory_full, h_email, h_phone, '+91', hosp_pwd, 'hospital'))
            cursor.execute('''
                INSERT OR IGNORE INTO hospital_profiles (
                    user_id, hospital_name, address_name, city, state, pin_code, country,
                    trusted_auth_type, trusted_auth_id, authorized_signatory, signatory_designation,
                    emergency_helpline, details_verified, verification_status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                h_id,
                h_name,
                h_addr,
                h_city,
                h_state,
                h_pin,
                'India',
                h_auth_type,
                h_auth_id,
                h_signatory,
                h_desig,
                h_helpline,
                1,
                'verified',
            ))
    conn.commit()

    conn.close()


init_db()


def _validate_hospital_profile(hosp_prof: Dict[str, Any], dial_code: str, clean_phone: Optional[str]) -> Dict[str, Any]:
    if not hosp_prof:
        raise ValueError('Hospital registration details are required')

    country = (hosp_prof.get('country') or 'India').strip()
    if country.lower() != 'india':
        raise ValueError('Hospital registration is restricted to the India region only')

    if dial_code != '+91':
        raise ValueError('Hospital phone verification must use India (+91) region code only')

    if clean_phone and not re.match(r'^[6-9][0-9]{9}$', clean_phone[-10:]):
        raise ValueError('Please enter a valid 10-digit Indian mobile number for hospital verification')

    hospital_name = (hosp_prof.get('hospital_name') or hosp_prof.get('hospitalName') or '').strip()
    address_name = (hosp_prof.get('address_name') or hosp_prof.get('addressName') or '').strip()
    city = (hosp_prof.get('city') or '').strip()
    raw_state = (hosp_prof.get('state') or '').strip()
    pin_code = (hosp_prof.get('pin_code') or hosp_prof.get('pinCode') or '').strip()
    trusted_auth_type = (hosp_prof.get('trusted_auth_type') or hosp_prof.get('trustedAuthType') or '').strip()
    trusted_auth_id = (hosp_prof.get('trusted_auth_id') or hosp_prof.get('trustedAuthId') or '').strip()
    authorized_signatory = (hosp_prof.get('authorized_signatory') or hosp_prof.get('authorizedSignatory') or '').strip()
    signatory_designation = (
        hosp_prof.get('signatory_designation') or hosp_prof.get('signatoryDesignation') or 'Medical Superintendent'
    ).strip()
    emergency_helpline = (hosp_prof.get('emergency_helpline') or hosp_prof.get('emergencyHelpline') or '').strip()
    details_verified = bool(hosp_prof.get('details_verified', hosp_prof.get('detailsVerified', False)))

    if len(hospital_name) < 3:
        raise ValueError('Hospital name must be at least 3 characters')
    if len(address_name) < 5:
        raise ValueError('Full hospital address name is required')
    if len(city) < 2:
        raise ValueError('City or district in India is required')

    canonical_state = INDIAN_STATES_AND_UTS.get(raw_state.lower())
    if not canonical_state:
        raise ValueError('State must be one of the 28 Indian States or 8 Union Territories')

    if not re.match(r'^[1-9][0-9]{5}$', pin_code):
        raise ValueError('Valid 6-digit Indian PIN code is required')

    if not trusted_auth_type:
        raise ValueError('Trusted authorization authority type is required')
    if not re.match(r'^[A-Za-z0-9/_-]{6,40}$', trusted_auth_id):
        raise ValueError('Trusted authorization / registration ID must be 6-40 valid characters')
    if len(authorized_signatory) < 2:
        raise ValueError('Authorized signatory name is required')
    if not details_verified:
        raise ValueError('Hospital details and trusted authorization must be verified before registration')

    return {
        'hospital_name': hospital_name,
        'address_name': address_name,
        'city': city,
        'state': canonical_state,
        'pin_code': pin_code,
        'country': 'India',
        'trusted_auth_type': trusted_auth_type,
        'trusted_auth_id': trusted_auth_id,
        'authorized_signatory': authorized_signatory,
        'signatory_designation': signatory_designation,
        'emergency_helpline': emergency_helpline or (f'+91 {clean_phone[-10:]}' if clean_phone else '+91 108'),
        'details_verified': 1,
        'verification_status': 'verified',
    }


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
    if role not in ('doctor', 'patient', 'hospital'):
        conn.close()
        raise ValueError('Role must be doctor, patient, or hospital')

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

    validated_hospital = None
    if role == 'hospital':
        try:
            validated_hospital = _validate_hospital_profile(
                data.get('hospital_profile') or {},
                dial_code=dial_code,
                clean_phone=clean_phone,
            )
        except ValueError:
            conn.close()
            raise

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
    elif role == 'hospital':
        cursor.execute('''
            INSERT INTO hospital_profiles (
                user_id, hospital_name, address_name, city, state, pin_code, country,
                trusted_auth_type, trusted_auth_id, authorized_signatory, signatory_designation,
                emergency_helpline, details_verified, verification_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            user_id,
            validated_hospital['hospital_name'],
            validated_hospital['address_name'],
            validated_hospital['city'],
            validated_hospital['state'],
            validated_hospital['pin_code'],
            validated_hospital['country'],
            validated_hospital['trusted_auth_type'],
            validated_hospital['trusted_auth_id'],
            validated_hospital['authorized_signatory'],
            validated_hospital['signatory_designation'],
            validated_hospital['emergency_helpline'],
            validated_hospital['details_verified'],
            validated_hospital['verification_status'],
        ))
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


def _format_hospital_row(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        'hospitalName': row['hospital_name'],
        'addressName': row['address_name'],
        'city': row['city'],
        'state': row['state'],
        'pinCode': row['pin_code'],
        'country': row['country'],
        'trustedAuthType': row['trusted_auth_type'],
        'trustedAuthId': row['trusted_auth_id'],
        'authorizedSignatory': row['authorized_signatory'],
        'signatoryDesignation': row['signatory_designation'],
        'emergencyHelpline': row['emergency_helpline'],
        'detailsVerified': bool(row['details_verified']),
        'verificationStatus': row['verification_status'],
        'verifiedAt': row['verified_at'],
    }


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
            'licenseNumber': p_row['license_number'] if p_row else None,
        } if p_row else None
        user['patientProfile'] = None
        user['hospitalProfile'] = None
    elif user['role'] == 'hospital':
        cursor.execute('SELECT * FROM hospital_profiles WHERE user_id = ?', (user_id,))
        h_row = cursor.fetchone()
        user['hospitalProfile'] = _format_hospital_row(h_row) if h_row else None
        user['doctorProfile'] = None
        user['patientProfile'] = None
    else:
        cursor.execute('SELECT * FROM patient_profiles WHERE user_id = ?', (user_id,))
        p_row = cursor.fetchone()
        user['patientProfile'] = {
            'age': p_row['age'] if p_row else 30,
            'gender': p_row['gender'] if p_row else 'Male',
            'medicalHistory': p_row['medical_history'] if p_row else 'None reported',
            'bloodGroup': p_row['blood_group'] if p_row else 'O+',
        } if p_row else None
        user['doctorProfile'] = None
        user['hospitalProfile'] = None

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


def list_registered_hospitals() -> List[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT hp.*, u.email, u.phone, u.dial_code, u.created_at
        FROM hospital_profiles hp
        JOIN users u ON u.id = hp.user_id
        ORDER BY hp.verified_at DESC
    ''')
    rows = cursor.fetchall()
    hospitals = []
    for r in rows:
        item = _format_hospital_row(r)
        item['id'] = r['user_id']
        item['email'] = r['email']
        item['phone'] = f"{r['dial_code'] or '+91'} {r['phone']}" if r['phone'] else None
        hospitals.append(item)
    conn.close()
    return hospitals


def get_hospital_operations_state(hospital_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT state_json, updated_at FROM hospital_operations_state WHERE hospital_id = ?', (hospital_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    try:
        return {
            'operations': json.loads(row['state_json']),
            'updatedAt': row['updated_at'],
        }
    except json.JSONDecodeError:
        return None


def save_hospital_operations_state(hospital_id: str, operations: Dict[str, Any]) -> Dict[str, Any]:
    conn = get_connection()
    cursor = conn.cursor()
    serialized = json.dumps(operations)
    cursor.execute('''
        INSERT INTO hospital_operations_state (hospital_id, state_json, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(hospital_id) DO UPDATE SET
            state_json = excluded.state_json,
            updated_at = CURRENT_TIMESTAMP
    ''', (hospital_id, serialized))
    conn.commit()
    conn.close()
    return {'saved': True, 'hospitalId': hospital_id}
