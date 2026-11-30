import type { Locale } from "@/config/site";

export interface TemplateEntry {
  slug: string;
  locale: Locale;
  market: string;
  draft: true;
  title: string;
  subtitle: string;
  pdfFilename: string;
  /** ASCII-safe skeleton heading & lines rendered into a clean client-side PDF */
  pdfHeading: string;
  pdfSubtitle: string;
  pdfLines: string[];
  legalReviewNote: string;
  faqs: Array<{ q: string; a: string }>;
}

export const COUNTRY_TEMPLATES: TemplateEntry[] = [
  // India (EN + HI)
  {
    slug: "in-rent-agreement",
    locale: "en",
    market: "India",
    draft: true,
    title: "Rent Agreement Skeleton (India — Plain Draft, No E-Stamp)",
    subtitle: "Plain starter residential rent agreement skeleton to fill and sign locally. Does NOT include government e-stamp paper.",
    pdfFilename: "india-rent-agreement-draft.pdf",
    pdfHeading: "RESIDENTIAL RENT AGREEMENT (PLAIN DRAFT SKELETON)",
    pdfSubtitle: "Note: Plain draft only. Stamp duty / e-stamp / registration requirements vary by state.",
    pdfLines: [
      "This Rent Agreement draft is made on Date: ______________ at Place: ______________",
      "Between Landlord (Name & Address): ________________________________________",
      "And Tenant (Name & Address): ______________________________________________",
      "Premises Address: _________________________________________________________",
      "Monthly Rent (INR): ______________   Security Deposit (INR): ______________",
      "Tenancy Period: From ______________ to ______________ (11 months / custom)",
      "",
      "Landlord Signature: ______________________    Tenant Signature: ______________________",
      "Date: ______________   Place: ______________",
    ],
    legalReviewNote: "[[LEGAL REVIEW: Plain India rent agreement skeleton only — stamp duty, e-stamp paper, and state tenancy law review required before publishing.]]",
    faqs: [
      { q: "Does this template include government e-stamp paper?", a: "No. This is strictly a plain starter skeleton without e-stamp paper or notarisation." },
    ],
  },
  {
    slug: "in-noc",
    locale: "hi",
    market: "India",
    draft: true,
    title: "अनापत्ति प्रमाणपत्र (NOC) पीडीएफ टेम्पलेट — भारत",
    subtitle: "सामान्य अनापत्ति प्रमाणपत्र (No Objection Certificate) का सादा ड्राफ्ट सीधे एडिटर में खोलें और हस्ताक्षर करें।",
    pdfFilename: "india-noc-draft.pdf",
    pdfHeading: "NO OBJECTION CERTIFICATE (NOC) — DRAFT SKELETON",
    pdfSubtitle: "Fill details, add signature, date, and place on-device.",
    pdfLines: [
      "Date: ______________   Place: ______________",
      "To Whom It May Concern,",
      "I / We, ________________________________________, hereby state that I / we have",
      "no objection to ___________________________________________________________",
      "for the purpose of ________________________________________________________.",
      "",
      "Signature of Issuer: ______________________",
      "Name: ______________________   Designation / Contact: ______________________",
    ],
    legalReviewNote: "[[LEGAL REVIEW: भारत में NOC प्रारूप और विशिष्ट संस्थागत आवश्यकताओं की समीक्षा लंबित]]",
    faqs: [
      { q: "क्या मैं इसे बिना अपलोड किए भर सकता हूँ?", a: "हाँ, PDF आपके ब्राउज़र में ही बनता है और वहीं हस्ताक्षरित होता है।" },
    ],
  },
  {
    slug: "in-leave-application",
    locale: "en",
    market: "India",
    draft: true,
    title: "Leave Application PDF Template (India)",
    subtitle: "Clean one-page office or college leave application ready to fill, add Date & Place, and sign locally.",
    pdfFilename: "india-leave-application.pdf",
    pdfHeading: "LEAVE APPLICATION",
    pdfSubtitle: "Fill fields and sign directly on your device.",
    pdfLines: [
      "Date: ______________   Place: ______________",
      "To: ________________________________________ (Manager / Principal)",
      "Subject: Application for Leave from ______________ to ______________",
      "Dear Sir / Madam,",
      "I kindly request leave for ______ day(s) due to ____________________________.",
      "I will resume duties on ______________. Thank you for your consideration.",
      "",
      "Signature of Applicant: ______________________",
      "Name: ______________________   Employee / Roll ID: ______________________",
    ],
    legalReviewNote: "[[LEGAL REVIEW: General leave application starter draft check.]]",
    faqs: [
      { q: "Is an account required to use this template?", a: "No. Clicking Open in Editor generates the PDF locally in your browser." },
    ],
  },

  // Pakistan (UR)
  {
    slug: "pk-leave-admission",
    locale: "ur",
    market: "Pakistan",
    draft: true,
    title: "رخصت / داخلہ درخواست پی ڈی ایف ٹیمپلیٹ — پاکستان",
    subtitle: "تعلیمی اداروں اور دفاتر کے لیے سادہ درخواست فارم براہِ راست ایڈیٹر میں کھول کر دستخط اور تاریخ شامل کریں۔",
    pdfFilename: "pakistan-leave-admission-application.pdf",
    pdfHeading: "LEAVE / ADMISSION APPLICATION (PAKISTAN DRAFT)",
    pdfSubtitle: "Fill in Urdu or English, add signature, date, and place locally.",
    pdfLines: [
      "Date: ______________   Place: ______________",
      "To: ________________________________________ (Principal / HR Manager)",
      "Subject: Application for Leave / Admission _________________________________",
      "Applicant Name: ___________________________________________________________",
      "CNIC / Roll No. (optional): _______________________________________________",
      "Details / Reason: _________________________________________________________",
      "",
      "Signature: ______________________   Date: ______________",
    ],
    legalReviewNote: "[[LEGAL REVIEW: پاکستان کے تعلیمی و دفتری درخواست فارم کے عمومی متن کا جائزہ]]",
    faqs: [
      { q: "کیا اس پر اردو میں نام اور ہجری تاریخ لکھی جا سکتی ہے؟", a: "جی ہاں، ایڈیٹر میں اردو متن اور تقریباً ہجری تاریخ دونوں شامل کی جا سکتی ہیں۔" },
    ],
  },

  // Bangladesh (BN)
  {
    slug: "bd-job-application",
    locale: "bn",
    market: "Bangladesh",
    draft: true,
    title: "চাকরির আবেদনপত্র কভার পিডিএফ টেমপ্লেট — বাংলাদেশ",
    subtitle: "চাকরির আবেদনের সাধারণ কভার লেটার সরাসরি ব্রাউজারে তৈরি করে বাংলা নাম, তারিখ ও স্বাক্ষর যোগ করুন।",
    pdfFilename: "bangladesh-job-application-cover.pdf",
    pdfHeading: "JOB APPLICATION COVER LETTER (DRAFT)",
    pdfSubtitle: "Fill in Bengali or English, add signature and date locally.",
    pdfLines: [
      "Date: ______________   Place: ______________",
      "To: The Hiring Manager / HR Department, ___________________________________",
      "Subject: Application for the post of ______________________________________",
      "Dear Sir / Madam,",
      "In response to your vacancy notice, I am applying for the above position.",
      "My brief qualifications and CV are attached for your kind consideration.",
      "",
      "Signature of Applicant: ______________________",
      "Name: ______________________   Phone / Email: ______________________",
    ],
    legalReviewNote: "[[LEGAL REVIEW: বাংলাদেশে চাকরির আবেদনপত্রের সাধারণ কাঠামো পর্যালোচনা]]",
    faqs: [
      { q: "এতে কি বাংলা সংখ্যা (০-৯) ও বঙ্গাব্দ তারিখ বসানো যাবে?", a: "হ্যাঁ, এডিটরে তারিখ ফিল্ড থেকে বঙ্গাব্দ ও ০-৯ সংখ্যা নির্বাচন করা যায়।" },
    ],
  },

  // Japan (JA)
  {
    slug: "jp-ringisho",
    locale: "ja",
    market: "Japan",
    draft: true,
    title: "稟議書 PDFテンプレート（決裁欄付き・無料）",
    subtitle: "社内の稟議・決裁フローに使えるシンプルな稟議書ひな形。エディタで「担当・課長・部長」決裁欄をすぐ配置できます。",
    pdfFilename: "ringisho-template.pdf",
    pdfHeading: "RINGISHO (INTERNAL APPROVAL DRAFT)",
    pdfSubtitle: "Place Japan 決裁欄 (担当/課長/部長) boxes in top-right via the editor.",
    pdfLines: [
      "Date (Reiwa / Gregorian): ______________   Department: ___________________",
      "Applicant: ______________________________",
      "Subject / Proposal Title: _________________________________________________",
      "Purpose & Background: _____________________________________________________",
      "Estimated Budget / Cost: __________________________________________________",
      "Schedule / Implementation Plan: ___________________________________________",
      "",
      "Approval Stamp Boxes (決裁欄):  [ 担当 ]   [ 課長 ]   [ 部長 ]",
    ],
    legalReviewNote: "[[LEGAL REVIEW: 日本の社内稟議書ひな形の一般的免責表現を確認してください]]",
    faqs: [
      { q: "複数名への順番承認にも使えますか？", a: "はい、承認依頼画面から担当→課長→部長の順番で押印依頼できます。" },
    ],
  },
  {
    slug: "jp-seikyusho",
    locale: "ja",
    market: "Japan",
    draft: true,
    title: "請求書 PDFテンプレート（押印・令和日付対応）",
    subtitle: "個人事業主・中小企業向けのシンプルな請求書ひな形。ブラウザ内で角印や認印を押してそのまま書き出せます。",
    pdfFilename: "seikyusho-template.pdf",
    pdfHeading: "INVOICE / SEIKYUSHO (DRAFT SKELETON)",
    pdfSubtitle: "Verify qualified invoice (インボイス制度) fields as needed for your business.",
    pdfLines: [
      "Issue Date: ______________   Invoice No.: ______________",
      "Bill To: ______________________________________________",
      "Issuer / Company: _____________________________________   (Seal / 印)",
      "Registration No. (optional): T-_______________________",
      "Total Amount (JPY): ___________________   Due Date: ______________",
      "Bank Transfer Details: ________________________________________________",
    ],
    legalReviewNote: "[[LEGAL REVIEW: インボイス制度（適格請求書）記載要件は事業者ごとの確認が必要です]]",
    faqs: [
      { q: "インボイス制度の登録番号も入力できますか？", a: "はい、テキスト項目で自由に追記できます。" },
    ],
  },
  {
    slug: "jp-mitsumorisho",
    locale: "ja",
    market: "Japan",
    draft: true,
    title: "見積書 PDFテンプレート（押印・無料）",
    subtitle: "シンプルな見積書ひな形をエディタで開き、日付・金額・印鑑をローカルで追加できます。",
    pdfFilename: "mitsumorisho-template.pdf",
    pdfHeading: "QUOTATION / MITSUMORISHO (DRAFT SKELETON)",
    pdfSubtitle: "Edit amounts, add Reiwa date and seal locally.",
    pdfLines: [
      "Date: ______________   Valid Until: ______________",
      "Client: ______________________________________________",
      "Issuer: ______________________________________________   (Seal / 印)",
      "Project / Item Summary: _______________________________________________",
      "Subtotal: ______________   Tax: ______________   Total: ______________",
      "Remarks / Delivery Terms: _____________________________________________",
    ],
    legalReviewNote: "[[LEGAL REVIEW: 見積書ひな形の一般的注意書き確認]]",
    faqs: [
      { q: "PDFはサーバーに送信されますか？", a: "いいえ、端末内で生成・編集・保存が完結します。" },
    ],
  },

  // Korea (KO)
  {
    slug: "kr-quotation",
    locale: "ko",
    market: "Korea",
    draft: true,
    title: "견적서 PDF 템플릿 (도장·직인 무료)",
    subtitle: "간편하게 작성하고 직인이나 개인 도장을 찍어 저장할 수 있는 기본 견적서 초안입니다.",
    pdfFilename: "kr-quotation-draft.pdf",
    pdfHeading: "QUOTATION / GYEONJEOKSEO (DRAFT)",
    pdfSubtitle: "Fill Korean text, date (YYYY. M. D.), and place seal locally.",
    pdfLines: [
      "Date: ______________   Quote No.: ______________",
      "Recipient / Client: _______________________________________________",
      "Supplier / Company: ______________________________________  (Seal / 인)",
      "Item & Description: _______________________________________________",
      "Supply Price (KRW): ______________   VAT: ______________   Total: ______________",
      "Validity & Notes: _________________________________________________",
    ],
    legalReviewNote: "[[LEGAL REVIEW: 대한민국 거래 견적서 일반 양식 안내 검토 필요]]",
    faqs: [
      { q: "도장 배경을 투명하게 해서 찍을 수 있나요?", a: "네, 도장 도구에서 붉은 인주 배경 자동 제거를 지원합니다." },
    ],
  },
  {
    slug: "kr-employment-cert-request",
    locale: "ko",
    market: "Korea",
    draft: true,
    title: "재직증명서 발급 신청서 PDF 템플릿",
    subtitle: "사내 인사팀에 제출하는 재직증명서 발급 요청서 초안을 바로 열어 서명하고 제출하세요.",
    pdfFilename: "kr-employment-cert-request.pdf",
    pdfHeading: "EMPLOYMENT CERTIFICATE REQUEST (DRAFT)",
    pdfSubtitle: "Fill applicant details, date, and signature locally.",
    pdfLines: [
      "Request Date: ______________",
      "Applicant Name: ______________________   Department / Title: ______________________",
      "Employee ID: ______________________   Contact: ______________________",
      "Purpose of Certificate: _______________________________________________________",
      "Number of Copies: ________   Language: Korean / English",
      "",
      "Applicant Signature / Seal: ______________________ (서명 / 인)",
    ],
    legalReviewNote: "[[LEGAL REVIEW: 사내 증명서 신청서 일반 서식 검토 필요]]",
    faqs: [
      { q: "모바일에서도 작성할 수 있나요?", a: "네, 스마트폰 브라우저에서 바로 손글씨 서명 후 저장할 수 있습니다." },
    ],
  },

  // China (ZH-HANS)
  {
    slug: "cn-quotation",
    locale: "zh-Hans",
    market: "China",
    draft: true,
    title: "报价单 PDF 模板（支持本地盖章与签字）",
    subtitle: "简洁通用的商业报价单草稿，点击即可在本地浏览器打开、填写金额并加盖印章图片。",
    pdfFilename: "cn-quotation-draft.pdf",
    pdfHeading: "COMMERCIAL QUOTATION (DRAFT SKELETON)",
    pdfSubtitle: "Fill details in Chinese/English, add seal image & date locally.",
    pdfLines: [
      "Date: ______________   Quote No.: ______________",
      "Customer / Client: ____________________________________________________",
      "Supplier: ______________________________________________   (Seal / 盖章)",
      "Product / Service Summary: ____________________________________________",
      "Subtotal (CNY): ______________   Tax: ______________   Total: ______________",
      "Validity & Payment Terms: _____________________________________________",
      "",
      "Prepared By (签字): ______________________   Date: ______________",
    ],
    legalReviewNote: "[[LEGAL REVIEW: 商业报价单模板免责及非 CA 电子签章说明需法务审核]]",
    faqs: [
      { q: "可以直接加盖公司印章图片或骑缝章吗？", a: "可以，打开编辑器后即可上传印章自动去底或使用骑缝章功能（仅限通用图像，非 CA 认证签章）。" },
    ],
  },
];

export function getTemplateEntry(
  locale: Locale,
  slug: string
): TemplateEntry | null {
  return (
    COUNTRY_TEMPLATES.find((t) => t.locale === locale && t.slug === slug) ?? null
  );
}

export function listTemplateEntries(locale?: Locale): TemplateEntry[] {
  return locale
    ? COUNTRY_TEMPLATES.filter((t) => t.locale === locale)
    : COUNTRY_TEMPLATES;
}
