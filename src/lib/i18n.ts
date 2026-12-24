export type Locale = "en" | "ar";

export const LOCALE_COOKIE = "hoi_hr_lang";

export interface Translations {
  // Brand & common
  clubName: string;
  controlRoom: string;
  university: string;
  tagline: string;
  academicYear: string;
  refresh: string;
  live: string;
  searchPlaceholder: string;
  quickJump: string;
  quickJumpDesc: string;
  quickJumpInput: string;
  records: string;
  pages: string;
  signOut: string;
  demoModeTitle: string;
  demoModeSub: string;
  dbSynced: string;
  switchLangLabel: string;
  toggleTheme: string;
  openMenu: string;
  closeNav: string;
  cancel: string;
  save: string;
  saveChanges: string;
  saving: string;
  loading: string;
  allClear: string;
  open: string;
  close: string;
  add: string;
  edit: string;
  delete: string;
  archive: string;
  restore: string;
  back: string;
  submit: string;
  approve: string;
  optional: string;
  actions: string;
  status: string;
  department: string;
  subdivision: string;
  role: string;
  email: string;
  phone: string;
  fullName: string;
  notes: string;

  // Roles
  roles: {
    admin: string;
    manager: string;
    member: string;
  };

  // Nav groups
  navGroups: {
    workspace: string;
    operations: string;
    tools: string;
  };

  // Nav items
  nav: {
    overview: string;
    alerts: string;
    members: string;
    departments: string;
    planning: string;
    recruitment: string;
    rapport: string;
    evaluation: string;
    attendance: string;
    analytics: string;
    archives: string;
    ai: string;
    settings: string;
    help: string;
  };

  // Login page
  login: {
    badge: string;
    heroTitle: string;
    heroDesc: string;
    title: string;
    subtitle: string;
    emailLabel: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    submitBtn: string;
    submittingBtn: string;
    demoTitle: string;
    demoDesc: string;
    applicantPrompt: string;
    applicantLink: string;
    errorDefault: string;
    errorNetwork: string;
  };

  // Overview page
  overview: {
    title: string;
    subtitleSuffix: (count: number, depts: number, year: string) => string;
    todoTitle: string;
    todoDescActive: string;
    todoDescEmpty: string;
    openInbox: string;
    allClearDesc: string;
    quickOpsTitle: string;
    quickOpsDesc: string;
    scanQr: string;
    addMember: string;
    recruitmentBtn: string;
    newReport: string;
    attendanceRate: string;
    pendingEvaluations: string;
    reportsInReview: string;
    upcomingInterviews: string;
    aiBanner: string;
    candidates: string;
    accepted: string;
    finalReview: string;
    scheduled: string;
    openPipeline: string;
    departmentsTitle: string;
    departmentsDesc: string;
    manage: string;
    upcomingTitle: string;
    upcomingDesc: string;
    calendar: string;
    noUpcoming: string;
    recentActivityTitle: string;
    recentActivityDesc: string;
    auditLog: string;
    binome: string;
  };

  // Alerts
  alerts: {
    title: string;
    desc: string;
    allOpen: string;
    high: string;
    medium: string;
    info: string;
    checking: string;
    emptyDesc: string;
    snooze: string;
    resolve: string;
    severityLabels: Record<"high" | "medium" | "info", string>;
  };

  // Members
  members: {
    title: string;
    desc: string;
    searchPlaceholder: string;
    allDepts: string;
    allStatuses: string;
    importBtn: string;
    addBtn: string;
    colMember: string;
    colDept: string;
    colRole: string;
    colStatus: string;
    colAttendance: string;
    colContact: string;
    profileBtn: string;
    missingEmail: string;
    missingPhone: string;
    noMatchTitle: string;
    noMatchDesc: string;
    recordsCount: (n: number) => string;
    statuses: Record<string, string>;
  };

  // Departments
  departments: {
    title: string;
    desc: string;
    staffingVsTarget: string;
    probation: string;
    attendance: string;
    subdivisions: string;
    viewMembers: (code: string) => string;
    names: Record<string, string>;
  };

  // Planning
  planning: {
    title: string;
    desc: string;
    scheduleActivity: string;
    newTask: string;
    tabTasks: string;
    tabBoard: string;
    tabCalendar: string;
    unassigned: string;
    attendanceSession: string;
    emptyBoard: string;
  };

  // Recruitment
  recruitment: {
    title: string;
    desc: string;
    copyLink: string;
    publicForm: string;
    scheduleInterview: string;
    newCampaign: string;
    testMode: string;
    tabPipeline: string;
    tabCandidates: string;
    tabInterviews: string;
    tabResults: string;
    duplicate: string;
    onboarded: string;
    onboardBtn: string;
    viewMember: string;
    scoreInterview: string;
    viewScorecard: string;
    reviewBtn: string;
    binomesTitle: string;
    scheduleTitle: string;
    resultsTitle: string;
    resultsDesc: string;
    stages: Record<string, string>;
  };

  // Rapport
  rapport: {
    title: string;
    desc: string;
    newReport: string;
    useTemplate: string;
    allReports: string;
    insertBlock: string;
    submitReview: string;
    printPdf: string;
    liveData: string;
  };

  // Evaluation
  evaluation: {
    title: string;
    desc: string;
    newCycle: string;
    approved: string;
    submitted: string;
    pending: string;
    colMember: string;
    colAttendance: string;
    colScore: string;
    evaluateBtn: string;
    reviewBtn: string;
    justifiedNote: string;
  };

  // Attendance
  attendance: {
    title: string;
    desc: string;
    openSession: string;
    openForScans: string;
    closed: string;
    present: string;
    late: string;
    justified: string;
    absent: string;
    scanQr: string;
    viewLog: string;
    scannerTitle: string;
    scannerDesc: string;
    startCamera: string;
    stopCamera: string;
    checkIn: string;
    rosterTitle: string;
    rosterDesc: string;
    closeSession: string;
    reopenSession: string;
    quickHint: string;
  };

