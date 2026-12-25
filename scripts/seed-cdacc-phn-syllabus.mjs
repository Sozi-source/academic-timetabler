/**
 * Idempotent Seeder: Integrated Principles of Human Nutrition Syllabus (Trimmed)
 *
 * Replaces the active syllabus link for equivalence group 'principles of human nutrition'
 * (CHN 1201, CND 1104, DHN 1207, DND 1104) with the streamlined 61-hour syllabus
 * (0915 551 02 A | 27T / 34P / 61h, 14 topics), combining:
 *   - All initial Principles of Human Nutrition (KNEC 20.1.0) topics:
 *     Introduction to Nutrition, Macronutrients (Carbohydrates, Proteins, Lipids),
 *     Digestion of Specific Food Nutrients, Energy Metabolism/Balance, Water,
 *     Micronutrients (Vitamins, Minerals), Malnutrition, and Emerging Issues & Trends.
 *   - Selected foundational topics from Introduction to Nutrition and Dietetics (KNEC 11.1.0):
 *     Science of Nutrition (merged in 1.0), Orientation & Nutrition Care Team (2.0),
 *     Standards, Ethics & Code of Conduct (3.0), Principles of Dietetics / DRIs (4.0),
 *     and brief Nutrient Intake & Utilization factors (in 8.0).
 *   - Integrated Level 5/6 deficiency disorder details and nutrition care team roles.
 *
 * Explicitly excluded per department direction:
 *   - Socio-Cultural and Behavioural Perspectives in Nutrition
 *   - Nutrition in Disease Management (11.1.09 — covered in Diet Therapy I-III)
 *   - Principles of Diet Planning (11.1.08 — covered in Meal Planning, Management & Service)
 *   - Modern Nutritional Dietetic Practice (11.1.05 — overlaps with Emerging Issues)
 *   - Skills and Competences in Nutrition and Dietetics (11.1.03)
 *
 * Preserves KNEC 20.1.0 and 11.1.0 verbatim in syllabus_units for audit history.
 *
 * Run: node scripts/seed-cdacc-phn-syllabus.mjs
 */

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const ROOT = process.cwd();
const ENV_PATH = path.join(ROOT, '.env.local');

function readEnv(key) {
  if (process.env[key]) return process.env[key];
  if (!fs.existsSync(ENV_PATH)) return '';
  const text = fs.readFileSync(ENV_PATH, 'utf8');
  const m = text.match(new RegExp(`^${key}=(.*)$`, 'm'));
  return m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
}

const SOURCE_DOCUMENT =
  'Streamlined integration of KNEC Diploma in Nutrition & Dietetics 20.1.0 Principles of Human Nutrition (pp. 223-232), selected foundational topics from 11.1.0 Introduction to Nutrition and Dietetics (11.1.01, 11.1.02, 11.1.04, 11.1.06, brief 11.1.07), and Level 5/6 2025 Curriculum (0915 551 02 A / 0915 454 02 A). Excludes socio-cultural/behavioural perspectives, 11.1.03, 11.1.05, 11.1.08, and 11.1.09.';

const UNIT_DESCRIPTION =
  'This unit equips learners with foundational knowledge, skills, and professional attitudes in human nutrition and dietetics. It retains all core principles of human nutrition—macronutrients (carbohydrates, proteins, lipids), digestion, absorption, metabolism, excretion, energy balance, water, micronutrients (vitamins and minerals), malnutrition, and emerging issues—while integrating focused orientation topics from Introduction to Nutrition and Dietetics, including roles of the nutrition care team, professional standards, ethics and code of conduct, dietary reference intakes, and key factors affecting nutrient intake and utilization.';

const GENERAL_OBJECTIVES = [
  'Define foundational nutrition and dietetics terms, explain nutrition as a science, and describe the history, importance, and basic principles of human nutrition',
  'Describe the roles of nutritionists, dieticians, and the nutrition care team, together with career pathways in nutrition and dietetics',
  'Explain professional standards, ethics, code of conduct, and disciplinary accountability in nutrition and dietetics practice',
  'Describe key principles of dietetics and dietary reference intakes (RDA, RNI, AI, and UL)',
  'Describe the classification, food sources, functions, digestion, absorption, metabolism, and excretion of macronutrients (carbohydrates, proteins, and lipids)',
  'Evaluate energy values of foods, energy balance, and dietary energy requirements for individuals and groups',
  'Explain the functions, balance, recommended intake, and deficiency disorders of water in the human body',
  'Describe the classification, food sources, functions, recommended dietary allowances, absorption, metabolism, and deficiency disorders of micronutrients (vitamins and minerals)',
  'Explain the types, causes, conceptual framework, and clinical deficiency conditions of malnutrition',
  'Identify national and global emerging issues and trends in human nutrition and strategies for addressing associated challenges',
];

