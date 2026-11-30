import type { Locale } from "@/config/site";
import type { ToolLandingContent } from "@/components/content/ToolLandingShell";

export interface CountryLandingEntry extends ToolLandingContent {
  slug: string;
  locale: Locale;
  market: string;
  howToSteps: Array<{ name: string; text: string }>;
  /** Optional direct action URL (e.g. /attest?mode=india&lang=hi) */
  launchHref?: string;
  launchLabel?: string;
}

function makeEntry(
  locale: Locale,
  slug: string,
  market: string,
  data: {
    badge: string;
    h1: string;
    subtitle: string;
    privacyNote: string;
    legalReviewNote: string;
    launchHref?: string;
    launchLabel?: string;
    howToSteps: Array<{ name: string; text: string }>;
    sections: Array<{ heading: string; paragraphs: string[]; bullets?: string[] }>;
    faqs: Array<{ q: string; a: string }>;
  }
): CountryLandingEntry {
  return {
    slug,
    locale,
    market,
    subpath: `/tools/${slug}`,
    isDraft: true,
    mode: data.launchHref ? "requestCta" : "dropzone",
    ctaHref: data.launchHref,
    ctaLabel: data.launchLabel,
    badge: data.badge,
    h1: data.h1,
    subtitle: data.subtitle,
    privacyNote: data.privacyNote,
    howToSteps: data.howToSteps,
    sections: [
      ...data.sections,
      {
        heading: "Scope & Review Notice",
        paragraphs: [data.legalReviewNote],
      },
    ],
    faqs: data.faqs,
  };
}

