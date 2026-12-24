import type { Locale } from "@/lib/i18n";

/**
 * Easy Arabic labels for backend enum values, activity types, task metadata,
 * department descriptions, subdivisions, and audit action names so ZERO awkward
 * English leaks appear when viewing the platform in Arabic.
 */

export const ACTIVITY_TYPE_LABELS: Record<Locale, Record<string, string>> = {
  en: {
    meeting: "Meeting",
    workshop: "Workshop",
    training: "Training",
    event: "Event",
    department_meeting: "Dept meeting",
    interview_day: "Interview day",
    deadline: "Deadline",
  },
  ar: {
    meeting: "اجتماع",
    workshop: "ورشة",
    training: "تدريب",
    event: "فعالية",
    department_meeting: "اجتماع قسم",
    interview_day: "يوم مقابلات",
    deadline: "موعد نهائي",
  },
};

export const TASK_CATEGORY_LABELS: Record<Locale, Record<string, string>> = {
  en: {
    planning: "Planning",
    recruitment: "Recruitment",
    rapport: "Rapport",
    evaluation: "Evaluation",
    attendance: "Attendance",
    general: "General",
  },
  ar: {
    planning: "تخطيط",
    recruitment: "توظيف",
    rapport: "تقارير",
    evaluation: "تقييم",
    attendance: "حضور",
    general: "عام",
  },
};

export const TASK_PRIORITY_LABELS: Record<Locale, Record<string, string>> = {
  en: { high: "High", medium: "Medium", low: "Low" },
  ar: { high: "مهم جداً", medium: "متوسط", low: "عادي" },
};

export const TASK_STATUS_LABELS: Record<Locale, Record<string, string>> = {
  en: { todo: "To do", in_progress: "In progress", review: "Review", done: "Done" },
  ar: { todo: "قيد الانتظار", in_progress: "قيد التنفيذ", review: "مراجعة", done: "مكتملة" },
};

export const RECURRENCE_LABELS: Record<Locale, Record<string, string>> = {
  en: { none: "One-time", weekly: "Weekly", monthly: "Monthly" },
  ar: { none: "مرة واحدة", weekly: "أسبوعياً", monthly: "شهرياً" },
};

export const REPORT_TYPE_LABELS: Record<Locale, Record<string, string>> = {
  en: {
    weekly: "Weekly",
    monthly: "Monthly",
    annual: "Annual",
    department: "Department",
    attendance: "Attendance",
    recruitment: "Recruitment",
    interview: "Interview",
    evaluation: "Evaluation",
    meeting: "Meeting",
    activity: "Activity",
    custom: "Custom",
  },
  ar: {
    weekly: "أسبوعي",
    monthly: "شهري",
    annual: "سنوي",
    department: "قسم",
    attendance: "حضور",
    recruitment: "توظيف",
    interview: "مقابلات",
    evaluation: "تقييم",
    meeting: "اجتماع",
    activity: "نشاط",
    custom: "مخصّص",
  },
};

export const REPORT_STATUS_LABELS: Record<Locale, Record<string, string>> = {
  en: { draft: "Draft", review: "In review", approved: "Approved", archived: "Archived" },
  ar: { draft: "مسودة", review: "للمراجعة", approved: "معتمد", archived: "مؤرشف" },
};

export const ATTENDANCE_STATUS_LABELS: Record<Locale, Record<string, string>> = {
  en: { present: "Present", late: "Late", justified: "Justified", absent: "Absent" },
  ar: { present: "حاضر", late: "متأخر", justified: "مبرر", absent: "غائب" },
};

export const INTERVIEW_STATUS_LABELS: Record<Locale, Record<string, string>> = {
  en: { scheduled: "Scheduled", completed: "Completed", cancelled: "Cancelled", no_show: "No show" },
  ar: { scheduled: "مبرمجة", completed: "مكتملة", cancelled: "ملغاة", no_show: "لم يحضر" },
};

export const EVAL_STATUS_LABELS: Record<Locale, Record<string, string>> = {
  en: { pending: "Pending", submitted: "Submitted", approved: "Approved" },
  ar: { pending: "قيد الانتظار", submitted: "مُرسل", approved: "معتمد" },
};