const SUGGESTED_RESOURCES = [
  'Flip charts',
  'Whiteboard marker',
  'Assorted Food models (5; ratio 1:5)',
  'Food samples (5; ratio 1:5)',
  'White board (1; ratio 1:25)',
  'Laptop (1; ratio 1:25)',
  'Projector (1; ratio 1:25)',
  'Storage containers (5; ratio 1:5)',
  'PPE: Dust coat (25; ratio 1:1)',
  'PPE: Closed shoes (25; ratio 1:1)',
  'PPE: Gloves (25; ratio 1:1)',
  'Food composition tables',
  'Food commodities',
  'Training manuals',
  'Reference manuals',
  'Textbooks',
  'Handouts',
  'Journals and relevant articles related to nutrition and dietetics',
  'Internet',
  'Resource persons',
  'Kenya National Clinical Nutrition and Dietetic Reference Manual',
  'UNICEF Food-Based Dietary Guidelines',
  'Integrated Management of Acute Malnutrition (IMAM) Guideline',
  'Professional code of conduct and ethics guidelines for nutritionists and dieticians',
];

const SUGGESTED_ACTIVITIES = [
  'Lecture and direct instruction',
  'Class and group discussions',
  'Demonstrations',
  'Practical sessions and exercises',
  'Case studies',
  'Role play',
  'Presentations',
  'Researching',
];

const SUGGESTED_EVALUATION_METHODS = [
  'Written tests',
  'Oral tests',
  'Practical assessment and observation',
  'Continuous assessments',
  'Assignments',
  'Presentations',
  'Question and answer',
  'Written examination',
];

