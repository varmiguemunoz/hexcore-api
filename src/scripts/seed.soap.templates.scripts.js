import { prisma } from '../shared/infrastructure/database/prisma/prisma.client.js';
import { logger, safeError } from '../shared/infrastructure/logging/logger.js';

const scriptLogger = logger.child({ module: 'seed-soap-templates' });

const SOAP_TEMPLATES = [
  {
    key: 'initial_visit',
    name: 'Initial Visit',
    fields: {
      sections: {
        subjective: [
          { name: 'chiefComplaint', label: 'Chief Complaint', type: 'textarea', required: true },
          { name: 'mechanismOfInjury', label: 'Mechanism of Injury', type: 'textarea', required: false },
          { name: 'symptomOnset', label: 'Symptom Onset', type: 'text', required: false },
          { name: 'priorTreatment', label: 'Prior Treatment', type: 'textarea', required: false }
        ],
        objective: [
          { name: 'vitalSigns', label: 'Vital Signs', type: 'text', required: false },
          { name: 'rangeOfMotion', label: 'Range of Motion', type: 'textarea', required: false },
          { name: 'physicalExamFindings', label: 'Physical Exam Findings', type: 'textarea', required: false }
        ],
        assessment: [
          { name: 'diagnosis', label: 'Diagnosis', type: 'textarea', required: false },
          {
            name: 'injurySeverity',
            label: 'Injury Severity',
            type: 'select',
            options: ['mild', 'moderate', 'severe'],
            required: false
          }
        ],
        plan: [
          { name: 'treatmentPlan', label: 'Treatment Plan', type: 'textarea', required: false },
          { name: 'referrals', label: 'Referrals', type: 'textarea', required: false },
          { name: 'followUpIn', label: 'Follow-up In', type: 'text', required: false }
        ]
      },
      piFields: [
        { name: 'accidentDate', label: 'Date of Accident', type: 'date', required: false },
        { name: 'painScale', label: 'Pain Scale (1–10)', type: 'number', min: 1, max: 10, required: false },
        {
          name: 'bodyParts',
          label: 'Affected Body Parts',
          type: 'multiselect',
          required: false,
          options: [
            'cervical',
            'thoracic',
            'lumbar',
            'shoulder_left',
            'shoulder_right',
            'elbow_left',
            'elbow_right',
            'wrist_left',
            'wrist_right',
            'hip_left',
            'hip_right',
            'knee_left',
            'knee_right',
            'ankle_left',
            'ankle_right',
            'head',
            'ribs',
            'other'
          ]
        }
      ]
    }
  },
  {
    key: 'follow_up',
    name: 'Follow-Up Visit',
    fields: {
      sections: {
        subjective: [
          { name: 'progressSinceLastVisit', label: 'Progress Since Last Visit', type: 'textarea', required: false },
          { name: 'currentComplaints', label: 'Current Complaints', type: 'textarea', required: false },
          {
            name: 'symptomsChange',
            label: 'Symptoms Change',
            type: 'select',
            options: ['improved', 'unchanged', 'worsened'],
            required: false
          }
        ],
        objective: [
          { name: 'rangeOfMotion', label: 'Range of Motion', type: 'textarea', required: false },
          { name: 'functionalStatus', label: 'Functional Status', type: 'textarea', required: false }
        ],
        assessment: [
          { name: 'clinicalProgress', label: 'Clinical Progress', type: 'textarea', required: false },
          {
            name: 'workStatus',
            label: 'Work Status',
            type: 'select',
            options: ['full_duty', 'modified_duty', 'off_work'],
            required: false
          }
        ],
        plan: [
          { name: 'continuedTreatment', label: 'Continued Treatment', type: 'textarea', required: false },
          { name: 'modifiedPlan', label: 'Modified Plan', type: 'textarea', required: false },
          { name: 'followUpIn', label: 'Follow-up In', type: 'text', required: false }
        ]
      },
      piFields: [
        { name: 'accidentDate', label: 'Date of Accident', type: 'date', required: false },
        { name: 'painScale', label: 'Pain Scale (1–10)', type: 'number', min: 1, max: 10, required: false },
        {
          name: 'bodyParts',
          label: 'Affected Body Parts',
          type: 'multiselect',
          required: false,
          options: [
            'cervical',
            'thoracic',
            'lumbar',
            'shoulder_left',
            'shoulder_right',
            'elbow_left',
            'elbow_right',
            'wrist_left',
            'wrist_right',
            'hip_left',
            'hip_right',
            'knee_left',
            'knee_right',
            'ankle_left',
            'ankle_right',
            'head',
            'ribs',
            'other'
          ]
        }
      ]
    }
  },
  {
    key: 'discharge',
    name: 'Discharge Note',
    fields: {
      sections: {
        subjective: [
          { name: 'finalComplaints', label: 'Final Complaints', type: 'textarea', required: false },
          { name: 'overallProgress', label: 'Overall Progress', type: 'textarea', required: false }
        ],
        objective: [
          { name: 'finalExamFindings', label: 'Final Exam Findings', type: 'textarea', required: false },
          { name: 'functionalCapacity', label: 'Functional Capacity', type: 'textarea', required: false }
        ],
        assessment: [
          { name: 'finalDiagnosis', label: 'Final Diagnosis', type: 'textarea', required: false },
          {
            name: 'mmi',
            label: 'Maximum Medical Improvement (MMI)',
            type: 'select',
            options: ['reached', 'not_reached', 'pending'],
            required: false
          },
          { name: 'permanentImpairment', label: 'Permanent Impairment', type: 'textarea', required: false }
        ],
        plan: [
          {
            name: 'disposition',
            label: 'Disposition',
            type: 'select',
            options: ['discharged', 'referred_specialist', 'continued_care', 'other'],
            required: false
          },
          { name: 'dischargeInstructions', label: 'Discharge Instructions', type: 'textarea', required: false },
          { name: 'restrictions', label: 'Restrictions', type: 'textarea', required: false }
        ]
      },
      piFields: [
        { name: 'accidentDate', label: 'Date of Accident', type: 'date', required: false },
        { name: 'painScale', label: 'Pain Scale (1–10)', type: 'number', min: 1, max: 10, required: false },
        {
          name: 'bodyParts',
          label: 'Affected Body Parts',
          type: 'multiselect',
          required: false,
          options: [
            'cervical',
            'thoracic',
            'lumbar',
            'shoulder_left',
            'shoulder_right',
            'elbow_left',
            'elbow_right',
            'wrist_left',
            'wrist_right',
            'hip_left',
            'hip_right',
            'knee_left',
            'knee_right',
            'ankle_left',
            'ankle_right',
            'head',
            'ribs',
            'other'
          ]
        }
      ]
    }
  }
];

export async function seedSoapTemplates() {
  try {
    await prisma.$connect();

    for (const template of SOAP_TEMPLATES) {
      await prisma.soapTemplate.upsert({
        where: { key: template.key },
        update: { name: template.name, fields: template.fields },
        create: template
      });
    }

    scriptLogger.info('SOAP templates seed completed', {
      operation: 'startup.event',
      step: 'seed_soap_templates',
      totalTemplates: SOAP_TEMPLATES.length
    });

    return { success: true };
  } catch (error) {
    scriptLogger.error('SOAP templates seed failed', {
      operation: 'startup.event',
      step: 'seed_soap_templates',
      error: safeError(error)
    });
    return { success: false, message: error.message };
  }
}
