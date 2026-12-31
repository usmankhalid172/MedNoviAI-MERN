/**
 * Specialty landing-page data (Phase 3 SEO). Copy is informational only:
 * no doctor counts, ratings or outcome claims. `doctorSpecialty` is the
 * value matched against doctors.specialty / specialties.name in the
 * directory filter (case-insensitive, see /doctors page).
 */

export interface SpecialtyPage {
  slug: string;
  title: string; // e.g. "Cardiologist"
  specialtyName: string; // e.g. "Cardiology"
  intro: string;
  conditions: string[];
  faqs: { question: string; answer: string }[];
}

export const SPECIALTY_PAGES: SpecialtyPage[] = [
  {
    slug: "cardiologist",
    title: "Cardiologist",
    specialtyName: "Cardiology",
    intro:
      "A cardiologist diagnoses and treats conditions of the heart and blood vessels, including high blood pressure, chest pain, palpitations and heart failure. On MedNoviAI you can describe your symptoms to the AI assistant, compare cardiologist profiles, and book a visit at a time that suits you.",
    conditions: ["Chest pain or discomfort", "High blood pressure", "Palpitations or irregular heartbeat", "Breathlessness on exertion", "High cholesterol"],
    faqs: [
      { question: "When should I see a cardiologist?", answer: "See a cardiologist if you have chest pain, breathlessness, palpitations, fainting, or uncontrolled blood pressure. Sudden severe chest pain is an emergency — call Rescue 1122 immediately instead of booking online." },
      { question: "What happens at a first cardiology visit?", answer: "The doctor usually asks about your symptoms and history, checks blood pressure and pulse, and may advise tests such as an ECG or blood tests before deciding treatment." },
    ],
  },
  {
    slug: "dermatologist",
    title: "Dermatologist",
    specialtyName: "Dermatology",
    intro:
      "A dermatologist treats skin, hair and nail conditions such as acne, eczema, psoriasis, fungal infections and hair loss. Book a dermatologist on MedNoviAI after checking their profile, fee and available slots.",
    conditions: ["Acne and acne scars", "Eczema and itching", "Fungal skin infections", "Hair fall", "Rashes and allergies"],
    faqs: [
      { question: "Can skin problems be assessed online?", answer: "Many skin conditions can be discussed in a consultation, but the doctor may need to examine the skin closely or advise tests before confirming a diagnosis." },
      { question: "When is a rash urgent?", answer: "Seek urgent care if a rash comes with swelling of lips or tongue, difficulty breathing, blistering, or high fever." },
    ],
  },
  {
    slug: "gynecologist",
    title: "Gynecologist",
    specialtyName: "Gynecology",
    intro:
      "A gynecologist provides care for women's reproductive health, including menstrual problems, pregnancy care, fertility concerns and menopause. Find a gynecologist on MedNoviAI and book a confidential appointment.",
    conditions: ["Irregular or painful periods", "Pregnancy checkups", "Fertility concerns", "PCOS", "Menopause symptoms"],
    faqs: [
      { question: "How often should I have a gynecology checkup?", answer: "It depends on your age, symptoms and pregnancy status. Your doctor can advise a schedule after your first visit." },
      { question: "What should I bring to the visit?", answer: "Bring previous reports, ultrasound scans and a list of medicines you are taking, if available." },
    ],
  },
  {
    slug: "pediatrician",
    title: "Pediatrician",
    specialtyName: "Pediatrics",
    intro:
      "A pediatrician cares for infants, children and adolescents — from fever and cough to growth, nutrition and vaccination guidance. Book a pediatrician on MedNoviAI for your child's checkup.",
    conditions: ["Fever in children", "Cough and cold", "Growth and nutrition", "Vaccination guidance", "Stomach problems"],
    faqs: [
      { question: "When should a child's fever be seen urgently?", answer: "Seek urgent care for infants under 3 months with fever, or any child with difficulty breathing, dehydration, fits, or unusual drowsiness." },
      { question: "What should I bring?", answer: "Bring the child's vaccination card and previous prescriptions or reports if you have them." },
    ],
  },
  {
    slug: "orthopedic",
    title: "Orthopedic Doctor",
    specialtyName: "Orthopedics",
    intro:
      "An orthopedic doctor treats bones, joints, muscles and ligaments — back pain, knee pain, fractures, arthritis and sports injuries. Compare orthopedic profiles on MedNoviAI and book a visit.",
    conditions: ["Back and neck pain", "Knee and joint pain", "Fractures and injuries", "Arthritis", "Sports injuries"],
    faqs: [
      { question: "Do I need an X-ray before the visit?", answer: "Not always. The doctor will examine you first and advise imaging only if needed; bring any previous X-rays or MRI reports." },
      { question: "When is joint pain an emergency?", answer: "Seek urgent care after a serious injury, visible deformity, inability to move a limb, or a hot swollen joint with fever." },
    ],
  },
  {
    slug: "neurologist",
    title: "Neurologist",
    specialtyName: "Neurology",
    intro:
      "A neurologist diagnoses and treats disorders of the brain, spinal cord and nerves, including migraine, epilepsy, tremor, numbness and memory problems. Book a neurologist on MedNoviAI at a convenient time.",
    conditions: ["Migraine and headaches", "Fits / epilepsy", "Numbness or weakness", "Tremor", "Memory problems"],
    faqs: [
      { question: "When is a headache an emergency?", answer: "Call Rescue 1122 for a sudden worst-ever headache, weakness on one side, difficulty speaking, or loss of consciousness." },
      { question: "What tests might a neurologist advise?", answer: "Depending on symptoms, the doctor may advise blood tests, EEG, CT or MRI before confirming a diagnosis." },
    ],
  },
  {
    slug: "dentist",
    title: "Dentist",
    specialtyName: "Dentistry",
    intro:
      "A dentist treats teeth and gum problems including toothache, cavities, gum bleeding, root canal treatment and cleaning. Find a dentist on MedNoviAI and book your visit.",
    conditions: ["Toothache", "Cavities and fillings", "Gum bleeding", "Root canal", "Teeth cleaning"],
    faqs: [
      { question: "What should I do for severe tooth pain?", answer: "Book the earliest dental visit. Seek urgent care if there is facial swelling, fever, or difficulty opening the mouth or swallowing." },
      { question: "How often should teeth be cleaned?", answer: "Many dentists advise a checkup and cleaning every 6–12 months, depending on your gum health." },
    ],
  },
  {
    slug: "general-physician",
    title: "General Physician",
    specialtyName: "General Medicine",
    intro:
      "A general physician is the first point of care for everyday health problems — fever, flu, stomach issues, blood pressure, diabetes follow-up and general checkups. If you are unsure which specialist you need, start with a general physician or ask the MedNoviAI assistant.",
    conditions: ["Fever and flu", "Stomach and digestion problems", "Blood pressure and diabetes follow-up", "General checkup", "Weakness and fatigue"],
    faqs: [
      { question: "Should I see a general physician or a specialist?", answer: "If your symptoms are new or unclear, a general physician can assess you and refer you to the right specialist if needed." },
      { question: "Can I get a general health checkup?", answer: "Yes. The doctor can review your history and advise which tests are appropriate for your age and risk factors." },
    ],
  },
];

export function getSpecialtyPage(slug: string): SpecialtyPage | null {
  return SPECIALTY_PAGES.find((page) => page.slug === slug) ?? null;
}