const SUB_MODULES = [
  {
    sequence: 1,
    code: '1.0',
    title: 'Introduction to Nutrition and Dietetics',
    theory_hours: 3,
    practical_hours: 3,
    total_hours: 6,
    competence:
      'Define foundational nutrition and dietetics terms, classify foods, explain nutrition as a science, and trace historical and current trends in the field.',
    theory_objectives: [
      'Define basic terms used in human nutrition and dietetics (food, diet, nutrition, human nutrition, nutrients, macronutrients, micronutrients, balanced diet, malnutrition, dietetics, nutrition status, nutritionist, dietician)',
      'Describe the classification of foods',
      'Explain nutrition as a science and discuss basic principles of human nutrition',
      'Discuss the history, current trends, and importance of studying nutrition and dietetics',
      'Explain professional requirements and classification of nutritionists and dieticians',
    ],
    theory_content: [
      {
        code: '1.1',
        heading: 'Basic nutritional concepts and definition of terms',
        details: [
          'Food',
          'Diet',
          'Nutrition and human nutrition',
          'Nutrients',
          'Macronutrients',
          'Micronutrients',
          'Balanced diet',
          'Malnutrition',
          'Dietetics',
          'Nutrition status',
          'Nutritionist',
          'Dietician',
        ],
      },
      { code: '1.2', heading: 'Classification of foods', details: [] },
      {
        code: '1.3',
        heading: 'Nutrition as a science and basic principles of human nutrition',
        details: [],
      },
      {
        code: '1.4',
        heading: 'History, current trends, and importance of nutrition and dietetics',
        details: [],
      },
      {
        code: '1.5',
        heading: 'Professional requirements and classification of nutritionists and dieticians',
        details: [],
      },
    ],
    practical_objectives: [
      'Classify different food components into appropriate food groups',
      'Outline professional requirements for nutritionists and dieticians',
    ],
    practical_content: [
      { code: '1.1P', heading: 'Classification of foods', details: [] },
      {
        code: '1.2P',
        heading: 'Professional requirements for nutritionists and dieticians',
        details: [],
      },
    ],
    summary_content_items: [
      'Meaning of terms (food, diet, nutrition, nutrients, macronutrients, micronutrients, balanced diet, malnutrition, dietetics, nutrition status, nutritionist, dietician)',
      'Classification of foods',
      'Nutrition as a science and basic principles of human nutrition',
      'Historical and current trends and importance of studying nutrition',
      'Professional requirements and classification of nutritionists and dieticians',
    ],
  },
  {
    sequence: 2,
    code: '2.0',
    title: 'Orientation to the Field and Roles of the Nutrition Care Team',
    theory_hours: 2,
    practical_hours: 3,
    total_hours: 5,
    competence:
      'Describe the roles of nutritionists, dieticians, and the multidisciplinary nutrition care team, and outline career pathways in nutrition and dietetics.',
    theory_objectives: [
      'Discuss the roles and responsibilities of nutritionists and dieticians',
      'Outline the roles of members of the nutrition care team and interaction with other health professionals',
      'Describe career pathways and opportunities in nutrition and dietetics',
    ],
    theory_content: [
      { code: '2.1', heading: 'Roles and responsibilities of nutritionists', details: [] },
      { code: '2.2', heading: 'Roles and responsibilities of dieticians', details: [] },
      {
        code: '2.3',
        heading: 'Roles of the nutrition care team and interaction with other health professionals',
        details: ['Nutritionist', 'Dietician', 'Pharmacist', 'Nurse'],
      },
      {
        code: '2.4',
        heading: 'Career pathways and opportunities in nutrition and dietetics',
        details: [],
      },
    ],
    practical_objectives: [
      'Demonstrate the roles and responsibilities of nutritionists and dieticians within the care team',
    ],
    practical_content: [
      {
        code: '2.1P',
        heading: 'Carrying out roles and responsibilities of nutritionists and dieticians',
        details: [],
      },
    ],
    summary_content_items: [
      'Roles and responsibilities of nutritionists and dieticians',
      'Roles of the nutrition care team and interaction with other health professionals',
      'Career pathways and opportunities in nutrition and dietetics',
    ],
  },
  {
    sequence: 3,
    code: '3.0',
    title: 'Standards, Ethics, and Code of Conduct in Nutrition and Dietetics',
    theory_hours: 2,
    practical_hours: 2,
    total_hours: 4,
    competence:
      'Apply professional standards, ethical principles, and the code of conduct governing nutrition and dietetics practice.',
    theory_objectives: [
      'Explain professional standards in nutrition and dietetics',
      'Explain ethics and the code of conduct in nutrition and dietetics practice',
      'State disciplinary actions for unethical behaviour and breaches of the code of conduct',
    ],
    theory_content: [
      { code: '3.1', heading: 'Standards in the nutrition and dietetics profession', details: [] },
      {
        code: '3.2',
        heading: 'Ethics and code of conduct in nutrition and dietetics practice',
        details: [
          'Core ethical principles',
          'Confidentiality and informed consent',
          'Professional integrity and accountability',
          'Scope of practice and evidence-based care',
        ],
      },
      {
        code: '3.3',
        heading: 'Disciplinary action for unethical behaviour in nutrition and dietetics',
        details: [],
      },
    ],
    practical_objectives: [
      'Identify ethical issues and code of conduct requirements in nutrition and dietetics scenarios',
      'Uphold professional standards and the code of conduct in practice',
    ],
    practical_content: [
      {
        code: '3.1P',
        heading: 'Identifying ethics and code of conduct requirements in nutrition and dietetics',
        details: [],
      },
      {
        code: '3.2P',
        heading: 'Upholding professional standards and code of conduct',
        details: [],
      },
    ],
    summary_content_items: [
      'Standards in the nutrition and dietetics profession',
      'Ethics and code of conduct in nutrition and dietetics practice',
      'Disciplinary action for unethical behaviour in nutrition and dietetics',
    ],
  },
  {
    sequence: 4,
    code: '4.0',
    title: 'Principles of Dietetics and Dietary Reference Intakes',
    theory_hours: 2,
    practical_hours: 2,
    total_hours: 4,
    competence:
      'Interpret and apply basic principles of dietetics and standard dietary reference intakes.',
    theory_objectives: [
      'Explain key terms used in dietetics',
      'Describe Recommended Dietary Allowances (RDA)',
      'Explain Recommended Nutrient Intakes (RNI)',
      'Outline Adequate Intakes (AI)',
      'Explain Tolerable Upper Intake Levels (UL)',
    ],
    theory_content: [
      { code: '4.1', heading: 'Meaning of terms', details: [] },
      { code: '4.2', heading: 'Recommended Dietary Allowances (RDA)', details: [] },
      { code: '4.3', heading: 'Recommended Nutrient Intakes (RNI)', details: [] },
      { code: '4.4', heading: 'Adequate Intakes (AI)', details: [] },
      { code: '4.5', heading: 'Tolerable Upper Intake Levels (UL)', details: [] },
    ],
    practical_objectives: ['Apply principles of dietetics and dietary reference intakes'],
    practical_content: [
      { code: '4.1P', heading: 'Applying principles of dietetics', details: [] },
    ],
    summary_content_items: [
      'Meaning of terms',
      'Recommended Dietary Allowances (RDA)',
      'Recommended Nutrient Intakes (RNI)',
      'Adequate Intakes (AI)',
      'Tolerable Upper Intake Levels (UL)',
    ],
  },
  {
    sequence: 5,
    code: '5.0',
    title: 'Macronutrients: Carbohydrates',
    theory_hours: 2,
    practical_hours: 2,
    total_hours: 4,
    competence:
      'Classify carbohydrates, identify their organic food sources, and explain the functions of carbohydrates and dietary fibre in the human body.',
    theory_objectives: [
      'Classify carbohydrates',
      'Identify organic food sources of carbohydrates',
      'Discuss functions of carbohydrates in the human body',
      'Explain the functions of dietary fibre',
    ],
    theory_content: [
      { code: '5.1', heading: 'Classification of carbohydrates', details: [] },
      { code: '5.2', heading: 'Food sources of carbohydrates', details: [] },
      { code: '5.3', heading: 'Functions of carbohydrates in the body', details: [] },
      { code: '5.4', heading: 'Dietary fibre', details: [] },
    ],
    practical_objectives: [
      'Identify food sources of carbohydrates',
      'Classify carbohydrate-rich foods using food-based dietary guidelines',
    ],
    practical_content: [
      { code: '5.1P', heading: 'Classification of carbohydrates', details: [] },
    ],
    summary_content_items: [
      'Classification of carbohydrates',
      'Sources of carbohydrates',
      'Functions of carbohydrates in the body',
      'Dietary fibre',
    ],
  },
  {
    sequence: 6,
    code: '6.0',
    title: 'Macronutrients: Proteins',
    theory_hours: 2,
    practical_hours: 2,
    total_hours: 4,
    competence:
      'Identify food sources of proteins, classify amino acids and proteins, and compare protein quality across food sources.',
    theory_objectives: [
      'Explain meaning of terms related to proteins',
      'Explain the classification of proteins and essential amino acids',
      'Describe the structure of proteins',
      'Describe food sources of proteins',
      'Describe functions of proteins in the body',
      'Explain protein quality assessment',
    ],
    theory_content: [
      { code: '6.1', heading: 'Meaning of terms', details: [] },
      {
        code: '6.2',
        heading: 'Classification of proteins',
        details: ['Building blocks (amino acids)', 'Essential amino acids'],
      },
      { code: '6.3', heading: 'Structure of proteins', details: [] },
      { code: '6.4', heading: 'Sources of proteins', details: [] },
      { code: '6.5', heading: 'Functions of proteins', details: [] },
      {
        code: '6.6',
        heading: 'Protein quality assessment',
        details: [
          'Biological value',
          'Protein utilization level',
          'Content of essential amino acids',
        ],
      },
    ],
    practical_objectives: [
      'Classify amino acids',
      'Assess the quality of proteins from different food sources',
    ],
    practical_content: [
      { code: '6.1P', heading: 'Classification of amino acids', details: [] },
      { code: '6.2P', heading: 'Protein quality assessment', details: [] },
    ],
    summary_content_items: [
      'Meaning of terms',
      'Classification of proteins (building blocks, essential amino acids)',
      'Structure of proteins',
      'Sources of proteins',
      'Functions of proteins',
      'Quality of proteins and protein quality assessment',
    ],
  },
  {
    sequence: 7,
    code: '7.0',
    title: 'Macronutrients: Lipids',
    theory_hours: 2,
    practical_hours: 2,
    total_hours: 4,
    competence:
      'Distinguish types and classifications of lipids, explain their functions in the body, and describe lipid hydrolysis.',
    theory_objectives: [
      'Explain meaning of terms related to lipids',
      'Describe types of lipids',
      'Explain the classification of lipids',
      'Describe the functions of lipids in the body',
      'Describe lipid hydrolysis',
    ],
    theory_content: [
      { code: '7.1', heading: 'Meaning of terms', details: [] },
      { code: '7.2', heading: 'Types of lipids', details: [] },
      { code: '7.3', heading: 'Classification of lipids', details: [] },
      { code: '7.4', heading: 'Functions of lipids in the body', details: [] },
      { code: '7.5', heading: 'Lipid hydrolysis', details: [] },
    ],
    practical_objectives: [
      'Classify lipids',
      'Identify lipid spoilage and hydrolysis products',
    ],
    practical_content: [
      { code: '7.1P', heading: 'Classification of lipids', details: [] },
      { code: '7.2P', heading: 'Lipid hydrolysis products', details: [] },
    ],
    summary_content_items: [
      'Meaning of terms',
      'Types of lipids',
      'Classification of lipids',
      'Functions of lipids in the body',
      'Lipid hydrolysis',
    ],
  },
  {
    sequence: 8,
    code: '8.0',
    title: 'Digestion, Absorption, Metabolism, and Excretion of Nutrients',
    theory_hours: 3,
    practical_hours: 3,
    total_hours: 6,
    competence:
      'Describe the digestion, absorption, metabolism, and excretion of macronutrients and outline key factors influencing nutrient intake, availability, and utilization.',
    theory_objectives: [
      'Explain the digestion of carbohydrates',
      'Explain the digestion of proteins',
      'Explain the digestion of fats and oils',
      'Describe absorption, metabolism, and excretion of nutrients',
      'Outline factors influencing nutrient intake, availability, and utilization',
    ],
    theory_content: [
      { code: '8.1', heading: 'Digestion of carbohydrates', details: [] },
      { code: '8.2', heading: 'Digestion of proteins', details: [] },
      { code: '8.3', heading: 'Digestion of fats and oils', details: [] },
      {
        code: '8.4',
        heading: 'Absorption, metabolism, and excretion of nutrients',
        details: [],
      },
      {
        code: '8.5',
        heading: 'Factors influencing nutrient intake, availability, and utilization',
        details: [
          'Factors influencing nutrient intake',
          'Factors influencing nutrient availability',
          'Factors affecting nutrient utilization',
        ],
      },
    ],
    practical_objectives: [
      'Explain the stages of digestion of carbohydrates, proteins, and fats/oils',
      'Identify factors influencing nutrient intake and utilization',
    ],
    practical_content: [
      { code: '8.1P', heading: 'Digestion of carbohydrates, proteins, and fats/oils', details: [] },
      {
        code: '8.2P',
        heading: 'Identifying factors influencing nutrient intake and utilization',
        details: [],
      },
    ],
    summary_content_items: [
      'Digestion of carbohydrates, proteins, and fats/oils',
      'Absorption, metabolism, and excretion of nutrients',
      'Factors influencing nutrient intake, availability, and utilization',
    ],
  },
  {
    sequence: 9,
    code: '9.0',
    title: 'Energy Metabolism and Balance',
    theory_hours: 2,
    practical_hours: 2,
    total_hours: 4,
    competence:
      'Evaluate energy values of foods and nutrients, explain energy balance, and calculate dietary energy requirements for individuals and groups.',
    theory_objectives: [
      'Explain terms used in energy metabolism and balance',
      'Identify energy values of various foods and food nutrients',
      'Explain energy balance',
      'Calculate dietary energy requirements of individuals and/or groups',
    ],
    theory_content: [
      { code: '9.1', heading: 'Meaning of terms', details: [] },
      { code: '9.2', heading: 'Energy values of various foods and food nutrients', details: [] },
      { code: '9.3', heading: 'Energy balance', details: [] },
      {
        code: '9.4',
        heading: 'Calculation of dietary requirements of individuals and/or groups',
        details: [],
      },
    ],
    practical_objectives: [
      'Determine energy values of various foods and diets',
      'Calculate dietary energy requirements for individuals and/or groups',
    ],
    practical_content: [
      { code: '9.1P', heading: 'Determining energy values of various foods and diets', details: [] },
      {
        code: '9.2P',
        heading: 'Calculating dietary energy requirements for individuals and/or groups',
        details: [],
      },
    ],
    summary_content_items: [
      'Meaning of terms',
      'Energy values of various foods and food nutrients',
      'Energy balance',
      'Calculation of dietary requirements of individuals and/or groups',
    ],
  },
  {
    sequence: 10,
    code: '10.0',
    title: 'Water',
    theory_hours: 1,
    practical_hours: 2,
    total_hours: 3,
    competence:
      'Explain the physiological roles of water, assess water balance, and advise on recommended water intake and deficiency disorders.',
    theory_objectives: [
      'Explain the functions of water in the body',
      'Describe water uptake and losses from the body (water balance)',
      'Determine recommended daily allowance for water',
      'Describe water deficiency disorders',
    ],
    theory_content: [
      { code: '10.1', heading: 'Functions of water in the body', details: [] },
      { code: '10.2', heading: 'Water uptake and loss (water balance)', details: [] },
      { code: '10.3', heading: 'Recommended daily allowance for water', details: [] },
      { code: '10.4', heading: 'Water deficiency disorders', details: [] },
    ],
    practical_objectives: ['Determine water balance'],
    practical_content: [
      { code: '10.1P', heading: 'Determining water balance', details: [] },
    ],
    summary_content_items: [
      'Functions of water in the body',
      'Water uptake and loss (water balance)',
      'Recommended daily allowance for water',
      'Water deficiency disorders',
    ],
  },
  {
    sequence: 11,
    code: '11.0',
    title: 'Micronutrients: Vitamins',
    theory_hours: 2,
    practical_hours: 4,
    total_hours: 6,
    competence:
      'Classify water-soluble and fat-soluble vitamins, identify their food sources, explain their functions, RDAs, metabolism, and deficiency disorders.',
    theory_objectives: [
      'Explain terms related to vitamins',
      'Classify vitamins into water-soluble and fat-soluble vitamins',
      'Identify food sources and functions of vitamins',
      'Describe absorption, metabolism, and assimilation of vitamins',
      'State recommended dietary allowances (RDA) for vitamins',
      'Describe vitamin deficiency disorders (beriberi, pellagra, scurvy, vitamin A and vitamin D deficiencies)',
    ],
    theory_content: [
      { code: '11.1', heading: 'Meaning of terms', details: [] },
      {
        code: '11.2',
        heading: 'Classification of vitamins',
        details: ['Water-soluble vitamins', 'Fat-soluble vitamins'],
      },
      { code: '11.3', heading: 'Food sources and functions of vitamins', details: [] },
      { code: '11.4', heading: 'Absorption, metabolism, and assimilation', details: [] },
      { code: '11.5', heading: 'Recommended dietary allowances (RDA)', details: [] },
      {
        code: '11.6',
        heading: 'Vitamin deficiencies',
        details: [
          'Beriberi',
          'Pellagra',
          'Scurvy',
          'Vitamin A deficiencies',
          'Vitamin D deficiencies',
        ],
      },
    ],
    practical_objectives: [
      'Classify food samples by water-soluble and fat-soluble vitamin groups',
      'Identify clinical signs and food sources for preventing vitamin deficiency disorders',
    ],
    practical_content: [
      { code: '11.1P', heading: 'Identifying food sources of vitamins', details: [] },
    ],
    summary_content_items: [
      'Meaning of terms',
      'Classification of vitamins (water-soluble and fat-soluble)',
      'Food sources and functions of vitamins',
      'Absorption, metabolism, and assimilation',
      'Recommended dietary allowances (RDA)',
      'Deficiency disorders (beriberi, pellagra, scurvy, vitamin A and vitamin D deficiencies)',
    ],
  },
  {
    sequence: 12,
    code: '12.0',
    title: 'Micronutrients: Minerals',
    theory_hours: 2,
    practical_hours: 4,
    total_hours: 6,
    competence:
      'Classify macro-minerals and micro-minerals, identify their food sources, explain their functions, RDAs, metabolism, and deficiency disorders.',
    theory_objectives: [
      'Explain terms related to minerals',
      'Describe macro-minerals and micro-minerals (sources, RDA, absorption, metabolism, assimilation, functions, and deficiency)',
      'Describe common mineral deficiency disorders (anaemia, goitre)',
    ],
    theory_content: [
      { code: '12.1', heading: 'Meaning of terms', details: [] },
      {
        code: '12.2',
        heading: 'Macro-minerals',
        details: [
          'Food sources and functions',
          'Recommended dietary allowances (RDA)',
          'Absorption, metabolism, and assimilation',
          'Deficiency overview',
        ],
      },
      {
        code: '12.3',
        heading: 'Micro-minerals',
        details: [
          'Food sources and functions',
          'Recommended dietary allowances (RDA)',
          'Absorption, metabolism, and assimilation',
          'Deficiency disorders (anaemia, goitre)',
        ],
      },
    ],
    practical_objectives: [
      'Identify food sources of macro-minerals and micro-minerals',
      'Identify key clinical signs and causes of common mineral deficiency disorders',
    ],
    practical_content: [
      { code: '12.1P', heading: 'Identifying food sources of macro- and micro-minerals', details: [] },
    ],
    summary_content_items: [
      'Meaning of terms',
      'Classification of minerals (macro-minerals and micro-minerals)',
      'Food sources and functions of minerals',
      'Recommended dietary allowances (RDA)',
      'Absorption, metabolism, and assimilation',
      'Deficiency disorders (anaemia, goitre)',
    ],
  },
  {
    sequence: 13,
    code: '13.0',
    title: 'Malnutrition and Deficiency Disorders',
    theory_hours: 1,
    practical_hours: 2,
    total_hours: 3,
    competence:
      'Describe types, causes, and the conceptual framework of malnutrition, and identify clinical features of macronutrient and micronutrient deficiency disorders.',
    theory_objectives: [
      'Explain terms related to malnutrition',
      'Describe types of malnutrition, including macronutrient and micronutrient deficiency disorders',
      'Determine causes and explain the conceptual framework of malnutrition',
    ],
    theory_content: [
      { code: '13.1', heading: 'Meaning of terms', details: [] },
      {
        code: '13.2',
        heading: 'Types of malnutrition and deficiency disorders',
        details: [
          'Macronutrient deficiencies (marasmus, kwashiorkor, marasmic kwashiorkor)',
          'Micronutrient deficiencies (anaemia, goitre, beriberi, pellagra, scurvy, vitamin A and vitamin D deficiencies)',
        ],
      },
      { code: '13.3', heading: 'Causes of malnutrition', details: [] },
      { code: '13.4', heading: 'Conceptual framework of malnutrition', details: [] },
    ],
    practical_objectives: [
      'Identify types and clinical features of malnutrition and deficiency conditions',
      'Identify causes of malnutrition using the conceptual framework',
    ],
    practical_content: [
      { code: '13.1P', heading: 'Identifying types and clinical features of malnutrition', details: [] },
      { code: '13.2P', heading: 'Analyzing causes of malnutrition', details: [] },
    ],
    summary_content_items: [
      'Meaning of terms',
      'Types of malnutrition (marasmus, kwashiorkor, marasmic kwashiorkor, and micronutrient deficiencies)',
      'Causes of malnutrition',
      'Conceptual framework of malnutrition',
    ],
  },
  {
    sequence: 14,
    code: '14.0',
    title: 'Emerging Issues and Trends in Nutrition and Dietetics',
    theory_hours: 1,
    practical_hours: 1,
    total_hours: 2,
    competence:
      'Identify national and global emerging issues and trends in human nutrition and develop strategies to address associated challenges.',
    theory_objectives: [
      'Discuss national and global perspectives, emerging issues, and trends in human nutrition',
      'Discuss challenges posed by emerging trends and issues',
      'Explain ways of coping with emerging challenges',
    ],
    theory_content: [
      {
        code: '14.1',
        heading: 'National and global perspectives, emerging issues, and trends',
        details: [],
      },
      { code: '14.2', heading: 'Challenges posed by emerging trends', details: [] },
      {
        code: '14.3',
        heading: 'Strategies for coping with emerging issues and trends',
        details: [],
      },
    ],
    practical_objectives: [
      'Develop strategies to address emerging trends and challenges',
    ],
    practical_content: [
      {
        code: '14.1P',
        heading: 'Strategies addressing emerging trends and issues',
        details: [],
      },
    ],
    summary_content_items: [
      'National and global perspectives to human nutrition',
      'Emerging issues and trends',
      'Challenges',
      'Coping with emerging issues and trends',
    ],
  },
];

