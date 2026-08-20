/**
 * Clinic wizard medical practice areas — fixed ids (must match FE `clinicMedicalPracticeAreasCatalog.js`).
 * Seed uses these on create; existing rows are matched by `code` only (id may differ until migrated).
 */
export const CLINIC_MEDICAL_PRACTICE_AREA_CATALOG = [
  { id: 1001, code: 'emergency_room_hospital', name: 'Emergency Room/Hospital', displayOrder: 0 },
  { id: 1002, code: 'primary_care_doctor', name: 'Primary Care Doctor', displayOrder: 1 },
  { id: 1003, code: 'physical_therapy', name: 'Physical Therapy', displayOrder: 2 },
  { id: 1004, code: 'chiropractic', name: 'Chiropractic', displayOrder: 3 },
  { id: 1005, code: 'orthopedic', name: 'Orthopedic', displayOrder: 4 },
  { id: 1006, code: 'orthopedic_spine_specialist', name: 'Orthopedic Spine Specialist', displayOrder: 5 },
  { id: 1007, code: 'pain_management', name: 'Pain Management', displayOrder: 6 },
  { id: 1008, code: 'neurology_neurosurgery', name: 'Neurology/Neurosurgery', displayOrder: 7 },
  { id: 1009, code: 'imaging_radiology', name: 'Imaging/Radiology (X-ray, CT, MRI)', displayOrder: 8 },
  { id: 1010, code: 'surgery', name: 'Surgery', displayOrder: 9 },
  { id: 1011, code: 'laboratory_tests', name: 'Laboratory Tests', displayOrder: 10 },
  { id: 1012, code: 'ent', name: 'ENT (Ears, Nose & Throat)', displayOrder: 11 },
  { id: 1013, code: 'optometrist_ophthalmologist', name: 'Optometrist/Ophthalmologist', displayOrder: 12 }
];