export const CAMPAIGN_STATUS_LABELS: Record<Locale, Record<string, string>> = {
  en: { draft: "Draft", open: "Open", closed: "Closed", archived: "Archived" },
  ar: { draft: "مسودة", open: "مفتوحة", closed: "مغلقة", archived: "مؤرشفة" },
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  "auth.login": "تسجيل دخول إلى المنصة",
  "system.seed": "تهيئة النظام والأقسام الرسمية الستة",
  "system.backup_exported": "تحميل نسخة احتياطية كاملة",
  "settings.updated": "تحديث إعدادات المنصة",
  "user.created": "إضافة حساب موارد بشرية جديد",
  "user.status_changed": "تغيير حالة حساب مستخدم",
  "academic_year.transitioned": "الانتقال إلى سنة دراسية جديدة",
  "department.created": "إضافة قسم جديد",
  "department.updated": "تحديث بيانات قسم",
  "member.created": "إضافة عضو جديد",
  "member.updated": "تحديث ملف عضو",
  "member.archived": "أرشفة عضو",
  "member.exported": "تصدير قائمة الأعضاء",
  "member.imported": "استيراد أعضاء من ملف",
  "activity.created": "برمجة نشاط جديد",
  "task.created": "إضافة مهمة جديدة",
  "task.updated": "تحديث مهمة",
  "task.deleted": "حذف مهمة",
  "recruitment.campaign_created": "إنشاء حملة توظيف",
  "recruitment.campaign_opened": "فتح حملة توظيف",
  "recruitment.campaign_updated": "تحديث حملة توظيف",
  "candidate.added": "إضافة مترشح جديد",
  "candidate.updated": "تحديث حالة مترشح",
  "candidate.onboarded": "تحويل مترشح مقبول إلى عضو",
  "interview.scheduled": "برمجة مقابلة توظيف",
  "interview.updated": "تسجيل تقييم مقابلة",
  "attendance.session_created": "فتح جلسة حضور جديدة",
  "attendance.session_updated": "تحديث جلسة حضور",
  "report.created": "إنشاء تقرير جديد",
  "report.updated": "حفظ تعديلات تقرير",
  "report.submitted": "إرسال تقرير للمراجعة",
  "report.approved": "اعتماد تقرير رسمي",
  "report.exported": "تصدير تقرير",
  "evaluation.campaign_created": "إطلاق دورة تقييم جديدة",
  "evaluation.updated": "حفظ تقييم عضو",
  "evaluation.approved": "اعتماد تقييم عضو",
  "alert.resolved": "إنهاء تنبيه",
  "alert.snoozed": "تأجيل تنبيه",
};

export const DEPT_DESC_AR: Record<string, string> = {
  HR: "تنظيم الموارد البشرية: التخطيط، حملات التوظيف، التقارير، وتقييم الأعضاء.",
  IT: "تطوير المواقع والتطبيقات، إدارة قواعد البيانات، والبحث والابتكار التقني.",
  ER: "جلب الرعايات والشراكات، تطوير المسار المهني، وتنظيم الزيارات الميدانية.",
  IA: "تنشيط الحياة الداخلية للنادي: الجلسات التعليمية، التنظيم الفني، والرحلات.",
  SEC: "تحرير محاضر الاجتماعات (PV)، متابعة الطلبات الإدارية، والبحث والتطوير.",
  MKT: "الإنتاج المرئي، التصميم الجرافيكي، البحث والتطوير، وإدارة صفحات التواصل.",
};

export const SUBDIVISION_AR: Record<string, string> = {
  Planning: "التخطيط",
  Recruitment: "التوظيف",
  Rapport: "التقارير",
  Evaluation: "التقييم",
  Development: "التطوير والبرمجة",
  Database: "قواعد البيانات",
  "Research and Creation": "البحث والإبداع",
  "Sponsorship and Partnership": "الرعاية والشراكات",
  "Career Development and Opportunities": "التطوير المهني والفرص",
  "Company Visits and Explorations": "الزيارات والاستكشاف",
  Edufan: "Edufan (تعليم وترفيه)",
  "Organize Art": "Organize Art (تنظيم فني)",
  "Trail and Joy": "Trail and Joy (رحلات وأنشطة)",
  PV: "محاضر الاجتماعات (PV)",
  "Research and Development": "البحث والتطوير",
  Demands: "الطلبات الإدارية",
  Production: "الإنتاج والتصوير",
  Designers: "التصميم",
  "Social Media Managers": "إدارة التواصل الاجتماعي",
};

export const CRITERIA_AR: Record<string, { label: string; description: string }> = {
  attendance: { label: "الحضور والالتزام بالوقت", description: "الانتظام في الحضور (لا تُحتسب الغيابات المبررة سلباً)." },
  commitment: { label: "الجدية والمسؤولية", description: "احترام المهام المسندة والمواعيد النهائية." },
  participation: { label: "المشاركة والمبادرة", description: "التفاعل الإيجابي في الاجتماعات والورشات والفعاليات." },
  teamwork: { label: "العمل الجماعي والتواصل", description: "التعاون والرد السريع ومساعدة بقية الفريق." },
  skill_growth: { label: "جودة العمل وتطور المهارات", description: "تحسن الأداء وجودة المخرجات داخل القسم." },
};

export function labelAudit(action: string, fallbackSummary: string, locale: Locale): string {
  if (locale === "ar") {
    return AUDIT_ACTION_LABELS[action] || fallbackSummary;
  }
  return fallbackSummary;
}

export function labelSubdivision(name: string, locale: Locale): string {
  if (locale === "ar") return SUBDIVISION_AR[name] || name;
  return name;
}

export function labelDeptDesc(code: string, fallback: string | null, locale: Locale): string | null {
  if (locale === "ar" && DEPT_DESC_AR[code]) return DEPT_DESC_AR[code];
  return fallback;
}