const TOTAL_THEORY_HOURS = SUB_MODULES.reduce((s, sm) => s + sm.theory_hours, 0);
const TOTAL_PRACTICAL_HOURS = SUB_MODULES.reduce((s, sm) => s + sm.practical_hours, 0);
const TOTAL_NOMINAL_HOURS = SUB_MODULES.reduce((s, sm) => s + sm.total_hours, 0);

async function main() {
  if (TOTAL_THEORY_HOURS + TOTAL_PRACTICAL_HOURS !== TOTAL_NOMINAL_HOURS) {
    throw new Error(
      `Hour mismatch: ${TOTAL_THEORY_HOURS}T + ${TOTAL_PRACTICAL_HOURS}P !== ${TOTAL_NOMINAL_HOURS}`,
    );
  }

  const url = readEnv('NEXT_PUBLIC_SUPABASE_URL');
  const key = readEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');

  const sb = createClient(url, key, { auth: { persistSession: false } });
  const now = new Date().toISOString();

  const { data: dept, error: deptErr } = await sb
    .from('departments')
    .select('id,code,name')
    .eq('code', 'HND')
    .single();
  if (deptErr || !dept) throw new Error(`Could not resolve HND department: ${deptErr?.message}`);

  const { data: docRow, error: docErr } = await sb
    .from('syllabus_documents')
    .upsert(
      {
        department_id: dept.id,
        curriculum_key: 'tvet_cdacc_nutrition_dietetics_level_5_6',
        name: 'Principles of Human Nutrition — Integrated Curriculum (Level 5/6, 2025)',
        programme_level: 'diploma',
        examining_body: 'TVET CDACC',
        version_number: 1,
        status: 'active',
        source_document: SOURCE_DOCUMENT,
        equipment_inventory: {
          materials_for_25_trainees: [
            { item: 'Flip charts', quantity: '-', ratio: '-' },
            { item: 'Whiteboard marker', quantity: '-', ratio: '-' },
            { item: 'Assorted Food models', quantity: '5', ratio: '1:5' },
            { item: 'Food samples', quantity: '5', ratio: '1:5' },
          ],
          tools_and_equipment: [
            { item: 'White board', quantity: '1', ratio: '1:25' },
            { item: 'Laptop', quantity: '1', ratio: '1:25' },
            { item: 'Projector', quantity: '1', ratio: '1:25' },
            { item: 'Storage containers', quantity: '5', ratio: '1:5' },
          ],
          ppe: [
            { item: 'Dust coat', quantity: '25', ratio: '1:1' },
            { item: 'Closed shoes', quantity: '25', ratio: '1:1' },
            { item: 'Gloves', quantity: '25', ratio: '1:1' },
          ],
        },
        updated_at: now,
      },
      { onConflict: 'department_id,curriculum_key,version_number' },
    )
    .select('id')
    .single();
  if (docErr || !docRow) throw new Error(`syllabus_documents upsert failed: ${docErr?.message}`);

  const { data: uRow, error: uErr } = await sb
    .from('syllabus_units')
    .upsert(
      {
        syllabus_document_id: docRow.id,
        department_id: dept.id,
        syllabus_code: '0915 551 02 A',
        module_number: 1,
        title: 'Principles of Human Nutrition',
        description: UNIT_DESCRIPTION,
        general_objectives: GENERAL_OBJECTIVES,
        nominal_hours: TOTAL_NOMINAL_HOURS,
        theory_hours: TOTAL_THEORY_HOURS,
        practical_hours: TOTAL_PRACTICAL_HOURS,
        suggested_resources: SUGGESTED_RESOURCES,
        suggested_activities: SUGGESTED_ACTIVITIES,
        suggested_evaluation_methods: SUGGESTED_EVALUATION_METHODS,
        source_page_start: 24,
        source_page_end: 27,
        missing_pages: [],
        ocr_pages: [],
        source_status: 'complete',
        updated_at: now,
      },
      { onConflict: 'syllabus_document_id,syllabus_code' },
    )
    .select('id')
    .single();
  if (uErr || !uRow) throw new Error(`syllabus_units upsert failed: ${uErr?.message}`);

  const { error: delErr } = await sb
    .from('syllabus_sub_modules')
    .delete()
    .eq('syllabus_unit_id', uRow.id);
  if (delErr) throw new Error(`syllabus_sub_modules delete failed: ${delErr.message}`);

  const { error: insErr } = await sb.from('syllabus_sub_modules').insert(
    SUB_MODULES.map((sm) => ({
      syllabus_unit_id: uRow.id,
      department_id: dept.id,
      ...sm,
    })),
  );
  if (insErr) throw new Error(`syllabus_sub_modules insert failed: ${insErr.message}`);

  const { data: group, error: gErr } = await sb
    .from('unit_equivalence_groups')
    .select('id,canonical_name')
    .eq('canonical_key', 'principles of human nutrition')
    .eq('status', 'active')
    .single();
  if (gErr || !group) throw new Error(`Equivalence group not found: ${gErr?.message}`);

  const { data: existing } = await sb
    .from('unit_syllabus_links')
    .select('id,syllabus_unit_id,notes')
    .eq('equivalence_group_id', group.id)
    .neq('status', 'retired')
    .maybeSingle();

  const linkNotes =
    'Streamlined integrated Principles of Human Nutrition (KNEC 20.1.0 retained + selected 11.1.0 topics: 11.1.01, 11.1.02, 11.1.04 Ethics & Code of Conduct, 11.1.06 DRIs, brief 11.1.07). Excluded socio-cultural/behavioural perspectives, 11.1.03, 11.1.05, 11.1.08, and 11.1.09.';

  if (existing && existing.syllabus_unit_id !== uRow.id) {
    const { error: retireErr } = await sb
      .from('unit_syllabus_links')
      .update({
        status: 'retired',
        notes: `${existing.notes ? `${existing.notes} ` : ''}Superseded by integrated Principles of Human Nutrition syllabus (0915 551 02 A).`,
        updated_at: now,
      })
      .eq('id', existing.id);
    if (retireErr) throw new Error(`Retire old link failed: ${retireErr.message}`);
  }

  if (!existing || existing.syllabus_unit_id !== uRow.id) {
    const { error: linkErr } = await sb.from('unit_syllabus_links').insert({
      department_id: dept.id,
      syllabus_unit_id: uRow.id,
      equivalence_group_id: group.id,
      unit_id: null,
      sub_module_codes: null,
      status: 'approved',
      notes: linkNotes,
      approved_at: now,
      updated_at: now,
    });
    if (linkErr) throw new Error(`Insert new link failed: ${linkErr.message}`);
  } else {
    const { error: updErr } = await sb
      .from('unit_syllabus_links')
      .update({
        status: 'approved',
        sub_module_codes: null,
        notes: linkNotes,
        updated_at: now,
      })
      .eq('id', existing.id);
    if (updErr) throw new Error(`Update link failed: ${updErr.message}`);
  }

  console.log(`Seeded document: ${docRow.id}`);
  console.log(
    `Seeded unit 0915 551 02 A (Principles of Human Nutrition): ${uRow.id} (${TOTAL_THEORY_HOURS}T / ${TOTAL_PRACTICAL_HOURS}P / ${TOTAL_NOMINAL_HOURS}h)`,
  );
  console.log(`Seeded ${SUB_MODULES.length} topics (1.0-${SUB_MODULES.length}.0).`);
  console.log(`Linked equivalence group '${group.canonical_name}' (${group.id}) -> 0915 551 02 A.`);
}

export {
  SOURCE_DOCUMENT,
  UNIT_DESCRIPTION,
  GENERAL_OBJECTIVES,
  SUGGESTED_RESOURCES,
  SUGGESTED_ACTIVITIES,
  SUGGESTED_EVALUATION_METHODS,
  SUB_MODULES,
  TOTAL_THEORY_HOURS,
  TOTAL_PRACTICAL_HOURS,
  TOTAL_NOMINAL_HOURS,
};

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  main().catch((e) => {
    console.error('SEED ERROR:', e);
    process.exit(1);
  });
}