  // Analytics
  analytics: {
    title: string;
    descPrefix: string;
    activeMembers: string;
    fairAttendance: string;
    candidates: string;
    evalCompletion: string;
    deptChartTitle: string;
    deptChartDesc: string;
    pipelineChartTitle: string;
    pipelineChartDesc: string;
    evalChartTitle: string;
    current: string;
    target: string;
  };

  // Archives
  archives: {
    title: string;
    desc: string;
    yearsTitle: string;
    yearsDesc: string;
    membersTitle: string;
    membersDesc: string;
    active: string;
    archived: string;
    emptyTitle: string;
    emptyDesc: string;
  };

  // AI
  ai: {
    title: string;
    desc: string;
    localBadge: string;
    placeholder: string;
    askBtn: string;
    thinking: string;
    welcome: string;
    suggestions: string[];
  };

  // Settings
  settings: {
    title: string;
    desc: string;
    modeTitle: string;
    modeDesc: string;
    testModeTitle: string;
    testModeDesc: string;
    backupTitle: string;
    backupDesc: string;
    exportBackup: string;
    yearTitle: string;
    yearDesc: string;
    newYear: string;
    usersTitle: string;
    usersDesc: string;
    addUser: string;
    auditTitle: string;
    auditDesc: string;
    on: string;
    off: string;
  };

  // Help
  help: {
    title: string;
    desc: string;
    guides: Array<{ title: string; href: string; steps: string[] }>;
  };

  // Public apply
  apply: {
    badge: string;
    loading: string;
    unavailableTitle: string;
    unavailableDesc: string;
    closedMsg: string;
    receivedTitle: string;
    receivedDesc: string;
    reference: string;
    faculty: string;
    level: string;
    firstChoice: string;
    secondChoice: string;
    none: string;
    motivation: string;
    motivationPlaceholder: string;
    skills: string;
    skillsPlaceholder: string;
    availability: string;
    availabilityPlaceholder: string;
    privacyNote: string;
    submitBtn: string;
    submittingBtn: string;
  };
}

