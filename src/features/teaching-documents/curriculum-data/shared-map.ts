/**
 * SHARED UNIT ALIAS MAP (CND <-> DND Harmonization)
 * Maps normalized unit codes and titles to canonical curriculum keys across all 3 modules.
 * Authoritative institutional mapping covering CND, DND, CCU, DCU, CHN, DHN, and DNDT programmes.
 */

export const SHARED_UNIT_ALIAS_MAP: Record<string, string> = {
  // Information Communication Technology (Module 1, 3.1.0)
  "informationcommunicationtechnology": "information_communication_technology",
  "ict": "information_communication_technology",
  "ictdigitalliteracy": "information_communication_technology",
  "digitalliteracy": "information_communication_technology",
  "computingskills": "information_communication_technology",

  // Entrepreneurship (Module 1, 4.1.0)
  "entrepreneurship": "entrepreneurship",
  "entrepreneurshipeducation": "entrepreneurship",

  // Communication Skills (Module 1, 5.1.0)
  "communicationskills": "communication_skills",
  "communication": "communication_skills",

  // Life Skills (Module 1, 6.1.0)
  "lifeskills": "life_skills",
  "lifeskill": "life_skills",

  // Mathematics (Module 1, 7.1.0)
  "basicmathematics": "basic_mathematics",
  "mathematics": "basic_mathematics",
  "basicmathematicsnumeracyskills": "basic_mathematics",

  // Physical Science (Module 1, 8.1.0)
  "physicalscience": "physical_science",
  "physicalsciences": "physical_science",
  "appliedphysicalsciences": "physical_science",
  "appliedphysicalsciencesi": "physical_science",
  "appliedphysicalsciencesichemistry": "physical_science",
  "appliedphysicalsciencesii": "physical_science",
  "appliedphysicalsciencesiiphysics": "physical_science",
  "nutritionphysicalsciencesi": "physical_science",
  "nutritionphysicalscienceichemistry": "physical_science",
  "nutritionphysicalsciencesichemistry": "physical_science",
  "nutritionphysicalsciencesiiphysics": "physical_science",
  "physicalsciencesichemistry": "physical_science",
  "physicalscienceiiphysics": "physical_science",

  // Human Anatomy and Physiology (Module 1, 9.1.0)
  "humananatomyandphysiology": "human_anatomy_and_physiology",
  "humananatomyphysiology": "human_anatomy_and_physiology",
  "humananatomy": "human_anatomy_and_physiology",
  "physiology": "human_anatomy_and_physiology",

  // HIV and AIDS (Module 1, 10.1.0)
  "hivandaids": "hiv_and_aids",
  "hivaids": "hiv_and_aids",
  "hivaidsmanagement": "hiv_and_aids",
  "hivmanagement": "hiv_and_aids",

  // Introduction to Nutrition and Dietetics (Module 1, 11.1.0)
  "introductiontonutritionanddietetics": "introduction_to_nutrition_and_dietetics",
  "introductiontonutritiondietetics": "introduction_to_nutrition_and_dietetics",
  "introductiontonutrition": "introduction_to_nutrition_and_dietetics",

  // Food Safety and Hygiene (Module 1, 12.1.0)
  "foodsafetyandhygiene": "food_safety_and_hygiene",
  "foodsafetyhygiene": "food_safety_and_hygiene",
  "foodsafety": "food_safety_and_hygiene",
  "foodhygiene": "food_safety_and_hygiene",

  // Food Production for Invalids and Convalescents (Module 1, 13.1.0)
  "foodproductionforinvalidsandconvalescents": "food_production_invalids",
  "foodproductionforinvalidsandconvalescent": "food_production_invalids",
  "foodproductioninvalidsandconvalescents": "food_production_invalids",
  "foodproductionforinvalids": "food_production_invalids",
  "foodproductioninvalids": "food_production_invalids",

  // Meal Planning, Management and Service (Module 1, 14.1.0)
  "mealplanningmanagementservice": "meal_planning_management_service",
  "mealplanningmanagementandservice": "meal_planning_management_service",
  "mealplanningandmanagement": "meal_planning_management_service",
  "mealplanning": "meal_planning_management_service",

  // Nutrition Anthropology (Module 1, 15.1.0)
  "nutritionanthropology": "nutrition_anthropology",

  // Diet Therapy I (Module 1, 16.1.0)
  "diettherapyi": "diet_therapy_i",
  "diettherapy1": "diet_therapy_i",
  "diettherapy": "diet_therapy_i",
  "diettherapytheory": "diet_therapy_i",

  // Maternal and Child Nutrition (Module 1, 17.1.0)
  "maternalandchildnutrition": "maternal_and_child_nutrition",
  "maternalandchildhealthnutrition": "maternal_and_child_nutrition",
  "maternalchildnutrition": "maternal_and_child_nutrition",

  // Nutrition in HIV and AIDS (Module 1, 18.1.0)
  "nutritioninhivaids": "nutrition_in_hiv_aids",
  "nutritioninhivandaids": "nutrition_in_hiv_aids",

  // Legal Aspects in Nutrition and Dietetics (Module 1, 19.1.0)
  "legalaspectsofnutritionanddietetics": "legal_aspects_nutrition",
  "legalaspectsinnutritionanddietetics": "legal_aspects_nutrition",
  "legalaspectsnutrition": "legal_aspects_nutrition",
  "legalaspects": "legal_aspects_nutrition",

  // Principles of Human Nutrition (Module 1, 20.1.0)
  "principlesofhumannutrition": "principles_of_human_nutrition",
  "humannutrition": "principles_of_human_nutrition",

  // Industrial Attachment I (Module 1, 21.1.0)
  "industrialattachmenti": "industrial_attachment_i",
  "industrialattachment1": "industrial_attachment_i",
  "industrialattachment": "industrial_attachment_i",
  "industrialattachment1clinicalsetting": "industrial_attachment_i",
  "clinicalattachment": "industrial_attachment_i",
  "clinicalattachmenti": "industrial_attachment_i",

  // Introduction to Microbiology (Module 2, 22.2.0)
  "intromicrobiology": "intro_microbiology",
  "introductiontomicrobiology": "intro_microbiology",
  "microbiology": "intro_microbiology",

  // Diet Therapy II (Module 2, 23.2.0)
  "diettherapyii": "diet_therapy_ii",
  "diettherapy2": "diet_therapy_ii",

  // Principles of Food Processing and Preservation (Module 2, 24.2.0)
  "foodprocessingpreservation": "food_processing_preservation",
  "principlesoffoodprocessingandpreservation": "food_processing_preservation",
  "foodprocessingandpreservation": "food_processing_preservation",
  "foodprocessing": "food_processing_preservation",

  // Introduction to Biostatistics (Module 2, 25.2.0)
  "introbiostatistics": "intro_biostatistics",
  "introductiontobiostatistics": "intro_biostatistics",
  "biostatistics": "intro_biostatistics",

  // Basic Biochemistry (Module 2, 26.2.0) & Biochemistry II
  "basicbiochemistry": "basic_biochemistry",
  "nutritionalbiochemistry": "basic_biochemistry",
  "biochemistryi": "basic_biochemistry",
  "biochemistry1": "basic_biochemistry",
  "biochemistryii": "biochemistry_ii",
  "biochemistry2": "biochemistry_ii",
  "biochemistry": "basic_biochemistry",

  // Nutrition in the Lifespan (Module 2, 27.2.0)
  "nutritioninthelifespan": "nutrition_in_lifespan",
  "nutritionlifespan": "nutrition_in_lifespan",
  "nutritioninthelifecycle": "nutrition_in_lifespan",

  // Principles of Nutrition and Behaviour (Module 2, 28.2.0)
  "principlesofnutritionandbehaviour": "nutrition_and_behaviour",
  "principlesofnutritionandbehavior": "nutrition_and_behaviour",
  "introductiontobehavioralscience": "nutrition_and_behaviour",
  "nutritionandbehaviour": "nutrition_and_behaviour",

  // Introduction to Primary Health Care (Module 2, 29.2.0)
  "primaryhealthcare": "primary_health_care",
  "introductiontoprimaryhealthcare": "primary_health_care",

  // First Aid (Module 2, 30.2.0)
  "firstaid": "first_aid",

  // Business Plan (Module 2, 31.2.0)
  "businessplan": "business_plan",

  // Research Methods (Module 2, 32.2.0)
  "researchmethods": "research_methods",

  // Industrial Attachment II (Module 2, 33.2.0)
  "industrialattachmentii": "industrial_attachment_ii",
  "industrialattachment2": "industrial_attachment_ii",
  "clinicalattachmentii": "industrial_attachment_ii",

  // Food Microbiology and Parasitology (Module 3, 34.3.0)
  "foodmicrobiologyparasitology": "food_microbiology_parasitology",
  "foodmicrobiologyandparasitology": "food_microbiology_parasitology",

  // Communicable and Non-Communicable Diseases (Module 3, 35.3.0)
  "communicablediseases": "communicable_non_communicable",
  "communicabledisease": "communicable_non_communicable",
  "noncommunicablediseases": "communicable_non_communicable",
  "noncommunicabledisease": "communicable_non_communicable",
  "communicableandnoncommunicablediseases": "communicable_non_communicable",

  // Food Security (Module 3, 36.3.0)
  "foodsecurity": "food_security",

  // Nutrition Education and Counselling (Module 3, 37.3.0)
  "nutritioneducationandcounselling": "nutrition_education_counselling",
  "nutritioneducationandcounseling": "nutrition_education_counselling",
  "nutritioneducationcounseling": "nutrition_education_counselling",

  // Diet Therapy III (Module 3, 38.3.0)
  "diettherapyiii": "diet_therapy_iii",
  "diettherapyiiitheory": "diet_therapy_iii",
  "diettherapy3": "diet_therapy_iii",

  // Nutrition Epidemiology (Module 3, 39.3.0)
  "nutritionepidemiology": "nutrition_epidemiology",
  "epidemiology": "nutrition_epidemiology",

  // Nutrition in Emergencies (Module 3, 40.3.0)
  "nutritioninemergencies": "nutrition_in_emergencies",
  "emergencynutrition": "nutrition_in_emergencies",

  // Community Partnership Skills (Module 3, 41.3.0)
  "communitypartnershipskills": "community_partnership_skills",
  "communitypartnership": "community_partnership_skills",

  // Nutrition Assessment and Surveillance (Module 3, 42.3.0)
  "nutritionassessmentandsurveillance": "nutrition_assessment_surveillance",
  "nutritionassessmentsurveillance": "nutrition_assessment_surveillance",
  "introductiontonutritionassessmentandsurveillance": "nutrition_assessment_surveillance",
  "introductiontonutritionassessmentsurveillance": "nutrition_assessment_surveillance",

  // Product Development, Marketing and Sales (Module 3, 43.3.0)
  "productdevelopmentmarketingandsales": "product_development_marketing_sales",
  "productdevelopmentmarketingsales": "product_development_marketing_sales",
  "productdevelopment": "product_development_marketing_sales",

  // Industrial Organization and Management (Module 3, 44.3.0)
  "industrialorganizationandmanagement": "industrial_organization_management",
  "industrialorganizationmanagement": "industrial_organization_management",
  "industrialorganization": "industrial_organization_management",

  // Trade Project (Module 3, 45.3.0)
  "tradeproject": "trade_project",
  "tradeprojectbusinessplan": "trade_project",
  "tradeprojectandbusinessplan": "trade_project",

  // --- Verified Institutional Unit Code Mappings ---
  // CCU Common Units
  "ccu1101": "communication_skills",
  "ccu1102": "entrepreneurship",
  "ccu1105": "hiv_and_aids",
  "ccu1106": "information_communication_technology",
  "ccu1107": "human_anatomy_and_physiology",
  "ccu1110": "life_skills",
  "ccu1111": "basic_mathematics",

  // DCU Common Units
  "dcu1101": "communication_skills",
  "dcu1102": "entrepreneurship",
  "dcu1104": "first_aid",
  "dcu1105": "hiv_and_aids",
  "dcu1106": "information_communication_technology",
  "dcu1107": "human_anatomy_and_physiology",
  "dcu1110": "life_skills",
  "dcu1111": "basic_mathematics",

  // CND Programme Units
  "cnd1101": "communication_skills",
  "cnd1102": "entrepreneurship",
  "cnd1103": "hiv_and_aids",
  "cnd1104": "principles_of_human_nutrition",
  "cnd1105": "human_anatomy_and_physiology",
  "cnd1106": "physical_science",
  "cnd1201": "information_communication_technology",
  "cnd1202": "diet_therapy_i",
  "cnd1203": "food_safety_and_hygiene",
  "cnd1204": "physical_science",
  "cnd1205": "legal_aspects_nutrition",
  "cnd1301": "basic_mathematics",
  "cnd1302": "meal_planning_management_service",
  "cnd1303": "maternal_and_child_nutrition",
  "cnd1304": "food_production_invalids",
  "cnd1305": "nutrition_in_hiv_aids",
  "cnd1306": "nutrition_anthropology",
  "cnd1307": "primary_health_care",
  "cnd2102": "life_skills",
  "cnd2104": "nutrition_in_lifespan",
  "cnd2105": "nutrition_and_behaviour",
  "cnd2201": "industrial_attachment_i",
  "cnd2301": "nutrition_in_emergencies",
  "cnd2302": "nutrition_assessment_surveillance",
  "cnd2307": "trade_project",

  // DND Programme Units
  "dnd105": "communication_skills",
  "dnd1101": "communication_skills",
  "dnd1102": "entrepreneurship",
  "dnd1103": "hiv_and_aids",
  "dnd1104": "principles_of_human_nutrition",
  "dnd1105": "human_anatomy_and_physiology",
  "dnd1106": "physical_science",
  "dnd1201": "information_communication_technology",
  "dnd1202": "diet_therapy_i",
  "dnd1203": "food_safety_and_hygiene",
  "dnd1204": "physical_science",
  "dnd1205": "legal_aspects_nutrition",
  "dnd1301": "basic_mathematics",
  "dnd1302": "meal_planning_management_service",
  "dnd1303": "maternal_and_child_nutrition",
  "dnd1304": "food_production_invalids",
  "dnd1305": "nutrition_in_hiv_aids",
  "dnd1306": "nutrition_anthropology",
  "dnd1307": "primary_health_care",
  "dnd2102": "life_skills",
  "dnd2104": "nutrition_in_lifespan",
  "dnd2105": "diet_therapy_ii",
  "dnd2106": "food_processing_preservation",
  "dnd2107": "first_aid",
  "dnd2201": "industrial_attachment_i",
  "dnd2301": "nutrition_in_emergencies",
  "dnd2302": "nutrition_assessment_surveillance",
  "dnd2303": "intro_microbiology",
  "dnd2304": "intro_biostatistics",
  "dnd2305": "basic_biochemistry",
  "dnd2306": "research_methods",
  "dnd2307": "nutrition_and_behaviour",
  "dnd3101": "food_security",
  "dnd3102": "communicable_non_communicable",
  "dnd3103": "food_microbiology_parasitology",
  "dnd3104": "diet_therapy_iii",
  "dnd3105": "community_partnership_skills",
  "dnd3106": "biochemistry_ii",
  "dnd3201": "product_development_marketing_sales",
  "dnd3202": "industrial_organization_management",
  "dnd3203": "nutrition_epidemiology",
  "dnd3204": "nutrition_education_counselling",
  "dnd3206": "trade_project",
  "dnd3207": "communicable_non_communicable",
  "dnd3301": "industrial_attachment_ii",

  // CHN Programme Units (Verified exact titles only)
  "chn1101": "physical_science",
  "chn1203": "food_safety_and_hygiene",
  "chn1301": "diet_therapy_i",
  "chn2201": "nutrition_and_behaviour",
  "chn2203": "food_production_invalids",
  "chn2204": "nutrition_in_lifespan",
  "chn2205": "maternal_and_child_nutrition",
  "chn2206": "trade_project",
  "chn2207": "nutrition_assessment_surveillance",
  "chn2302": "nutrition_anthropology",
  "chn2304": "nutrition_in_emergencies",
  "chn2307": "nutrition_in_hiv_aids",

  // DHN Programme Units (Verified exact titles only)
  "dhn1101": "physical_science",
  "dhn1103": "introduction_to_nutrition_and_dietetics",
  "dhn1203": "diet_therapy_i",
  "dhn1205": "nutrition_in_hiv_aids",
  "dhn1206": "food_safety_and_hygiene",
  "dhn1207": "principles_of_human_nutrition",
  "dhn1208": "physical_science",
  "dhn1209": "meal_planning_management_service",
  "dhn1302": "nutrition_anthropology",
  "dhn1303": "legal_aspects_nutrition",
  "dhn1304": "maternal_and_child_nutrition",
  "dhn1305": "food_production_invalids",
  "dhn2101": "industrial_attachment_i",
  "dhn2201": "intro_microbiology",
  "dhn2202": "intro_biostatistics",
  "dhn2203": "basic_biochemistry",
  "dhn2204": "food_processing_preservation",
  "dhn2205": "diet_therapy_ii",
  "dhn2207": "primary_health_care",
  "dhn2302": "nutrition_in_lifespan",
  "dhn2303": "communicable_non_communicable",
  "dhn2304": "biochemistry_ii",
  "dhn2305": "nutrition_and_behaviour",
  "dhn2307": "research_methods",
  "dhn3101": "communicable_non_communicable",
  "dhn3102": "food_security",
  "dhn3103": "food_microbiology_parasitology",
  "dhn3104": "diet_therapy_iii",
  "dhn3105": "nutrition_education_counselling",
  "dhn3106": "nutrition_assessment_surveillance",
  "dhn3201": "product_development_marketing_sales",
  "dhn3202": "industrial_organization_management",
  "dhn3203": "nutrition_epidemiology",
  "dhn3204": "nutrition_in_emergencies",
  "dhn3205": "trade_project",
  "dhn3206": "community_partnership_skills",
  "dhn3207": "community_partnership_skills",

  // DNDT Programme Units (Verified exact titles only)
  "dndt1101": "first_aid",
  "dndt1102": "intro_biostatistics",
  "dndt1103": "intro_microbiology",
  "dndt1104": "diet_therapy_ii",
  "dndt1105": "basic_biochemistry",
  "dndt1106": "food_processing_preservation",
  "dndt1107": "research_methods",
  "dndt1201": "communicable_non_communicable",
  "dndt1202": "nutrition_and_behaviour",
  "dndt1203": "food_security",
  "dndt1204": "diet_therapy_iii",
  "dndt1205": "community_partnership_skills",
  "dndt1206": "communicable_non_communicable",
  "dndt1207": "biochemistry_ii",
  "dndt1301": "nutrition_education_counselling",
  "dndt1302": "food_microbiology_parasitology",
  "dndt1303": "nutrition_epidemiology",
  "dndt1304": "industrial_organization_management",
  "dndt1305": "trade_project",
  "dndt1306": "product_development_marketing_sales",
  "dndt2101": "industrial_attachment_i",

  // ─── CHN Certificate in Nutrition — Unique Units ──────────────────────────

  // Demonstration Techniques (CHN 2306 / CND 2304)
  "demonstrationtechniques": "demonstration_techniques",
  "demonstrationtechnique": "demonstration_techniques",
  "chn2306": "demonstration_techniques",
  "cnd2304": "demonstration_techniques",

  // Nutrition for Vulnerable Groups (CHN 2308 / CND 2305)
  "nutritionforvulnerablegroups": "nutrition_for_vulnerable_groups",
  "vulnerablegroupsnutrition": "nutrition_for_vulnerable_groups",
  "nutritionvulnerablegroups": "nutrition_for_vulnerable_groups",
  "chn2308": "nutrition_for_vulnerable_groups",
  "cnd2305": "nutrition_for_vulnerable_groups",

  // Community Diagnosis and Mobilization (CHN 2305 / CND 2303)
  "communitydiagnosisandmobilization": "community_diagnosis_mobilization",
  "communitydiagnosismobilization": "community_diagnosis_mobilization",
  "communitydiagnosis": "community_diagnosis_mobilization",
  "chn2305": "community_diagnosis_mobilization",
  "cnd2303": "community_diagnosis_mobilization",

  // Introduction to Nutrition Care Process (CHN 1304 / CND 1206 / DND 1206)
  "introductiontonutritioncareprocess": "nutrition_care_process",
  "introductiontothenutritioncareprocess": "nutrition_care_process",
  "nutritioncareprocess": "nutrition_care_process",
  "chn1304": "nutrition_care_process",
  "cnd1206": "nutrition_care_process",
  "dnd1206": "nutrition_care_process",

  // Management of Malnutrition (CHN 2202 / CND 2101 / DND 2101)
  "managementofmalnutrition": "management_of_malnutrition",
  "malnutritionmanagement": "management_of_malnutrition",
  "chn2202": "management_of_malnutrition",
  "cnd2101": "management_of_malnutrition",
  "dnd2101": "management_of_malnutrition",

  // Agricultural Production (CHN 2309 / CND 2306 / DND 3205)
  "agriculturalproduction": "agricultural_production",
  "agriculture": "agricultural_production",
  "chn2309": "agricultural_production",
  "cnd2306": "agricultural_production",
  "dnd3205": "agricultural_production",

  // Applied Biological Sciences (CHN 1303 / CND 2107)
  "appliedbiologicalsciences": "applied_biological_sciences",
  "biologicalsciences": "applied_biological_sciences",
  "chn1303": "applied_biological_sciences",
  "cnd2107": "applied_biological_sciences",

  // Food Science (CHN 1202 / CND 2106)
  "foodscience": "food_science",
  "chn1202": "food_science",
  "cnd2106": "food_science"
};