export const COUNTRY_LANDING_PAGES: CountryLandingEntry[] = [
  // ==================== INDIA (HI) ====================
  makeEntry("hi", "sign-pdf-hindi", "India", {
    badge: "भारत • ऑन-डिवाइस PDF",
    h1: "पीडीएफ पर हस्ताक्षर ऑनलाइन (बिना अपलोड किए)",
    subtitle: "अपने फोन या कंप्यूटर से किसी भी PDF पर हस्ताक्षर, दिनांक (DD/MM/YYYY या देवनागरी अंक ०-९) और स्थान जोड़ें।",
    privacyNote: "आपकी फ़ाइल कभी हमारे सर्वर पर नहीं जाती — सारा काम केवल आपके ब्राउज़र में होता है।",
    legalReviewNote: "[[LEGAL REVIEW: भारत में साधारण इलेक्ट्रॉनिक हस्ताक्षर और स्थानीय दस्तावेज़ आवश्यकताओं पर विधिक समीक्षा लंबित]]",
    howToSteps: [
      { name: "PDF चुनें", text: "अपने डिवाइस से PDF फ़ाइल चुनें।" },
      { name: "हस्ताक्षर और दिनांक जोड़ें", text: "उंगली से हस्ताक्षर बनाएं, दिनांक और स्थान (Place) रखें।" },
      { name: "डाउनलोड करें", text: "तैयार PDF सीधे अपने डिवाइस में सहेजें।" },
    ],
    sections: [
      {
        heading: "फोन और कंप्यूटर दोनों पर आसान",
        paragraphs: ["दैनिक आवेदन, ऑफर लेटर, घोषणा पत्र और कार्यालय फ़ॉर्म पर बिना खाता बनाए तुरंत हस्ताक्षर करें।"],
        bullets: ["कोई फ़ाइल अपलोड नहीं", "देवनागरी नाम और ०-९ अंकों का सही रेंडरिंग", "स्थान (Place) और अंगूठे का प्रिंट-ओनली बॉक्स उपलब्ध"],
      },
    ],
    faqs: [
      { q: "क्या यह आधार eSign या DigiLocker से जुड़ा है?", a: "नहीं। यह एक साधारण ऑन-डिवाइस PDF हस्ताक्षर टूल है और आधार eSign या DigiLocker से एकीकृत नहीं है।" },
    ],
  }),
  makeEntry("hi", "self-attest-copy", "India", {
    badge: "भारत • स्व-सत्यापित प्रति",
    h1: "स्व-सत्यापित प्रति (Self-Attested Copy) पीडीएफ बनाएं",
    subtitle: "पहचान पत्र या प्रमाणपत्र की फोटो/PDF पर हस्ताक्षर, \"Self-attested\", दिनांक, स्थान और वैकल्पिक \"For [purpose] only\" वॉटरमार्क जोड़ें।",
    privacyNote: "100% ऑन-डिवाइस — आपका पहचान पत्र कभी अपलोड नहीं होता और कोई OCR नहीं चलता।",
    legalReviewNote: "[[LEGAL REVIEW: भारत में स्व-सत्यापन (self-attestation) नियमों और दस्तावेज़ स्वीकृति पर समीक्षा लंबित]]",
    launchHref: "/attest?mode=india&lang=hi",
    launchLabel: "स्व-सत्यापन टूल खोलें (ऑन-डिवाइस)",
    howToSteps: [
      { name: "छवि या PDF चुनें", text: "JPG, PNG या PDF को ब्राउज़र में खोलें।" },
      { name: "हस्ताक्षर, दिनांक और स्थान भरें", text: "उद्देश्य वॉटरमार्क और आवश्यक होने पर मास्किंग बॉक्स जोड़ें।" },
      { name: "PDF डाउनलोड करें", text: "साफ़ स्व-सत्यापित PDF तुरंत सहेजें।" },
    ],
    sections: [
      {
        heading: "ऑन-डिवाइस गोपनीयता",
        paragraphs: ["बैंक KYC, कॉलेज प्रवेश या नौकरी के आवेदन के लिए स्व-सत्यापित कॉपी बनाते समय आपकी फ़ाइल आपके फोन से बाहर नहीं जाती।"],
      },
    ],
    faqs: [
      { q: "क्या मेरा दस्तावेज़ सर्वर पर सहेजा जाता है?", a: "नहीं। पूरी प्रक्रिया ब्राउज़र मेमोरी में होती है।" },
    ],
  }),
  makeEntry("hi", "mask-aadhaar-copy", "India", {
    badge: "भारत • ऑन-डिवाइस मास्किंग",
    h1: "आधार कॉपी मास्क हेल्पर (केवल अंतिम 4 अंक दिखाएं)",
    subtitle: "पहले 8 अंकों पर स्थायी काला बॉक्स खींचकर कॉपी साझा करने से पहले सुरक्षित करें — बिना OCR और बिना अपलोड के।",
    privacyNote: "मास्किंग की ज़िम्मेदारी उपयोगकर्ता की है। हम कोई OCR नहीं करते और कोई आईडी नंबर सर्वर पर नहीं भेजते।",
    legalReviewNote: "[[LEGAL REVIEW: आधार मास्किंग दिशानिर्देश और उपयोगकर्ता उत्तरदायित्व अस्वीकरण की समीक्षा लंबित]]",
    launchHref: "/attest?mode=india&lang=hi",
    launchLabel: "मास्किंग हेल्पर खोलें",
    howToSteps: [
      { name: "कॉपी खोलें", text: "अपनी छवि या PDF स्थानीय रूप से चुनें।" },
      { name: "अंकों पर काला बॉक्स खींचें", text: "पहले 8 अंक ढकें ताकि केवल अंतिम 4 अंक दिखें।" },
      { name: "स्थायी PDF डाउनलोड करें", text: "डाउनलोड के बाद कॉपी की स्वयं जांच करें।" },
    ],
    sections: [
      {
        heading: "कोई OCR नहीं, कोई अपलोड नहीं",
        paragraphs: ["यह टूल केवल आपके द्वारा चुने गए क्षेत्र पर स्थायी काला आयत बनाता है। साझा करने से पहले आउटपुट PDF की जांच अवश्य करें।"],
      },
    ],
    faqs: [
      { q: "क्या यह आधार नंबर अपने-आप पढ़ता है?", a: "नहीं। कोई OCR नहीं चलता; आप स्वयं उस हिस्से को चुनते हैं जिसे काला करना है।" },
    ],
  }),
  makeEntry("hi", "rent-agreement-noc-pdf", "India", {
    badge: "भारत • किराया समझौता व एनओसी",
    h1: "किराया समझौता, ऑफर लेटर और एनओसी पीडीएफ पर हस्ताक्षर",
    subtitle: "साधारण ड्राफ्ट PDF या टेम्पलेट पर हस्ताक्षर, नाम, दिनांक और स्थान जोड़ें (कोई सरकारी ई-स्टाम्प पेपर शामिल नहीं)।",
    privacyNote: "यह केवल साधारण PDF हस्ताक्षर टूल है — सरकारी ई-स्टाम्प या नोटरी सेवा प्रदान नहीं की जाती।",
    legalReviewNote: "[[LEGAL REVIEW: भारत में रेंट एग्रीमेंट, स्टाम्प ड्यूटी और एनओसी की विधिक आवश्यकताओं पर समीक्षा लंबित]]",
    howToSteps: [
      { name: "ड्राफ्ट PDF चुनें", text: "किराया ड्राफ्ट, ऑफर लेटर या एनओसी अपलोड करें।" },
      { name: "हस्ताक्षर और स्थान जोड़ें", text: "हस्ताक्षर, दिनांक और स्थान फ़ील्ड रखें।" },
      { name: "सहेजें", text: "तैयार PDF डाउनलोड करें।" },
    ],
    sections: [
      {
        heading: "स्पष्ट सीमाएँ",
        paragraphs: ["यह सेवा सरकारी ई-स्टाम्प पेपर, पंजीकरण या नोटरीकरण का विकल्प नहीं है।"],
      },
    ],
    faqs: [
      { q: "क्या इसमें ई-स्टाम्प पेपर मिलता है?", a: "नहीं। यहाँ केवल सादा PDF हस्ताक्षर और ड्राफ्ट टेम्पलेट उपलब्ध हैं।" },
    ],
  }),
  makeEntry("hi", "add-date-place", "India", {
    badge: "भारत • दिनांक और स्थान",
    h1: "पीडीएफ में दिनांक और स्थान (Date & Place) जोड़ें",
    subtitle: "DD/MM/YYYY, शक संवत (Indian National) या देवनागरी अंकों ०-९ के साथ दिनांक और स्थान फ़ील्ड रखें।",
    privacyNote: "सीधे ब्राउज़र में बिना अपलोड किए काम करता है।",
    legalReviewNote: "[[LEGAL REVIEW: भारतीय आवेदन प्रपत्रों में दिनांक/स्थान प्रारूप संबंधी सामान्य जानकारी की समीक्षा लंबित]]",
    howToSteps: [
      { name: "PDF खोलें", text: "अपना फ़ॉर्म PDF चुनें।" },
      { name: "दिनांक और स्थान चुनें", text: "एडिटर में Date व Place फ़ील्ड रखें।" },
      { name: "डाउनलोड करें", text: "साफ़ देवनागरी टेक्स्ट के साथ PDF सहेजें।" },
    ],
    sections: [
      {
        heading: "भारतीय फ़ॉर्म के लिए तैयार",
        paragraphs: ["अधिकांश भारतीय घोषणा और आवेदन प्रपत्रों में हस्ताक्षर के नीचे दिनांक और स्थान दोनों माँगे जाते हैं।"],
      },
    ],
    faqs: [
      { q: "क्या देवनागरी अंक (०-९) चुने जा सकते हैं?", a: "हाँ, दिनांक फ़ील्ड में ०-९ देवनागरी या 0-9 सामान्य अंक दोनों का विकल्प है।" },
    ],
  }),

  // ==================== INDIA / PAKISTAN (EN) ====================
  makeEntry("en", "self-attest-pdf", "India", {
    badge: "India • On-Device Only",
    h1: "Self-Attest a PDF or ID Copy Online (100% On-Device)",
    subtitle: "Add your signature, \"Self-attested\" caption, DD/MM/YYYY date, place, and optional \"For [purpose] only\" watermark without uploading your ID.",
    privacyNote: "Zero uploads, zero OCR — your ID copy stays strictly in your browser memory.",
    legalReviewNote: "[[LEGAL REVIEW: Verify general guidance wording for self-attested copies in India without making legal conclusions.]]",
    launchHref: "/attest?mode=india&lang=en",
    launchLabel: "Open Self-Attest Tool",
    howToSteps: [
      { name: "Select image or PDF", text: "Pick an ID photo (JPG/PNG) or PDF locally." },
      { name: "Add signature, date, place & watermark", text: "Optionally black out sensitive digits before exporting." },
      { name: "Download attested PDF", text: "Save the flattened PDF directly on your device." },
    ],
    sections: [
      {
        heading: "Built for sensitive ID copies",
        paragraphs: ["Unlike cloud PDF editors, playdf never sends your ID image to any server. We do not integrate with Aadhaar eSign or DigiLocker."],
      },
    ],
    faqs: [
      { q: "Is this connected to Aadhaar eSign or DigiLocker?", a: "No. It is a purely local PDF tool for preparing self-attested copies on your device." },
    ],
  }),
  makeEntry("en", "mask-aadhaar-pdf", "India", {
    badge: "India • Manual Blackout Helper",
    h1: "Mask Aadhaar Copy Before Sharing (On-Device Blackout)",
    subtitle: "Draw permanent opaque black boxes over the first 8 digits so only the last 4 remain visible — zero upload and zero OCR.",
    privacyNote: "Masking is your responsibility. No OCR runs and no ID number is ever transmitted.",
    legalReviewNote: "[[LEGAL REVIEW: Confirm Aadhaar masking disclaimer wording without giving regulatory or legal advice.]]",
    launchHref: "/attest?mode=india&lang=en",
    launchLabel: "Open Masking Helper",
    howToSteps: [
      { name: "Open your copy locally", text: "Select your JPG, PNG, or PDF file." },
      { name: "Drag blackout boxes", text: "Cover the first 8 digits so only the last 4 remain visible." },
      { name: "Export & inspect", text: "Download and visually inspect the flattened PDF before sharing." },
    ],
    sections: [
      {
        heading: "Zero OCR, permanent flattening",
        paragraphs: ["Blackout boxes are flattened directly into the downloaded PDF on your device. Always inspect the exported copy before sending."],
      },
    ],
    faqs: [
      { q: "Does playdf detect or read my Aadhaar number?", a: "No. Nothing is OCR'd or uploaded — you draw the blackout box manually." },
    ],
  }),
  makeEntry("en", "india-rent-agreement-pdf", "India", {
    badge: "India • Plain Draft Signing",
    h1: "Sign Rent Agreement, Offer Letter & NOC PDFs Online",
    subtitle: "Add signatures, names, DD/MM/YYYY dates, and place to plain drafts or starter skeletons. No government e-stamp paper included.",
    privacyNote: "Simple electronic signatures only — no government e-stamp paper, notarisation, or Aadhaar eSign.",
    legalReviewNote: "[[LEGAL REVIEW: Stamp duty, registration, and e-stamping requirements vary by Indian state — legal review required.]]",
    howToSteps: [
      { name: "Open your draft PDF", text: "Drop your offer letter, NOC, or rent draft." },
      { name: "Place signature, date & place", text: "Fill fields locally or invite the other party by email." },
      { name: "Download signed PDF", text: "Save the flattened copy." },
    ],
    sections: [
      {
        heading: "Clear boundaries",
        paragraphs: ["playdf provides simple electronic signatures and plain text skeletons only. Check state stamp-duty and registration rules separately."],
      },
    ],
    faqs: [
      { q: "Does playdf provide government e-stamp paper?", a: "No. Government e-stamping and notarisation are outside the scope of this tool." },
    ],
  }),
  makeEntry("en", "add-date-place-pdf", "India", {
    badge: "South Asia • Date & Place",
    h1: "Add Date and Place Fields to Any PDF",
    subtitle: "Place formatted regional dates (DD/MM/YYYY, DD-MM-YYYY, Saka, Hijri, Bangabda) alongside a dedicated Place field.",
    privacyNote: "100% browser-local processing with zero file uploads.",
    legalReviewNote: "[[LEGAL REVIEW: General form-filling disclaimer check.]]",
    howToSteps: [
      { name: "Choose your PDF", text: "Open any declaration or application form." },
      { name: "Add Date & Place", text: "Pick your date format and native numerals if needed." },
      { name: "Download", text: "Export the crisp flattened PDF." },
    ],
    sections: [
      {
        heading: "Designed for real forms",
        paragraphs: ["South Asian declarations almost always require both Place and Date beside the signature line."],
      },
    ],
    faqs: [
      { q: "Can I switch between Latin and local digits?", a: "Yes — pick 0-9, Devanagari ०-९, Bengali ০-৯, or Eastern Arabic ۰-۹ inside the Date field." },
    ],
  }),
  makeEntry("en", "pakistan-cnic-attestation", "Pakistan", {
    badge: "Pakistan • Bilingual EN/UR",
    h1: "CNIC Copy Attestation Layout (On-Device)",
    subtitle: "Prepare a bilingual English/Urdu attestation block with signature, name, designation, seal box, and Gregorian or approximate Hijri date.",
    privacyNote: "Files never leave your device. Not integrated with NADRA or government verification.",
    legalReviewNote: "[[LEGAL REVIEW: Attestation and gazetted-officer rules in Pakistan require local legal review.]]",
    launchHref: "/attest?mode=pakistan&lang=ur",
    launchLabel: "Open CNIC Attestation Tool",
    howToSteps: [
      { name: "Open CNIC copy locally", text: "Choose a photo or PDF on your device." },
      { name: "Fill bilingual fields", text: "Add signature, name, designation, optional seal, and date." },
      { name: "Download PDF", text: "Save locally with crisp Urdu RTL and English text." },
    ],
    sections: [
      {
        heading: "Not connected to NADRA",
        paragraphs: ["This tool formats a clean layout on your device only. Verify institutional attestation rules with the receiving organization."],
      },
    ],
    faqs: [
      { q: "Is the Hijri date exact for Pakistan?", a: "Hijri dates are labelled approximate because local moon-sighting in Pakistan can differ by one day." },
    ],
  }),

  // ==================== PAKISTAN (UR — RTL) ====================
  makeEntry("ur", "sign-pdf-urdu", "Pakistan", {
    badge: "پاکستان • آن ڈیوائس",
    h1: "پی ڈی ایف پر دستخط کریں (مفت اور بغیر اپ لوڈ)",
    subtitle: "اپنے فون یا کمپیوٹر سے کسی بھی پی ڈی ایف پر دستخط، اردو نام، مقام اور تاریخ (DD-MM-YYYY یا تقریباً ہجری) شامل کریں۔",
    privacyNote: "آپ کی فائل کبھی سرور پر اپ لوڈ نہیں ہوتی — تمام عمل آپ کے براؤزر میں ہوتا ہے۔",
    legalReviewNote: "[[LEGAL REVIEW: پاکستان میں سادہ الیکٹرانک دستخط اور دستاویزات کی قانونی حیثیت کا جائزہ درکار ہے]]",
    howToSteps: [
      { name: "پی ڈی ایف منتخب کریں", text: "اپنے آلے سے فائل کھولیں۔" },
      { name: "دستخط اور تاریخ رکھیں", text: "دستخط بنائیں اور تاریخ یا مقام شامل کریں۔" },
      { name: "محفوظ کریں", text: "تیار شدہ پی ڈی ایف فوری ڈاؤن لوڈ کریں۔" },
    ],
    sections: [
      {
        heading: "درست اردو خطاطی اور دائیں سے بائیں ترتیب",
        paragraphs: ["اردو نام اور عبارت جڑے ہوئے حروف کے ساتھ صاف انداز میں پی ڈی ایف میں محفوظ ہوتی ہے۔"],
      },
    ],
    faqs: [
      { q: "کیا یہ نادرا (NADRA) سے منسلک ہے؟", a: "نہیں، یہ صرف ایک سادہ مقامی پی ڈی ایف دستخط ٹول ہے۔" },
    ],
  }),
  makeEntry("ur", "cnic-copy-attestation", "Pakistan", {
    badge: "پاکستان • شناختی کارڈ تصدیق",
    h1: "شناختی کارڈ کاپی تصدیق لے آؤٹ (آن ڈیوائس)",
    subtitle: "انگریزی اور اردو لیبلز کے ساتھ دستخط، نام، عہدہ، مہر کا خانہ اور تاریخ شامل کریں۔",
    privacyNote: "شناختی کارڈ کی تصویر کبھی اپ لوڈ نہیں ہوتی اور نادرا سے کوئی رابطہ نہیں ہے۔",
    legalReviewNote: "[[LEGAL REVIEW: پاکستان میں شناختی کارڈ کاپی کی تصدیق کے قواعد کا قانونی جائزہ درکار ہے]]",
    launchHref: "/attest?mode=pakistan&lang=ur",
    launchLabel: "تصدیقی ٹول کھولیں",
    howToSteps: [
      { name: "تصویر یا پی ڈی ایف چنیں", text: "فائل اپنے آلے پر کھولیں۔" },
      { name: "نام، عہدہ اور دستخط شامل کریں", text: "ضرورت ہو تو مہر اور تقریباً ہجری تاریخ منتخب کریں۔" },
      { name: "ڈاؤن لوڈ کریں", text: "صاف پی ڈی ایف محفوظ کریں۔" },
    ],
    sections: [
      {
        heading: "مقامی تحفظ",
        paragraphs: ["تمام عمل صرف آپ کے آلے پر ہوتا ہے۔ ہجری تاریخ تقریباً ہوتی ہے کیونکہ رویتِ ہلال میں ایک دن کا فرق ہو سکتا ہے۔"],
      },
    ],
    faqs: [
      { q: "کیا میری تصویر سرور پر محفوظ ہوتی ہے؟", a: "بالکل نہیں۔ کوئی فائل اپ لوڈ نہیں کی جاتی۔" },
    ],
  }),
  makeEntry("ur", "urdu-name-on-pdf", "Pakistan", {
    badge: "پاکستان • اردو متن",
    h1: "پی ڈی ایف میں اردو نام اور عبارت لکھیں",
    subtitle: "ٹوٹے ہوئے حروف کے بغیر درست جڑی ہوئی اردو (RTL) میں نام، پتہ اور مقام شامل کریں۔",
    privacyNote: "براہِ راست آپ کے براؤزر میں پراسیس ہوتا ہے۔",
    legalReviewNote: "[[LEGAL REVIEW: اردو دستاویزات میں سادہ ٹیکسٹ شمولیت کی عام وضاحت کا جائزہ]]",
    howToSteps: [
      { name: "پی ڈی ایف کھولیں", text: "فارم یا درخواست منتخب کریں۔" },
      { name: "اردو متن لکھیں", text: "نام یا ٹیکسٹ فیلڈ میں اردو درج کریں۔" },
      { name: "محفوظ کریں", text: "صاف اردو کے ساتھ پی ڈی ایف ڈاؤن لوڈ کریں۔" },
    ],
    sections: [
      {
        heading: "جڑے ہوئے حروف کی یقین دہانی",
        paragraphs: ["اردو نام جیسے محمد عبداللہ کو براہِ راست صاف تصویر کی صورت میں پی ڈی ایف میں ضم کیا جاتا ہے تاکہ حروف نہ ٹوٹیں۔"],
      },
    ],
    faqs: [
      { q: "کیا اردو حروف الگ الگ ہو جائیں گے؟", a: "نہیں، تمام اردو عبارت درست RTL شکل میں محفوظ ہوتی ہے۔" },
    ],
  }),
  makeEntry("ur", "hijri-date-pdf", "Pakistan", {
    badge: "پاکستان • ہجری اور عیسوی تاریخ",
    h1: "پی ڈی ایف میں ہجری اور عیسوی تاریخ شامل کریں",
    subtitle: "عیسوی (DD-MM-YYYY) یا تقریباً ہجری تاریخ اور اردو/مشرقی عربی ہندسے (۰-۹) آسانی سے درج کریں۔",
    privacyNote: "ہجری تاریخ تقریباً ہوتی ہے — مقامی چاند نظر آنے کے مطابق ایک دن کا فرق ممکن ہے۔",
    legalReviewNote: "[[LEGAL REVIEW: سرکاری دستاویزات میں ہجری تاریخ کے استعمال کی تصدیق درکار ہے]]",
    howToSteps: [
      { name: "پی ڈی ایف منتخب کریں", text: "فائل کھولیں۔" },
      { name: "ہجری تاریخ چنیں", text: "تاریخ فیلڈ میں Hijri اور ۰-۹ ہندسے منتخب کریں۔" },
      { name: "ڈاؤن لوڈ کریں", text: "فائل محفوظ کریں۔" },
    ],
    sections: [
      {
        heading: "تقریباً ہجری کیلنڈر",
        paragraphs: ["ضرورت کے مطابق آپ تاریخ کی تحریر کو دستی طور پر بھی درست کر سکتے ہیں۔"],
      },
    ],
    faqs: [
      { q: "کیا میں تاریخ خود تبدیل کر سکتا ہوں؟", a: "جی ہاں، تاریخ فیلڈ مکمل طور پر قابلِ ترمیم ہے۔" },
    ],
  }),
  makeEntry("ur", "admission-job-forms", "Pakistan", {
    badge: "پاکستان • داخلہ و نوکری فارم",
    h1: "داخلہ اور نوکری کے پی ڈی ایف فارم پُر کریں اور دستخط کریں",
    subtitle: "یونیورسٹی داخلہ، درخواست اور ملازمت کے فارم پر فون سے دستخط، نام، تاریخ اور مقام درج کریں۔",
    privacyNote: "فائل آپ کے فون سے باہر نہیں جاتی۔",
    legalReviewNote: "[[LEGAL REVIEW: تعلیمی اور ملازمت کے فارم کی قبولیت متعلقہ ادارے کی پالیسی پر منحصر ہے]]",
    howToSteps: [
      { name: "فارم کھولیں", text: "اپنا داخلہ یا ملازمت فارم منتخب کریں۔" },
      { name: "تفصیلات اور دستخط بھریں", text: "نام، تاریخ، مقام اور دستخط شامل کریں۔" },
      { name: "محفوظ کریں", text: "واٹس ایپ یا ای میل کے لیے پی ڈی ایف ڈاؤن لوڈ کریں۔" },
    ],
    sections: [
      {
        heading: "موبائل کے لیے آسان",
        paragraphs: ["بغیر پرنٹر کے اپنے فون سے درخواست فارم مکمل کریں اور واٹس ایپ کے ذریعے آسانی سے شیئر کریں۔"],
      },
    ],
    faqs: [
      { q: "کیا پرنٹ کے لیے انگوٹھے کا خانہ شامل کیا جا سکتا ہے؟", a: "جی ہاں، پرنٹ کے لیے خالی لیبل والا انگوٹھے کا خانہ موجود ہے (کوئی بایومیٹرک ڈیٹا محفوظ نہیں ہوتا)۔" },
    ],
  }),

  // ==================== BANGLADESH (BN) ====================
  makeEntry("bn", "sign-pdf-bangla", "Bangladesh", {
    badge: "বাংলাদেশ • অন-ডিভাইস",
    h1: "পিডিএফে স্বাক্ষর করুন (বিনামূল্যে ও আপলোড ছাড়াই)",
    subtitle: "যেকোনো পিডিএফে স্বাক্ষর, বাংলা নাম, বঙ্গাব্দ তারিখ ও বাংলা সংখ্যা (০-৯) যোগ করুন আপনার ব্রাউজারেই।",
    privacyNote: "আপনার ফাইল কখনো সার্ভারে আপলোড হয় না — সম্পূর্ণ কাজ আপনার ডিভাইসেই সম্পন্ন হয়।",
    legalReviewNote: "[[LEGAL REVIEW: বাংলাদেশে সাধারণ ইলেকট্রনিক স্বাক্ষরের আইনি প্রযোজ্যতা পর্যালোচনা প্রয়োজন]]",
    howToSteps: [
      { name: "পিডিএফ বেছে নিন", text: "ফোন বা কম্পিউটার থেকে ফাইল নির্বাচন করুন।" },
      { name: "স্বাক্ষর ও তারিখ যোগ করুন", text: "স্বাক্ষর আঁকুন এবং বাংলা বা ইংরেজি তারিখ বসান।" },
      { name: "ডাউনলোড করুন", text: "নতুন স্বাক্ষরিত পিডিএফ সংরক্ষণ করুন।" },
    ],
    sections: [
      {
        heading: "যুক্তবর্ণ ও বাংলা সংখ্যার স্পষ্ট রেন্ডারিং",
        paragraphs: ["যুক্তবর্ণ (যেমন ক্ষ্ম, শ্রী) না ভেঙে স্পষ্টভাবে পিডিএফে যুক্ত হয়।"],
      },
    ],
    faqs: [
      { q: "এটি কি সরকারি ডিজিটাল সার্টিফিকেট স্বাক্ষর?", a: "না, এটি একটি সাধারণ ইলেকট্রনিক স্বাক্ষর টুল।" },
    ],
  }),
  makeEntry("bn", "attested-copy-bangla", "Bangladesh", {
    badge: "বাংলাদেশ • সত্যায়িত কপি",
    h1: "সত্যায়িত কপি পিডিএফ তৈরি করুন (অন-ডিভাইস)",
    subtitle: "স্বাক্ষর, নাম, পদবি, সিল ও তারিখ (গ্রেগরিয়ান বা বঙ্গাব্দ ও বাংলা সংখ্যা) সহ সত্যায়িত লেআউট সাজান।",
    privacyNote: "ফাইল কখনো আপলোড হয় না এবং কোনো ওসিআর চালানো হয় না।",
    legalReviewNote: "[[LEGAL REVIEW: বাংলাদেশে কাগজপত্র সত্যায়নের সরকারি নীতিমালা পর্যালোচনা প্রয়োজন]]",
    launchHref: "/attest?mode=bangladesh&lang=bn",
    launchLabel: "সত্যায়িত টুল খুলুন",
    howToSteps: [
      { name: "ছবি বা পিডিএফ খুলুন", text: "স্থানীয়ভাবে ফাইল নির্বাচন করুন।" },
      { name: "সত্যায়িত তথ্য দিন", text: "স্বাক্ষর, নাম, পদবি, সিল ও তারিখ যোগ করুন।" },
      { name: "পিডিএফ সেভ করুন", text: "সরাসরি ডিভাইসে ডাউনলোড করুন।" },
    ],
    sections: [
      {
        heading: "সম্পূর্ণ গোপনীয়",
        paragraphs: ["আপনার সনদ বা আইডি কপি আপনার ডিভাইস ছেড়ে কোথাও যায় না।"],
      },
    ],
    faqs: [
      { q: "বঙ্গাব্দ তারিখ কি স্বয়ংক্রিয়ভাবে আসে?", a: "হ্যাঁ, সংশোধিত বাংলা বর্ষপঞ্জি ও বাংলা সংখ্যা (০-৯) চালু করা যায়।" },
    ],
  }),
  makeEntry("bn", "bangla-date-pdf", "Bangladesh", {
    badge: "বাংলাদেশ • বঙ্গাব্দ ও ০-৯ সংখ্যা",
    h1: "পিডিএফে বাংলা তারিখ (বঙ্গাব্দ) ও বাংলা সংখ্যা যোগ করুন",
    subtitle: "বাংলাদেশের সংশোধিত বঙ্গাব্দ বর্ষপঞ্জি এবং DD-MM-YYYY ফরম্যাটে বাংলা সংখ্যা ০-৯ যুক্ত করুন।",
    privacyNote: "কোনো ফাইল আপলোড ছাড়াই ব্রাউজারে কাজ করে।",
    legalReviewNote: "[[LEGAL REVIEW: দাপ্তরিক নথিতে বঙ্গাব্দ তারিখ ব্যবহারের সাধারণ তথ্য পর্যালোচনা]]",
    howToSteps: [
      { name: "পিডিএফ খুলুন", text: "আবেদনপত্র বা নথি নির্বাচন করুন।" },
      { name: "বঙ্গাব্দ ও ০-৯ বেছে নিন", text: "তারিখ ফিল্ডে Bangla ক্যালেন্ডার নির্বাচন করুন।" },
      { name: "ডাউনলোড করুন", text: "স্পষ্ট বাংলা ফন্টে পিডিএফ সংরক্ষণ করুন।" },
    ],
    sections: [
      {
        heading: "বাংলাদেশের সংশোধিত বঙ্গাব্দ",
        paragraphs: ["বৈশাখ থেকে চৈত্র মাস এবং বাংলা সংখ্যা ০-৯ সরাসরি পিডিএফে বসান।"],
      },
    ],
    faqs: [
      { q: "তারিখ কি হাতে পরিবর্তন করা যাবে?", a: "হ্যাঁ, যেকোনো তারিখ ফিল্ড ইচ্ছামতো সম্পাদনা করা যায়।" },
    ],
  }),
  makeEntry("bn", "nid-copy-attestation", "Bangladesh", {
    badge: "বাংলাদেশ • এনআইডি কপি",
    h1: "এনআইডি কপি সত্যায়িত লেআউট (আপলোড ছাড়া)",
    subtitle: "এনআইডি বা সার্টিফিকেটের ছবির নিচে স্বাক্ষর, নাম, পদবি, সিল ও তারিখ বসান সম্পূর্ণ ডিভাইসে।",
    privacyNote: "কোনো আইডি নম্বর সংরক্ষণ বা প্রেরণ করা হয় না।",
    legalReviewNote: "[[LEGAL REVIEW: এনআইডি কপি ব্যবহার ও সত্যায়ন নীতিমালার আইনি পর্যালোচনা প্রয়োজন]]",
    launchHref: "/attest?mode=bangladesh&lang=bn",
    launchLabel: "এনআইডি সত্যায়িত টুল খুলুন",
    howToSteps: [
      { name: "এনআইডি কপি নির্বাচন", text: "JPG, PNG বা PDF ফাইল খুলুন।" },
      { name: "স্বাক্ষর ও সিল বসান", text: "সত্যায়িত ব্লক পূরণ করুন।" },
      { name: "ডাউনলোড করুন", text: "হোয়াটসঅ্যাপ বা ইমেইলের জন্য সেভ করুন।" },
    ],
    sections: [
      {
        heading: "আপনার ডিভাইসেই নিরাপদ",
        paragraphs: ["কোনো সার্ভার বা তৃতীয় পক্ষের কাছে আপনার এনআইডি কপি পাঠানো হয় না।"],
      },
    ],
    faqs: [
      { q: "এটি কি নির্বাচন কমিশন বা সরকারি পোর্টালের সাথে যুক্ত?", a: "না, এটি শুধুমাত্র স্থানীয় পিডিএফ সম্পাদনা টুল।" },
    ],
  }),

  // ==================== CHINA (ZH-HANS) ====================
  makeEntry("zh-Hans", "pdf-stamp-cn", "China", {
    badge: "中国 • 本地 PDF 盖章",
    h1: "PDF 在线盖章工具（本地处理、红章自动去底）",
    subtitle: "上传印章照片自动去除纸张背景，自由调节不透明度与大小，支持个人方形姓名章生成。",
    privacyNote: "文件仅在浏览器本地处理，绝不上传。仅提供通用印章图片工具，非 CA 认证电子签章。",
    legalReviewNote: "[[LEGAL REVIEW: 中国《电子签名法》关于可靠电子签名与第三方 CA 认证的合规说明需法务审核]]",
    howToSteps: [
      { name: "选择 PDF", text: "从本地打开需要盖章的 PDF。" },
      { name: "上传印章或生成个人章", text: "自动提取红色/蓝色印泥并去白底。" },
      { name: "下载成品", text: "在本地合成新 PDF 并下载。" },
    ],
    sections: [
      {
        heading: "红/蓝印泥自动抠图",
        paragraphs: ["针对白纸拍照或扫描的印章，内置红/蓝通道提取算法，自动去除纸张灰底并保留通透印迹。"],
      },
    ],
    faqs: [
      { q: "这是国家认可的 CA 电子公章吗？", a: "不是。本工具仅用于将通用印章图片合成到 PDF 上，不提供 CA 数字证书或公安备案印章服务。" },
    ],
  }),
  makeEntry("zh-Hans", "company-seal-image", "China", {
    badge: "中国 • 印章图片处理",
    h1: "电子公章图片去底与 PDF 盖章（通用图像工具）",
    subtitle: "将已有的印章扫描件在本地自动去底并调节透明度，盖在报价单、说明函或内部文件上。",
    privacyNote: "明确说明：本工具仅处理普通印章图片，不含 CA 数字证书或政府备案服务。",
    legalReviewNote: "[[LEGAL REVIEW: 关于企业印章图片使用场景与法律效力的免责声明需法务审核]]",
    howToSteps: [
      { name: "打开 PDF", text: "文件仅留在本地浏览器。" },
      { name: "导入印章图片", text: "选择红色印泥提取模式去除纸底。" },
      { name: "调整位置并保存", text: "调整透明度后导出。" },
    ],
    sections: [
      {
        heading: "不上传印章图像",
        paragraphs: ["企业或个人印章图片仅缓存在您的本地浏览器中，本地签章模式零上传。"],
      },
    ],
    faqs: [
      { q: "支持生成篆书公章吗？", a: "不支持。个人姓名章仅提供标准宋体方形个人印章，不生成篆书或企业公章。" },
    ],
  }),
  makeEntry("zh-Hans", "cross-page-seal-cn", "China", {
    badge: "中国 • 骑缝章",
    h1: "PDF 在线加盖骑缝章（多页精准对齐）",
    subtitle: "一键将同一枚印章按总页数精准切分到每一页右侧边缘，打印后翻页对齐无错位。",
    privacyNote: "完全在浏览器本地完成切分与合成，零文件上传。",
    legalReviewNote: "[[LEGAL REVIEW: 骑缝章在合同管理中的一般实务说明需法务复核]]",
    howToSteps: [
      { name: "选择多页 PDF", text: "在编辑器中打开 2 页以上的 PDF。" },
      { name: "准备印章并点击骑缝章", text: "系统按页数连续切分并展示边缘对齐预览。" },
      { name: "导出 PDF", text: "下载已加盖骑缝章的完整文档。" },
    ],
    sections: [
      {
        heading: "像素级无间隙切分",
        paragraphs: ["自动按页数等比切分并在每页相同纵坐标贴齐右边距，支持预览每页边缘切块效果。"],
      },
    ],
    faqs: [
      { q: "支持多少页的 PDF 加盖骑缝章？", a: "支持 2 页至 200 页的多页 PDF，自动按总页数等分。" },
    ],
  }),
  makeEntry("zh-Hans", "sign-contract-cn", "China", {
    badge: "中国 • 合同签字",
    h1: "合同 PDF 在线签字与微信二维码分享",
    subtitle: "支持本地手写签字、盖章与日期（YYYY年M月D日），多人签署时可生成本地微信扫码链接。",
    privacyNote: "本服务为简易电子签名，非第三方 CA 认证数字签名。",
    legalReviewNote: "[[LEGAL REVIEW: 合同签署与简易电子签名适用范围需法务审核]]",
    howToSteps: [
      { name: "选择合同 PDF", text: "打开待签 PDF 文档。" },
      { name: "放置签名与印章", text: "系统自动识别“签字”“盖章”位置提示。" },
      { name: "保存或扫码分享", text: "下载文件或使用无 SDK 微信二维码转发签署链接。" },
    ],
    sections: [
      {
        heading: "自动识别中文签署栏",
        paragraphs: ["编辑器可自动检测文档中的“签字”“签名”“盖章”“(公章)”并提示建议位置。"],
      },
    ],
    faqs: [
      { q: "微信分享需要绑定微信开放平台吗？", a: "不需要，签署链接直接在本机生成纯二维码，不加载第三方追踪 SDK。" },
    ],
  }),

  // ==================== TAIWAN / HK (ZH-HANT) ====================
  makeEntry("zh-Hant", "pdf-sign-tw", "Taiwan / Hong Kong", {
    badge: "台灣・香港 • 本機 PDF 簽名",
    h1: "免費線上 PDF 簽名（免註冊、不上傳檔案）",
    subtitle: "直接在瀏覽器手寫簽名、加上印章與民國年日期，支援 LINE 連結分享。",
    privacyNote: "檔案全程留在您的裝置上，絕不傳送至伺服器。",
    legalReviewNote: "[[LEGAL REVIEW: 台灣《電子簽章法》與香港《電子交易條例》下簡易電子簽名免責說明需法務審核]]",
    howToSteps: [
      { name: "選擇 PDF", text: "由手機或電腦開啟檔案。" },
      { name: "放置簽名或印章", text: "手寫簽名、去背印章或加上民國年日期。" },
      { name: "下載檔案", text: "立即匯出簽署完成的新 PDF。" },
    ],
    sections: [
      {
        heading: "專為繁體中文文件設計",
        paragraphs: ["支援繁體中文字型清晰輸出、民國年紀年與 LINE 直接傳送純連結。"],
      },
    ],
    faqs: [
      { q: "是否提供政府憑證數位簽章？", a: "不提供，本工具僅提供簡易電子簽名。" },
    ],
  }),
  makeEntry("zh-Hant", "pdf-seal-tw", "Taiwan / Hong Kong", {
    badge: "台灣・香港 • PDF 蓋章",
    h1: "PDF 線上蓋章與印章圖片自動去背",
    subtitle: "上傳紅/藍印章照片自動去除白紙背景，或製作個人姓名方章，直接蓋在 PDF 文件上。",
    privacyNote: "僅供個人或一般影像蓋章用途，非正式登記印鑑。",
    legalReviewNote: "[[LEGAL REVIEW: 印章影像與正式印鑑之區別聲明需法務審核]]",
    howToSteps: [
      { name: "開啟 PDF", text: "於本機瀏覽器開啟文件。" },
      { name: "上傳印章自動去背", text: "選擇紅色或藍色印泥擷取並調整不透明度。" },
      { name: "下載 PDF", text: "將印章平整寫入新檔案。" },
    ],
    sections: [
      {
        heading: "乾淨通透的印章去背",
        paragraphs: ["自動移除白底與陰影，讓印章自然服貼於表格線條上方。"],
      },
    ],
    faqs: [
      { q: "印章圖片會上傳到雲端嗎？", a: "自行簽署時不會上傳，僅儲存在您瀏覽器的本機空間。" },
    ],
  }),
  makeEntry("zh-Hant", "roc-date-pdf", "Taiwan", {
    badge: "台灣 • 民國年日期",
    h1: "在 PDF 加上民國年日期（例如 民國115年）",
    subtitle: "一鍵切換民國年（ROC Minguo）與西元格式，快速填寫報價單、請假單與申請表。",
    privacyNote: "完全在本機瀏覽器中處理，零檔案上傳。",
    legalReviewNote: "[[LEGAL REVIEW: 台灣常見表單日期格式一般說明審核]]",
    howToSteps: [
      { name: "開啟表單 PDF", text: "選擇待填寫的 PDF。" },
      { name: "選擇民國年格式", text: "於日期欄位點選 ROC 民國年格式。" },
      { name: "下載檔案", text: "儲存含清晰繁中字體的 PDF。" },
    ],
    sections: [
      {
        heading: "免去手動換算年份",
        paragraphs: ["系統自動將當日日期換算為「民國YYY年M月D日」，亦可自由修改。"],
      },
    ],
    faqs: [
      { q: "可以同時使用西元格式嗎？", a: "可以，每個日期欄位皆可獨立切換民國年或西元格式。" },
    ],
  }),

  // ==================== JAPAN (JA) ====================
  makeEntry("ja", "hanko-on-pdf", "Japan", {
    badge: "日本 • 端末内PDF押印",
    h1: "PDFに印鑑・ハンコを押す（無料・登録不要）",
    subtitle: "朱肉印影の自動背景透過と個人用認印の作成に対応。ファイルはお使いの端末から外に出ません。",
    privacyNote: "セルフ押印は100%ブラウザ完結。登録実印や認証局ベースの電子署名ではありません。",
    legalReviewNote: "[[LEGAL REVIEW: 日本の電子署名法および押印実務に関する一般的注意書きの法務確認が必要]]",
    howToSteps: [
      { name: "PDFを選択", text: "請求書・見積書・申込書などをブラウザで開きます。" },
      { name: "印鑑を配置", text: "印影画像の自動透過アップロード、または縦書き認印を作成して押印します。" },
      { name: "完了PDFを保存", text: "元ファイルを変更せず新しいPDFを書き出します。" },
    ],
    sections: [
      {
        heading: "印鑑欄の自動検出",
        paragraphs: ["PDF内の「印」「捺印」「署名」などの表記を自動で検出し、押印位置をガイドします。"],
      },
    ],
    faqs: [
      { q: "認証局発行の電子証明書付き電子署名ですか？", a: "いいえ。本サービスは簡易電子署名および電子印影ツールであり、認証局の電子証明書は付与しません。" },
    ],
  }),
  makeEntry("ja", "free-electronic-seal", "Japan", {
    badge: "日本 • 個人用認印メーカー",
    h1: "電子印鑑を無料で作成してPDFに押印（個人利用向け）",
    subtitle: "名前を入力するだけで縦書き丸型認印の透過PNGをブラウザ内で生成し、そのままPDFに押せます。",
    privacyNote: "個人利用向けの電子印影です。登録実印や法的効力を保証するものではありません。",
    legalReviewNote: "[[LEGAL REVIEW: 電子印鑑の個人利用範囲および法的効力非保証の表現確認]]",
    howToSteps: [
      { name: "名前を入力", text: "印鑑モーダルの「認印を作成」タブに苗字を入力します。" },
      { name: "透過PNGを確認", text: "必要に応じてかすれ質感や不透明度を調整します。" },
      { name: "PDFへ押印・保存", text: "ページ上に配置してダウンロードします。" },
    ],
    sections: [
      {
        heading: "登録不要・端末保存",
        paragraphs: ["作成した認印はブラウザ内に保存され、次回の見積書や稟議書でもすぐ再利用できます。"],
      },
    ],
    faqs: [
      { q: "契約書の実印として使えますか？", a: "いいえ。あくまで個人利用・社内確認用の電子印影です。相手先や法的要件は事前にご確認ください。" },
    ],
  }),
  makeEntry("ja", "ringi-approval-boxes", "Japan", {
    badge: "日本 • 稟議・決裁欄",
    h1: "PDFに稟議・決裁欄（担当・課長・部長）を配置して順番承認",
    subtitle: "2〜6枠の決裁欄をワンクリックで配置し、順番承認フローで各承認者が自分の枠へ押印できます。",
    privacyNote: "承認履歴（監査証跡）付きPDFを生成します（認証局ベース署名ではありません）。",
    legalReviewNote: "[[LEGAL REVIEW: 社内稟議・承認フローの監査証跡に関する注意書き確認]]",
    howToSteps: [
      { name: "稟議書PDFを開く", text: "エディタまたは承認依頼画面でPDFを読み込みます。" },
      { name: "決裁欄を配置", text: "担当・課長・部長など最大6枠をワンクリック配置します。" },
      { name: "順番に押印・完了", text: "各承認者が自身の枠へ押印すると完了PDFが作成されます。" },
    ],
    sections: [
      {
        heading: "日本の社内決裁にフィット",
        paragraphs: ["縦横コンパクトな決裁枠と順番承認チェーンを組み合わせ、紙の回覧と同じ感覚で進められます。"],
      },
    ],
    faqs: [
      { q: "承認枠の役職名は変更できますか？", a: "はい、2〜6枠の範囲で自由に名称を編集できます。" },
    ],
  }),
  makeEntry("ja", "wariin-split-seal", "Japan", {
    badge: "日本 • 割印・契印",
    h1: "PDFに割印・契印をオンラインで押す",
    subtitle: "1つの印影を2ページまたは全ページの右端に正確に分割配置し、ズレなく印刷・確認できます。",
    privacyNote: "分割処理はすべて端末内で完結します。",
    legalReviewNote: "[[LEGAL REVIEW: 電子文書における割印・契印の実務的扱いに関する注意書き確認]]",
    howToSteps: [
      { name: "複数ページのPDFを開く", text: "2ページ以上のPDFを読み込みます。" },
      { name: "割印を実行", text: "印影を用意し「割印 (2p split)」または全ページ分割をクリックします。" },
      { name: "プレビュー確認して保存", text: "右端のつながりプレビューを確認してダウンロードします。" },
    ],
    sections: [
      {
        heading: "ピクセル単位で隙間なく分割",
        paragraphs: ["各ページの右端かつ同一の高さにぴったり配置されるため、印刷後に並べても印影がつながります。"],
      },
    ],
    faqs: [
      { q: "2ページ以外の複数ページ契約書にも対応していますか？", a: "はい、2ページ割印と全ページ跨ぎのどちらも選べます。" },
    ],
  }),
  makeEntry("ja", "reiwa-date-pdf", "Japan", {
    badge: "日本 • 令和和暦",
    h1: "PDFに令和（和暦）の日付を追加",
    subtitle: "「令和8年…」の和暦形式や西暦形式をワンクリックで切り替え、日本語PDFへ鮮明に挿入できます。",
    privacyNote: "端末内処理でファイルは外部送信されません。",
    legalReviewNote: "[[LEGAL REVIEW: 日本語書類の日付表記に関する一般的説明の確認]]",
    howToSteps: [
      { name: "PDFを選択", text: "申請書や見積書を開きます。" },
      { name: "令和形式を選択", text: "日付項目から「令和 (Japanese Reiwa)」を選びます。" },
      { name: "保存", text: "日本語文字化けのないPDFをダウンロードします。" },
    ],
    sections: [
      {
        heading: "異体字・日本語氏名もくっきり",
        paragraphs: ["「髙橋」のような氏名や和暦表記も高解像度描画により文字化けせず埋め込まれます。"],
      },
    ],
    faqs: [
      { q: "西暦に変更することもできますか？", a: "はい、令和と西暦をいつでも切り替えられます。" },
    ],
  }),

  // ==================== KOREA (KO) ====================
  makeEntry("ko", "pdf-sign-kr", "Korea", {
    badge: "한국 • 기기 내 PDF 서명",
    h1: "무료 온라인 PDF 서명 (가입 불필요·파일 업로드 없음)",
    subtitle: "파일을 서버로 보내지 않고 브라우저에서 바로 한글 이름, 한국식 날짜(YYYY. M. D.), 서명과 도장을 추가하세요.",
    privacyNote: "직접 서명 시 파일은 기기 밖으로 전송되지 않습니다. 공인 인증서 기반 전자서명이 아닙니다.",
    legalReviewNote: "[[LEGAL REVIEW: 대한민국 전자서명법상 간편 전자서명 안내 문구 법률 검토 필요]]",
    howToSteps: [
      { name: "PDF 선택", text: "기기에서 서명할 PDF를 선택합니다." },
      { name: "서명·도장·날짜 배치", text: "(서명) 및 (인) 위치 후보를 참고해 배치합니다." },
      { name: "PDF 다운로드", text: "원본 변경 없이 서명된 PDF를 저장합니다." },
    ],
    sections: [
      {
        heading: "(서명) / (인) 자동 인식",
        paragraphs: ["문서 안의 (서명)과 (인) 표기를 자동으로 찾아 서명 또는 도장 위치를 제안합니다."],
      },
    ],
    faqs: [
      { q: "공동인증서나 금융인증서 서명을 지원하나요?", a: "아니요. 본 서비스는 간편 전자서명 및 도장 이미지 도구이며 공인 인증서 서명은 제공하지 않습니다." },
    ],
  }),
  makeEntry("ko", "pdf-stamp-kr", "Korea", {
    badge: "한국 • PDF 도장 찍기",
    h1: "PDF 도장 찍기 및 투명 배경 자동 제거",
    subtitle: "붉은 인주 도장 사진의 흰 배경을 자동 투명화하거나 개인용 원형 한글 도장을 만들어 PDF에 찍으세요.",
    privacyNote: "개인용 도장 생성은 인감등록 도장이 아니며, 모든 처리는 기기 내에서 완료됩니다.",
    legalReviewNote: "[[LEGAL REVIEW: 개인용 도장 이미지와 인감도장 구분 안내 문구 검토 필요]]",
    howToSteps: [
      { name: "PDF 열기", text: "문서를 로컬 편집기에서 엽니다." },
      { name: "도장 업로드 또는 생성", text: "인주 색상을 자동 추출하거나 한글 원형 도장을 생성합니다." },
      { name: "불투명도 조절 후 저장", text: "자연스럽게 겹쳐 보이도록 저장합니다." },
    ],
    sections: [
      {
        heading: "간인(여러 페이지 걸침 도장) 지원",
        paragraphs: ["여러 페이지 계약서의 오른쪽 가장자리에 도장을 나눠 찍는 간인 기능도 기본 포함됩니다."],
      },
    ],
    faqs: [
      { q: "도장 이미지가 서버에 저장되나요?", a: "직접 서명 모드에서는 브라우저 내부에만 저장되며 서버로 전송되지 않습니다." },
    ],
  }),
  makeEntry("ko", "company-seal-kr", "Korea", {
    badge: "한국 • 직인 넣기",
    h1: "PDF 직인 넣기 및 배경 투명화",
    subtitle: "법인·기관 직인 스캔본의 종이 배경을 제거하고 견적서, 증명서, 계약서 PDF에 깔끔하게 배치하세요.",
    privacyNote: "일반 이미지 날인 도구이며 공인 인증서 기반 전자서명이 아닙니다.",
    legalReviewNote: "[[LEGAL REVIEW: 법인 직인 이미지 사용 권한 및 내부 규정 확인 안내 검토 필요]]",
    howToSteps: [
      { name: "PDF 문서 열기", text: "직인을 넣을 문서를 선택합니다." },
      { name: "직인 이미지 정리", text: "빨강/파랑 잉크 추출로 종이 배경을 제거합니다." },
      { name: "배치 및 저장", text: "위치와 투명도를 맞춘 뒤 다운로드합니다." },
    ],
    sections: [
      {
        heading: "카카오톡으로 링크 바로 공유",
        paragraphs: ["서명 요청 시 외부 추적 SDK 없이 순수 링크를 복사해 카카오톡으로 간편하게 전달할 수 있습니다."],
      },
    ],
    faqs: [
      { q: "여러 페이지에 한 번에 직인을 넣을 수 있나요?", a: "네, 모든 페이지 적용 및 오른쪽 가장자리 간인 모두 지원합니다." },
    ],
  }),
  makeEntry("ko", "contract-quote-kr", "Korea", {
    badge: "한국 • 근로계약서·견적서",
    h1: "근로계약서·견적서 PDF 서명 및 도장",
    subtitle: "근로계약서, 견적서, 재직증명서 요청서에 한글 이름과 도장, 날짜(YYYY. M. D.)를 손쉽게 입력하세요.",
    privacyNote: "간편 전자서명 도구이며 법적 효력 요건은 문서 성격에 따라 확인하시기 바랍니다.",
    legalReviewNote: "[[LEGAL REVIEW: 근로계약서·거래문서 전자서명 법적 요건 안내 문구 검토 필요]]",
    howToSteps: [
      { name: "문서 또는 템플릿 열기", text: "PDF를 선택하거나 견적서 기본 서식을 엽니다." },
      { name: "서명·도장·날짜 입력", text: "필요한 항목을 배치하고 한글을 선명하게 입력합니다." },
      { name: "다운로드 또는 서명 요청", text: "직접 저장하거나 상대방에게 이메일로 서명을 요청합니다." },
    ],
    sections: [
      {
        heading: "한글 깨짐 없는 PDF 출력",
        paragraphs: ["김민준 등 모든 한글 성명과 단기·양력 날짜를 고해상도로 깔끔하게 삽입합니다."],
      },
    ],
    faqs: [
      { q: "견적서 기본 양식도 제공하나요?", a: "네, 템플릿 페이지에서 바로 편집기로 여는 견적서 초안을 제공합니다." },
    ],
  }),
];

export function getCountryLandingPage(
  locale: Locale,
  slug: string
): CountryLandingEntry | null {
  return (
    COUNTRY_LANDING_PAGES.find((p) => p.locale === locale && p.slug === slug) ??
    null
  );
}

export function listCountryLandingPages(locale?: Locale): CountryLandingEntry[] {
  return locale
    ? COUNTRY_LANDING_PAGES.filter((p) => p.locale === locale)
    : COUNTRY_LANDING_PAGES;
}