export const DICT: Record<Locale, Translations> = {
  en: {
    clubName: "House of Ideas",
    controlRoom: "HR Control Room",
    university: "University of Algiers 3",
    tagline: "Turning your ideas into projects",
    academicYear: "Academic year",
    refresh: "Refresh",
    live: "Live",
    searchPlaceholder: "Search members, candidates, pages…",
    quickJump: "Quick jump",
    quickJumpDesc: "Search members, recruitment candidates, reports, or navigate directly to a module.",
    quickJumpInput: "Type a name, code (e.g. HOI-2026-001 or IT.01), or page…",
    records: "Records",
    pages: "Pages",
    signOut: "Sign out",
    demoModeTitle: "Demo & test mode",
    demoModeSub: "Sample data · safe to explore",
    dbSynced: "Database synced",
    switchLangLabel: "العربية",
    toggleTheme: "Toggle color theme",
    openMenu: "Open menu",
    closeNav: "Close navigation",
    cancel: "Cancel",
    save: "Save",
    saveChanges: "Save changes",
    saving: "Saving…",
    loading: "Loading…",
    allClear: "All clear",
    open: "Open",
    close: "Close",
    add: "Add",
    edit: "Edit",
    delete: "Delete",
    archive: "Archive",
    restore: "Restore",
    back: "Back",
    submit: "Submit",
    approve: "Approve",
    optional: "optional",
    actions: "Actions",
    status: "Status",
    department: "Department",
    subdivision: "Subdivision",
    role: "Role",
    email: "Email",
    phone: "Phone",
    fullName: "Full name",
    notes: "Notes",
    roles: { admin: "HR Administrator", manager: "HR Manager", member: "HR Member" },
    navGroups: { workspace: "Workspace", operations: "HR operations", tools: "Supporting tools" },
    nav: {
      overview: "Overview",
      alerts: "Alerts",
      members: "Members",
      departments: "Departments",
      planning: "Planning",
      recruitment: "Recruitment",
      rapport: "Rapport",
      evaluation: "Evaluation",
      attendance: "Attendance",
      analytics: "Analytics",
      archives: "Archives",
      ai: "AI Assistant",
      settings: "Settings",
      help: "Help",
    },
    login: {
      badge: "Authorized HR department workspace",
      heroTitle: "House of Ideas HR Control Room",
      heroDesc:
        "Centralize members, all six club departments, planning, recruitment campaigns, QR attendance, structured reports, and semester evaluations — designed for student-friendly simplicity.",
      title: "Sign in",
      subtitle: "Restricted exclusively to authorized House of Ideas HR members.",
      emailLabel: "Email address",
      passwordLabel: "Password",
      passwordPlaceholder: "Enter your password",
      submitBtn: "Enter HR workspace",
      submittingBtn: "Signing in…",
      demoTitle: "Demo accounts (sample environment)",
      demoDesc: "Click a role below to prefill credentials for testing permissions:",
      applicantPrompt: "Applicants looking to join the club?",
      applicantLink: "Open public application form",
      errorDefault: "Invalid email or password.",
      errorNetwork: "Could not reach the server. Please try again.",
    },
    overview: {
      title: "Overview",
      subtitleSuffix: (count, depts, year) => `${count} active members across ${depts} departments · ${year} mandate.`,
      todoTitle: "To do",
      todoDescActive: "What needs a person today, prioritized by severity",
      todoDescEmpty: "Nothing waiting on the HR team",
      openInbox: "Open inbox",
      allClearDesc: "No overdue tasks, duplicate applications, or pending approvals right now.",
      quickOpsTitle: "Quick operations",
      quickOpsDesc: "Jump straight into daily HR tasks",
      scanQr: "Scan QR",
      addMember: "Add member",
      recruitmentBtn: "Recruitment",
      newReport: "New report",
      attendanceRate: "Attendance rate",
      pendingEvaluations: "Pending evaluations",
      reportsInReview: "Reports in review",
      upcomingInterviews: "Upcoming interviews",
      aiBanner: "Ask the live data HR Assistant for summaries & drafts",
      candidates: "candidates",
      accepted: "accepted",
      finalReview: "final review",
      scheduled: "scheduled",
      openPipeline: "Open pipeline",
      departmentsTitle: "Departments",
      departmentsDesc: "Active members vs target headcount",
      manage: "Manage",
      upcomingTitle: "Upcoming schedule",
      upcomingDesc: "Next interviews and club meetings",
      calendar: "Calendar",
      noUpcoming: "No upcoming events scheduled.",
      recentActivityTitle: "Recent HR activity",
      recentActivityDesc: "Latest recorded administrative actions",
      auditLog: "Audit log",
      binome: "Binome",
    },
    alerts: {
      title: "Alerts",
      desc: "Actionable operational checks computed directly from the live database — duplicates, unscheduled interviews, overdue tasks, missing attendance, and pending reviews.",
      allOpen: "All open",
      high: "High",
      medium: "Medium",
      info: "Info",
      checking: "Checking data integrity…",
      emptyDesc: "No open alerts match this filter. The control room automatically raises new ones whenever action is needed.",
      snooze: "Snooze 3d",
      resolve: "Resolve",
      severityLabels: { high: "High", medium: "Medium", info: "Info" },
    },
    members: {
      title: "Members",
      desc: "Unified directory across all six House of Ideas departments. Ordinary members exist as managed records without requiring platform accounts.",
      searchPlaceholder: "Search by name, code, email, or role…",
      allDepts: "All departments",
      allStatuses: "All statuses",
      importBtn: "Import",
      addBtn: "Add member",
      colMember: "Member",
      colDept: "Department",
      colRole: "Role",
      colStatus: "Status",
      colAttendance: "Attendance",
      colContact: "Contact",
      profileBtn: "Profile",
      missingEmail: "Missing email",
      missingPhone: "Missing phone",
      noMatchTitle: "No matching members",
      noMatchDesc: "Try clearing filters or add a new club member record.",
      recordsCount: (n) => `${n} record${n === 1 ? "" : "s"}`,
      statuses: { active: "Active", probation: "Probation", inactive: "Inactive", alumni: "Alumni", archived: "Archived" },
    },
    departments: {
      title: "Departments",
      desc: "Official House of Ideas organizational structure — six departments and their subdivisions. Authorized admins can update targets and teams without editing code.",
      staffingVsTarget: "Staffing vs target",
      probation: "probation",
      attendance: "Attendance",
      subdivisions: "Subdivisions",
      viewMembers: (code) => `View ${code} members`,
      names: {
        HR: "Human Resources",
        IT: "Information Technologies",
        ER: "External Relations",
        IA: "Internal Activities",
        SEC: "Secretariat",
        MKT: "Marketing",
      },
    },
    planning: {
      title: "Planning",
      desc: "Coordinate club meetings, workshops, interview days, deadlines, and HR tasks — seamlessly linked to attendance sessions.",
      scheduleActivity: "Schedule activity",
      newTask: "New task",
      tabTasks: "Tasks list",
      tabBoard: "Board",
      tabCalendar: "Schedule & events",
      unassigned: "Unassigned",
      attendanceSession: "Attendance session",
      emptyBoard: "Empty",
    },
    recruitment: {
      title: "Recruitment",
      desc: "VIC-style recruitment control room: candidate routing, HR + Partner binome pairing, structured scorecards, and 1-click onboarding.",
      copyLink: "Copy form link",
      publicForm: "Public form",
      scheduleInterview: "Schedule interview",
      newCampaign: "New campaign",
      testMode: "Test mode",
      tabPipeline: "Pipeline",
      tabCandidates: "Candidates",
      tabInterviews: "Interviews & binomes",
      tabResults: "Results & onboard",
      duplicate: "Duplicate",
      onboarded: "Onboarded",
      onboardBtn: "Onboard to member",
      viewMember: "View member profile",
      scoreInterview: "Score interview",
      viewScorecard: "View scorecard",
      reviewBtn: "Review",
      binomesTitle: "Interviewer binomes (HR + Partner department)",
      scheduleTitle: "Interview schedule & scorecards",
      resultsTitle: "Accepted candidates & member onboarding",
      resultsDesc: "Human-approved final decisions. Convert accepted candidates directly into official club member records without re-entering data.",
      stages: {
        received: "Received",
        screening: "Screening",
        shortlisted: "Shortlisted",
        interview_scheduled: "Interview scheduled",
        interview_completed: "Interview completed",
        final_review: "Final review",
        accepted: "Accepted",
        waitlisted: "Waiting list",
        rejected: "Rejected",
      },
    },
    rapport: {
      title: "Rapport",
      desc: "Structured HR document editor with live House of Ideas data blocks, review/approval workflow, and branded DOCX / Excel / CSV / Print exports.",
      newReport: "New report",
      useTemplate: "Use template",
      allReports: "All reports",
      insertBlock: "Insert block",
      submitReview: "Submit review",
      printPdf: "Print / PDF",
      liveData: "Live data",
    },
    evaluation: {
      title: "Evaluation",
      desc: "Fair, transparent university-club evaluations connected directly to live attendance (justified absences never penalize members).",
      newCycle: "New evaluation cycle",
      approved: "approved",
      submitted: "submitted",
      pending: "pending",
      colMember: "Member",
      colAttendance: "Attendance context",
      colScore: "Weighted score",
      evaluateBtn: "Evaluate",
      reviewBtn: "Review",
      justifiedNote: "justified",
    },
    attendance: {
      title: "Attendance & QR check-in",
      desc: "ETIC-inspired attendance engine integrated across Members, Rapport, Evaluations, and Analytics. Supports mobile camera QR scans with duplicate prevention.",
      openSession: "Open session",
      openForScans: "Open for scans",
      closed: "Closed",
      present: "Present",
      late: "Late",
      justified: "Justified",
      absent: "Absent",
      scanQr: "Scan QR",
      viewLog: "View log",
      scannerTitle: "QR Scanner",
      scannerDesc: "Scan with phone/laptop camera or paste a member code / QR token.",
      startCamera: "Start camera scanner",
      stopCamera: "Stop camera",
      checkIn: "Check in",
      rosterTitle: "Member roster & manual check-in",
      rosterDesc: "Mark late arrivals or justified absences (excluded from evaluation penalties).",
      closeSession: "Close session",
      reopenSession: "Reopen session",
      quickHint: "Quick buttons: P = Present · L = Late · J = Justified absence · A = Absent",
    },
    analytics: {
      title: "Analytics",
      descPrefix: "Every figure is computed live from stored House of Ideas records",
      activeMembers: "Active & probation members",
      fairAttendance: "Fair attendance rate",
      candidates: "Recruitment candidates",
      evalCompletion: "Evaluation completion",
      deptChartTitle: "Department headcount vs target",
      deptChartDesc: "Active + probation members compared to planned capacity",
      pipelineChartTitle: "Recruitment pipeline distribution",
      pipelineChartDesc: "Candidates by stage across current campaigns",
      evalChartTitle: "Evaluation workflow status",
      current: "Current",
      target: "Target",
    },
    archives: {
      title: "Archives",
      desc: "Preserving House of Ideas organizational knowledge across academic years — alumni, former mandates, and historical records.",
      yearsTitle: "Academic years",
      yearsDesc: "Transition seamlessly between mandates without losing history.",
      membersTitle: "Alumni & archived members",
      membersDesc: "Restore records cleanly if a former member returns.",
      active: "Active",
      archived: "Archived",
      emptyTitle: "No archived members",
      emptyDesc: "Members you archive or graduate to alumni appear safely here.",
    },
    ai: {
      title: "AI Assistant",
      desc: "Privacy-safe, data-grounded HR helper. Works out of the box locally with live SQLite data, and optionally connects to Gemini, OpenAI, or Ollama.",
      localBadge: "Local Live Data Engine",
      placeholder: "Ask about members, departments, interviews, attendance, reports, or evaluations…",
      askBtn: "Ask",
      thinking: "Reading live HR records…",
      welcome:
        "Hello! I'm the House of Ideas HR Assistant. Every answer is grounded strictly in your live database records (zero personal contact info is sent to external AI providers).",
      suggestions: [
        "How many active members are in the Marketing department?",
        "Summarize the current recruitment campaign and pending interviews.",
        "Prepare a draft attendance report summary for this month.",
        "Which evaluations are still pending?",
        "What are our top HR priorities and overdue tasks today?",
      ],
    },
    settings: {
      title: "Settings & administration",
      desc: "System safety mode, authorized HR accounts, academic year rollover, backup exports, and administrative audit trail.",
      modeTitle: "Workspace mode & backup",
      modeDesc: "Protect live data and keep portable snapshots.",
      testModeTitle: "Test / Demo mode banner",
      testModeDesc: "Shows the clear amber safety indicator in the sidebar.",
      backupTitle: "Full JSON database backup",
      backupDesc: "Excludes password hashes & active sessions for safety.",
      exportBackup: "Export backup",
      yearTitle: "Academic year transition",
      yearDesc: "Archive the current mandate while preserving full historical records.",
      newYear: "New year",
      usersTitle: "Authorized HR accounts",
      usersDesc: "Only HR staff receive logins. Ordinary club members never need accounts.",
      addUser: "Add HR user",
      auditTitle: "Administrative audit trail",
      auditDesc: "Recent sensitive and operational actions",
      on: "On",
      off: "Off",
    },
    help: {
      title: "Help & quick guide",
      desc: "Simple operational guides designed so new House of Ideas HR members can start working in minutes.",
      guides: [
        {
          title: "Daily Control Room workflow",
          href: "/",
          steps: [
            "Open Overview each morning to review the To do list sorted by severity.",
            "Click Ctrl+K (or Cmd+K) anywhere to jump directly to a member, candidate, or report.",
            "Resolve or snooze alerts directly from the Alerts inbox once handled.",
          ],
        },
        {
          title: "Running a recruitment campaign",
          href: "/recruitment",
          steps: [
            "Share the public form link (/apply/<slug>) — applicants never access internal HR pages.",
            "Review flagged duplicate applications and move candidates across pipeline stages.",
            "Assign an HR + Partner department binome, schedule interviews, and save scorecards.",
            "Click 'Onboard to member' on accepted candidates to create official member records automatically.",
          ],
        },
        {
          title: "Recording attendance with QR codes",
          href: "/attendance",
          steps: [
            "Open an attendance session (or auto-create one when scheduling an activity in Planning).",
            "Start the camera scanner on a phone or laptop, or type/paste a member code.",
            "Duplicate scans are blocked automatically; mark justified absences so evaluations stay fair.",
          ],
        },
        {
          title: "Writing & exporting HR reports",
          href: "/rapport",
          steps: [
            "Start from a reusable template or blank report in Rapport.",
            "Insert live data blocks (members, attendance, recruitment, evaluations) — no copy/paste.",
            "Submit for review, approve, and export to DOCX, Excel, CSV, or Print / PDF.",
          ],
        },
      ],
    },
    apply: {
      badge: "Public Application",
      loading: "Loading application form…",
      unavailableTitle: "Campaign unavailable",
      unavailableDesc: "This recruitment link is closed or does not exist.",
      closedMsg: "Applications for this campaign are currently closed.",
      receivedTitle: "Application received!",
      receivedDesc: "Thank you for applying to House of Ideas. Our HR team will review your application and reach out by email or phone for the next steps.",
      reference: "Reference",
      faculty: "Faculty / Major",
      level: "Academic level",
      firstChoice: "First-choice department",
      secondChoice: "Second-choice department (optional)",
      none: "None",
      motivation: "Why do you want to join House of Ideas?",
      motivationPlaceholder: "Share your motivation, interests, and what you hope to learn or contribute…",
      skills: "Skills (comma separated)",
      skillsPlaceholder: "e.g. Design, Python, Public speaking",
      availability: "Weekly availability",
      availabilityPlaceholder: "e.g. Sun/Tue afternoons, Saturday",
      privacyNote: "Your information is kept confidential within the HR department.",
      submitBtn: "Submit application",
      submittingBtn: "Submitting…",
    },
  },

  // ---------------------------------------------------------------------------
  // EASY, FRIENDLY, NATURAL ARABIC — clear everyday phrasing for club members
  // ---------------------------------------------------------------------------
  ar: {
    clubName: "House of Ideas",
    controlRoom: "نظام الموارد البشرية",
    university: "جامعة الجزائر 3",
    tagline: "نحوّل أفكارك إلى مشاريع",
    academicYear: "السنة الدراسية",
    refresh: "تحديث",
    live: "متصل",
    searchPlaceholder: "ابحث عن عضو، مترشح، أو صفحة…",
    quickJump: "بحث سريع",
    quickJumpDesc: "ابحث عن الأعضاء أو المترشحين أو التقارير أو انتقل مباشرة إلى أي قسم.",
    quickJumpInput: "اكتب اسماً أو رمزاً مثل HOI-2026-001 أو IT.01…",
    records: "النتائج",
    pages: "الصفحات",
    signOut: "تسجيل الخروج",
    demoModeTitle: "وضع التجربة",
    demoModeSub: "بيانات تجريبية · آمن للتجربة",
    dbSynced: "آخر تحديث",
    switchLangLabel: "EN",
    toggleTheme: "تغيير المظهر",
    openMenu: "فتح القائمة",
    closeNav: "إغلاق القائمة",
    cancel: "إلغاء",
    save: "حفظ",
    saveChanges: "حفظ التغييرات",
    saving: "جاري الحفظ…",
    loading: "جاري التحميل…",
    allClear: "كل شيء ممتاز",
    open: "فتح",
    close: "إغلاق",
    add: "إضافة",
    edit: "تعديل",
    delete: "حذف",
    archive: "أرشفة",
    restore: "استرجاع",
    back: "رجوع",
    submit: "إرسال",
    approve: "موافقة",
    optional: "اختياري",
    actions: "إجراءات",
    status: "الحالة",
    department: "القسم",
    subdivision: "الفريق الفرعي",
    role: "الدور",
    email: "البريد الإلكتروني",
    phone: "رقم الهاتف",
    fullName: "الاسم الكامل",
    notes: "ملاحظات",
    roles: { admin: "مسؤول الموارد البشرية", manager: "مدير الموارد البشرية", member: "عضو موارد بشرية" },
    navGroups: { workspace: "مساحة العمل", operations: "المهام الأساسية", tools: "أدوات مساعدة" },
    nav: {
      overview: "الرئيسية",
      alerts: "التنبيهات",
      members: "الأعضاء",
      departments: "الأقسام",
      planning: "التخطيط",
      recruitment: "التوظيف",
      rapport: "التقارير",
      evaluation: "التقييم",
      attendance: "الحضور",
      analytics: "الإحصائيات",
      archives: "الأرشيف",
      ai: "المساعد الذكي",
      settings: "الإعدادات",
      help: "المساعدة",
    },
    login: {
      badge: "خاص بأعضاء الموارد البشرية فقط",
      heroTitle: "لوحة تحكم الموارد البشرية — House of Ideas",
      heroDesc:
        "كل عمل الموارد البشرية في مكان واحد: الأعضاء، الأقسام الستة، التخطيط، التوظيف، تسجيل الحضور بـ QR، التقارير، والتقييم — بأسلوب بسيط وسهل للجميع.",
      title: "تسجيل الدخول",
      subtitle: "الدخول متاح فقط للأعضاء المصرّح لهم في قسم الموارد البشرية.",
      emailLabel: "البريد الإلكتروني",
      passwordLabel: "كلمة المرور",
      passwordPlaceholder: "أدخل كلمة المرور",
      submitBtn: "دخول إلى المنصة",
      submittingBtn: "جاري الدخول…",
      demoTitle: "حسابات تجريبية",
      demoDesc: "اضغط على أي حساب لتعبئة البيانات تلقائياً وتجربة الصلاحيات:",
      applicantPrompt: "هل تريد الانضمام إلى النادي كعضو جديد؟",
      applicantLink: "افتح استمارة التسجيل",
      errorDefault: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      errorNetwork: "تعذر الاتصال بالسيرفر، حاول مرة أخرى.",
    },
    overview: {
      title: "الرئيسية",
      subtitleSuffix: (count, depts, year) => `${count} عضو نشط في ${depts} أقسام · السنة الدراسية ${year}.`,
      todoTitle: "مهام تحتاج متابعة",
      todoDescActive: "أهم الأشياء التي تحتاج انتباهك اليوم حسب الأولوية",
      todoDescEmpty: "لا توجد مهام معلّقة حالياً",
      openInbox: "عرض الكل",
      allClearDesc: "لا توجد مهام متأخرة أو طلبات مكررة أو تقارير بانتظار الموافقة.",
      quickOpsTitle: "إجراءات سريعة",
      quickOpsDesc: "وصول سريع للعمل اليومي",
      scanQr: "مسح QR",
      addMember: "إضافة عضو",
      recruitmentBtn: "التوظيف",
      newReport: "تقرير جديد",
      attendanceRate: "نسبة الحضور",
      pendingEvaluations: "تقييمات متبقية",
      reportsInReview: "تقارير للمراجعة",
      upcomingInterviews: "مقابلات قادمة",
      aiBanner: "اسأل المساعد الذكي عن الأرقام أو اطلب مسودة تقرير",
      candidates: "مترشح",
      accepted: "مقبول",
      finalReview: "مراجعة نهائية",
      scheduled: "مقابلة مبرمجة",
      openPipeline: "فتح المسار",
      departmentsTitle: "الأقسام",
      departmentsDesc: "عدد الأعضاء الحالي مقارنة بالهدف",
      manage: "إدارة",
      upcomingTitle: "المواعيد القادمة",
      upcomingDesc: "أقرب المقابلات والاجتماعات",
      calendar: "التخطيط",
      noUpcoming: "لا توجد مواعيد قادمة حالياً.",
      recentActivityTitle: "آخر النشاطات",
      recentActivityDesc: "آخر العمليات المسجلة في النظام",
      auditLog: "السجل الكامل",
      binome: "ثنائي المقابلة",
    },
    alerts: {
      title: "التنبيهات",
      desc: "تنبيهات ذكية تُحسب مباشرة من البيانات: الطلبات المكررة، المقابلات غير المبرمجة، المهام المتأخرة، وجلسات الحضور الناقصة.",
      allOpen: "الكل",
      high: "مهم جداً",
      medium: "متوسط",
      info: "معلومة",
      checking: "جاري فحص البيانات…",
      emptyDesc: "لا توجد تنبيهات في هذا التصنيف حالياً.",
      snooze: "تأجيل 3 أيام",
      resolve: "تم الحل",
      severityLabels: { high: "عاجل", medium: "متوسط", info: "معلومة" },
    },
    members: {
      title: "الأعضاء",
      desc: "قائمة كل أعضاء النادي في الأقسام الستة. الأعضاء العاديون مسجلون هنا ولا يحتاجون إلى حساب للدخول.",
      searchPlaceholder: "ابحث بالاسم أو الرمز أو البريد أو الدور…",
      allDepts: "كل الأقسام",
      allStatuses: "كل الحالات",
      importBtn: "استيراد ملف",
      addBtn: "إضافة عضو",
      colMember: "العضو",
      colDept: "القسم",
      colRole: "الدور",
      colStatus: "الحالة",
      colAttendance: "الحضور",
      colContact: "التواصل",
      profileBtn: "الملف",
      missingEmail: "بريد ناقص",
      missingPhone: "هاتف ناقص",
      noMatchTitle: "لا توجد نتائج",
      noMatchDesc: "جرّب تغيير البحث أو أضف عضواً جديداً.",
      recordsCount: (n) => `${n} عضو`,
      statuses: { active: "نشط", probation: "تحت التجربة", inactive: "غير نشط", alumni: "عضو سابق", archived: "مؤرشف" },
    },
    departments: {
      title: "الأقسام",
      desc: "الهيكل الرسمي لنادي House of Ideas بأقسامه الستة وفرقه الفرعية. يمكن للمسؤول تعديل الأهداف والفرق مباشرة.",
      staffingVsTarget: "العدد مقارنة بالهدف",
      probation: "تحت التجربة",
      attendance: "الحضور",
      subdivisions: "الفرق الفرعية",
      viewMembers: (code) => `عرض أعضاء ${code}`,
      names: {
        HR: "الموارد البشرية (HR)",
        IT: "تكنولوجيا المعلومات (IT)",
        ER: "العلاقات الخارجية (ER)",
        IA: "الأنشطة الداخلية (IA)",
        SEC: "الأمانة العامة (SEC)",
        MKT: "التسويق (MKT)",
      },
    },
    planning: {
      title: "التخطيط",
      desc: "تنظيم اجتماعات النادي، الورشات، أيام المقابلات، المواعيد النهائية، ومهام الموارد البشرية مع ربطها مباشرة بجلسات الحضور.",
      scheduleActivity: "برمجة نشاط",
      newTask: "مهمة جديدة",
      tabTasks: "قائمة المهام",
      tabBoard: "لوحة المهام",
      tabCalendar: "البرنامج والأنشطة",
      unassigned: "غير مسند",
      attendanceSession: "جلسة الحضور",
      emptyBoard: "فارغ",
    },
    recruitment: {
      title: "التوظيف",
      desc: "إدارة كاملة لعملية التوظيف: رابط تسجيل عام، كشف الطلبات المكررة، ثنائيات المقابلات، التقييمات، وإضافة المقبولين كأعضاء بنقرة واحدة.",
      copyLink: "نسخ رابط التسجيل",
      publicForm: "عرض الاستمارة",
      scheduleInterview: "برمجة مقابلة",
      newCampaign: "حملة جديدة",
      testMode: "وضع التجربة",
      tabPipeline: "المسار",
      tabCandidates: "المترشحون",
      tabInterviews: "المقابلات والثنائيات",
      tabResults: "النتائج والقبول",
      duplicate: "مكرر",
      onboarded: "تم ضمّه",
      onboardBtn: "تحويل إلى عضو",
      viewMember: "عرض ملف العضو",
      scoreInterview: "تقييم المقابلة",
      viewScorecard: "عرض التقييم",
      reviewBtn: "مراجعة",
      binomesTitle: "ثنائيات المقابلات (موارد بشرية + قسم شريك)",
      scheduleTitle: "جدول المقابلات والتقييمات",
      resultsTitle: "المقبولون وإضافتهم كأعضاء",
      resultsDesc: "القرارات النهائية بيد أعضاء الموارد البشرية. حوّل المترشح المقبول إلى عضو رسمي دون إعادة إدخال بياناته.",
      stages: {
        received: "تم الاستلام",
        screening: "قيد الفرز",
        shortlisted: "قائمة مختصرة",
        interview_scheduled: "مقابلة مبرمجة",
        interview_completed: "أُجريت المقابلة",
        final_review: "مراجعة نهائية",
        accepted: "مقبول",
        waitlisted: "قائمة انتظار",
        rejected: "مرفوض",
      },
    },
    rapport: {
      title: "التقارير",
      desc: "محرر تقارير بسيط مع إدراج الأرقام الحقيقية مباشرة من النظام، ومراجعة وموافقة، وتصدير إلى Word وExcel وCSV وPDF.",
      newReport: "تقرير جديد",
      useTemplate: "استخدام القالب",
      allReports: "كل التقارير",
      insertBlock: "إضافة جزء",
      submitReview: "إرسال للمراجعة",
      printPdf: "طباعة / PDF",
      liveData: "بيانات مباشرة",
    },
    evaluation: {
      title: "التقييم",
      desc: "تقييمات واضحة وعادلة مربوطة بسجل الحضور الحقيقي، بحيث لا تؤثر الغيابات المبرّرة سلباً على الأعضاء.",
      newCycle: "دورة تقييم جديدة",
      approved: "معتمد",
      submitted: "مُرسل",
      pending: "قيد الانتظار",
      colMember: "العضو",
      colAttendance: "ملخص الحضور",
      colScore: "النتيجة",
      evaluateBtn: "تقييم",
      reviewBtn: "مراجعة",
      justifiedNote: "مبرر",
    },
    attendance: {
      title: "الحضور ومسح QR",
      desc: "تسجيل حضور الاجتماعات والورشات بكاميرا الهاتف أو الحاسوب مع منع التكرار تلقائياً، وربطه بالتقارير والتقييم.",
      openSession: "فتح جلسة جديدة",
      openForScans: "مفتوحة للمسح",
      closed: "مغلقة",
      present: "حاضر",
      late: "متأخر",
      justified: "مبرر",
      absent: "غائب",
      scanQr: "مسح QR",
      viewLog: "عرض السجل",
      scannerTitle: "ماسح QR",
      scannerDesc: "امسح الرمز بالكاميرا أو اكتب رمز العضو مباشرة.",
      startCamera: "تشغيل الكاميرا",
      stopCamera: "إيقاف الكاميرا",
      checkIn: "تسجيل",
      rosterTitle: "قائمة الأعضاء والتسجيل اليدوي",
      rosterDesc: "يمكنك تسجيل التأخر أو الغياب المبرّر (لا يُحتسب ضد العضو في التقييم).",
      closeSession: "إغلاق الجلسة",
      reopenSession: "إعادة الفتح",
      quickHint: "الأزرار السريعة: P = حاضر · L = متأخر · J = غياب مبرر · A = غائب",
    },
    analytics: {
      title: "الإحصائيات",
      descPrefix: "كل الأرقام والرسوم تُحسب مباشرة من بيانات النادي الحقيقية",
      activeMembers: "الأعضاء النشطون وتحت التجربة",
      fairAttendance: "نسبة الحضور العادلة",
      candidates: "عدد المترشحين",
      evalCompletion: "تقدّم التقييمات",
      deptChartTitle: "عدد الأعضاء مقارنة بالهدف",
      deptChartDesc: "الأعضاء النشطون وتحت التجربة في كل قسم",
      pipelineChartTitle: "توزيع المترشحين حسب المرحلة",
      pipelineChartDesc: "حالة ملفات التوظيف في الحملة الحالية",
      evalChartTitle: "حالة التقييمات",
      current: "الحالي",
      target: "الهدف",
    },
    archives: {
      title: "الأرشيف",
      desc: "حفظ ذاكرة النادي عبر السنوات الدراسية: الأعضاء السابقون، السنوات المنتهية، والسجلات القديمة.",
      yearsTitle: "السنوات الدراسية",
      yearsDesc: "انتقل بسهولة من سنة لأخرى دون فقدان أي معلومة.",
      membersTitle: "الأعضاء المؤرشفون والسابقون",
      membersDesc: "يمكنك استرجاع أي عضو في أي وقت إذا عاد للنادي.",
      active: "نشطة",
      archived: "مؤرشفة",
      emptyTitle: "لا يوجد أعضاء مؤرشفون",
      emptyDesc: "الأعضاء المؤرشفون أو الخريجون سيظهرون هنا بأمان.",
    },
    ai: {
      title: "المساعد الذكي",
      desc: "مساعد ذكي يعتمد على أرقام النادي الحقيقية فقط ويحافظ على الخصوصية. يعمل محلياً مباشرة بدون الحاجة لأي اشتراك.",
      localBadge: "محرك البيانات المباشر",
      placeholder: "اسأل عن عدد الأعضاء، المقابلات، الحضور، التقارير، أو التقييمات…",
      askBtn: "إرسال",
      thinking: "جاري قراءة البيانات…",
      welcome:
        "مرحباً! أنا المساعد الذكي لقسم الموارد البشرية في House of Ideas. كل إجاباتي مبنية على الأرقام الحقيقية داخل النظام، ولا يتم إرسال أي بيانات شخصية إلى الخارج.",
      suggestions: [
        "كم عدد الأعضاء النشطين في قسم التسويق؟",
        "لخّص لي حملة التوظيف والمقابلات القادمة",
        "جهّز ملخصاً لتقرير الحضور هذا الشهر",
        "ما هي التقييمات المتبقية حالياً؟",
        "ما هي أهم الأولويات والمهام المتأخرة اليوم؟",
      ],
    },
    settings: {
      title: "الإعدادات والإدارة",
      desc: "إعدادات وضع التجربة، حسابات الموارد البشرية، الانتقال لسنة دراسية جديدة، النسخ الاحتياطي، وسجل العمليات.",
      modeTitle: "حالة المنصة والنسخ الاحتياطي",
      modeDesc: "حافظ على نسخة احتياطية من كل بيانات النادي.",
      testModeTitle: "شريط وضع التجربة",
      testModeDesc: "يُظهر تنبيهاً أصفر في القائمة عند استخدام بيانات تجريبية.",
      backupTitle: "نسخة احتياطية كاملة (JSON)",
      backupDesc: "لا تتضمن كلمات المرور أو الجلسات حفاظاً على الأمان.",
      exportBackup: "تحميل نسخة",
      yearTitle: "الانتقال لسنة دراسية جديدة",
      yearDesc: "أرشفة السنة الحالية مع الاحتفاظ بكل السجلات القديمة.",
      newYear: "سنة جديدة",
      usersTitle: "حسابات الموارد البشرية",
      usersDesc: "فقط أعضاء الموارد البشرية يملكون حسابات دخول.",
      addUser: "إضافة مستخدم",
      auditTitle: "سجل العمليات",
      auditDesc: "آخر التعديلات المهمة داخل النظام",
      on: "مفعّل",
      off: "موقف",
    },
    help: {
      title: "المساعدة ودليل البدء السريع",
      desc: "شرح بسيط ومباشر يساعد أي عضو جديد في الموارد البشرية على استخدام المنصة خلال دقائق.",
      guides: [
        {
          title: "الروتين اليومي في الرئيسية",
          href: "/",
          steps: [
            "افتح الرئيسية كل يوم لمراجعة قائمة المهام التي تحتاج متابعة حسب الأهمية.",
            "اضغط Ctrl+K في أي صفحة للبحث والوصول السريع لأي عضو أو مترشح أو تقرير.",
            "يمكنك تأجيل أو إنهاء التنبيهات من صفحة التنبيهات فور التعامل معها.",
          ],
        },
        {
          title: "إدارة حملة التوظيف",
          href: "/recruitment",
          steps: [
            "شارك رابط الاستمارة العام (/apply/<slug>) — المترشحون لا يدخلون إلى المنصة الداخلية.",
            "راجع الطلبات المكررة وحرّك كل مترشح بين مراحل التوظيف بسهولة.",
            "كوّن ثنائيات المقابلة (عضو موارد بشرية + قسم شريك) وبرمج المواعيد والتقييمات.",
            "اضغط على «تحويل إلى عضو» للمقبولين لإنشاء ملفاتهم تلقائياً دون إعادة الكتابة.",
          ],
        },
        {
          title: "تسجيل الحضور بـ QR",
          href: "/attendance",
          steps: [
            "افتح جلسة حضور جديدة (أو فعّل خيار إنشائها تلقائياً عند برمجة نشاط).",
            "شغّل كاميرا الهاتف أو الحاسوب لمسح رمز العضو أو اكتب رمزه يدوياً.",
            "النظام يمنع التكرار تلقائياً، ويمكن تسجيل الغياب المبرر ليبقى التقييم عادلاً.",
          ],
        },
        {
          title: "كتابة وتصدير التقارير",
          href: "/rapport",
          steps: [
            "اختر قالباً جاهزاً أو ابدأ تقريراً فارغاً من صفحة التقارير.",
            "أضف أجزاء البيانات الحية (الأعضاء، الحضور، التوظيف، التقييم) بدون نسخ ولصق.",
            "أرسل التقرير للمراجعة ثم اعتمده وصدّره بصيغة Word أو Excel أو CSV أو PDF.",
          ],
        },
      ],
    },
    apply: {
      badge: "استمارة تقديم عامة",
      loading: "جاري تحميل الاستمارة…",
      unavailableTitle: "الحملة غير متاحة",
      unavailableDesc: "رابط التوظيف هذا مغلق أو غير موجود.",
      closedMsg: "تم إغلاق استقبال الطلبات لهذه الحملة حالياً.",
      receivedTitle: "تم استلام طلبك بنجاح!",
      receivedDesc: "شكراً لرغبتك في الانضمام إلى House of Ideas. سيراجع فريق الموارد البشرية طلبك ويتواصل معك قريباً.",
      reference: "رقم المرجع",
      faculty: "الكلية / التخصص",
      level: "المستوى الدراسي",
      firstChoice: "القسم الأول المفضّل",
      secondChoice: "القسم الثاني المفضّل (اختياري)",
      none: "بدون",
      motivation: "لماذا ترغب في الانضمام إلى House of Ideas؟",
      motivationPlaceholder: "اكتب باختصار دافعك واهتماماتك وما تتمنى تعلّمه أو إضافته…",
      skills: "المهارات (مفصولة بفاصلة)",
      skillsPlaceholder: "مثال: تصميم، برمجة، إلقاء",
      availability: "أوقات التفرغ الأسبوعية",
      availabilityPlaceholder: "مثال: الأحد والثلاثاء مساءً، السبت",
      privacyNote: "معلوماتك سرية وتُستخدم فقط داخل قسم الموارد البشرية.",
      submitBtn: "إرسال الطلب",
      submittingBtn: "جاري الإرسال…",
    },
  },
};