/**
 * Normalizes any unit string (code, title, alias) into an alphanumeric lowercase lookup key.
 */
export function normalizeKey(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Evaluates whether a requested unit title is semantically compatible with a canonical key or title.
 * Guards against cross-domain hallucinations (e.g. Agricultural Production vs Food Security).
 */
export function isCompatibleUnitTitle(requestedTitle?: string, canonicalKeyOrTitle?: string): boolean {
  if (!requestedTitle || !canonicalKeyOrTitle) return false;

  const normReq = requestedTitle.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const normCanon = canonicalKeyOrTitle.toLowerCase().replace(/[^a-z0-9\s_]/g, ' ').replace(/_/g, ' ');

  const stopWords = new Set([
    'and', 'to', 'the', 'of', 'in', 'for', 'i', 'ii', 'iii', 'iv',
    '1', '2', '3', '4', 'introduction', 'principles', 'basic', 'applied',
    'skills', 'general', 'module', 'unit', 'setting', 'theory', 'management'
  ]);

  const reqTokens = normReq.split(/\s+/).filter((w) => w.length > 2 && !stopWords.has(w));
  const canonTokens = normCanon.split(/\s+/).filter((w) => w.length > 2 && !stopWords.has(w));

  if (reqTokens.length === 0 || canonTokens.length === 0) {
    return false;
  }

  // Guard against cross-domain collisions
  const isAgric = reqTokens.some((t) => t.includes('agric') || t === 'production');
  const isSecurity = canonTokens.some((t) => t.includes('secur'));
  if (isAgric && isSecurity) return false;

  const isScienceOnly = reqTokens.includes('science') && !reqTokens.includes('processing') && !reqTokens.includes('preservation');
  const isProcessing = canonTokens.includes('processing') || canonTokens.includes('preservation');
  if (isScienceOnly && isProcessing) return false;

  const isDemo = reqTokens.some((t) => t.includes('demonstrat'));
  const isCounsel = canonTokens.some((t) => t.includes('counsel') || t.includes('counsell'));
  if (isDemo && isCounsel) return false;

  // Note: 'nutrition_for_vulnerable_groups' IS a valid unit — removed blanket isVulnerable block.
  // Cross-domain guard only applies if 'vulnerable' is being matched to a non-nutrition canonical key.
  const isVulnerable = reqTokens.some((t) => t.includes('vulnerab'));
  const isNutritionCanon = canonTokens.some((t) => t.includes('nutrition') || t.includes('vulnerable') || t.includes('group'));
  if (isVulnerable && !isNutritionCanon) return false;

  return reqTokens.some((t) => canonTokens.includes(t));
}

/**
 * Resolves a unit code and/or unit name to its canonical curriculum key.
 * Prioritizes exact semantic title matching before code matching to avoid
 * cross-department code numbering collisions.
 * Never performs loose substring matching.
 */
export function resolveCanonicalKey(unitCode: string, unitName?: string): string | undefined {
  // 1. Priority 1: Exact normalized title match
  if (unitName) {
    const normName = normalizeKey(unitName);
    if (SHARED_UNIT_ALIAS_MAP[normName]) {
      return SHARED_UNIT_ALIAS_MAP[normName];
    }
  }

  // 2. Priority 2: Exact normalized unitCode match with title compatibility assertion
  if (unitCode) {
    const normCode = normalizeKey(unitCode);
    const resolved = SHARED_UNIT_ALIAS_MAP[normCode];
    if (resolved) {
      if (unitName) {
        // If unitName was passed, verify semantic compatibility to prevent cross-domain collisions
        if (!isCompatibleUnitTitle(unitName, resolved)) {
          return undefined;
        }
      }
      return resolved;
    }
  }

  return undefined;
}
