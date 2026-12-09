export const startTournamentConfirm = {
  title: "تأكيد بدء البطولة",
  description:
    "سيتم بدء المباريات في المجموعة النهائية وتفعيل مرحلة اللعب. تأكد أن الخريطة والجولات كما تريدها قبل المتابعة.",
  warningTitle: "لا يمكن التراجع بعد بدء اللعب",
  warningDescription:
    "بعد تأكيد البدء، لن يمكنك التراجع عن هذا الإجراء إذا بدأت أي مباراة باللعب فعلياً (حالة التشغيل أو ما بعدها).",
  confirmLabel: "نعم، ابدأ البطولة",
  confirmIcon: "i-mdi-play",
};

export const approvePlanConfirm = {
  title: "تأكيد الموافقة على مخطط البطولة",
  description:
    "بالموافقة على المخطط، تؤكد أن الخريطة والفرق جاهزة للمرحلة التالية. راجع كل شيء قبل المتابعة.",
  warningTitle: "لا يمكن التراجع عن التعديل",
  warningDescription:
    "بعد الموافقة، لن تتمكن من العودة لتعديل خريطة البطولة أو فرق هذه البطولة.",
  confirmLabel: "نعم، أوافق على المخطط",
  confirmIcon: "i-mdi-check-decagram",
};

export const finalApproveJoinRequestsConfirm = {
  title: "تأكيد الاعتماد النهائي",
  message:
    "سيتم اعتماد الطلبات ضمن السعة المتاحة وإنشاء الفرق تلقائياً. قد يُكمل النظام الأماكن الشاغرة من الطلبات المناسبة، وينقل الباقي (إن وافقوا) إلى قائمة الانتظار أو يلغي غير الموافقين.",
  warningTitle: "لا يمكن التراجع عن هذه الخطوة بعد التنفيذ",
  confirmLabel: "تأكيد الاعتماد",
  confirmColor: "success" as const,
};
