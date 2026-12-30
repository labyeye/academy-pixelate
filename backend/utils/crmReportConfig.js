// NestAcademy side of the CRM reports (utils/crmReports.js, utils/crmBilling.js, utils/usageInsights.js).
const m = (name) => require(`../models/${name}`);
const User = m("User");
const Company = m("Company");
const Subscription = m("Subscription");

// Which records count as using a feature. `auto` marks what happens by itself (reminders, website forms): it is shown,
// but does not make a client "active". `at` is the date field to count on (default createdAt).
const features = [
  { key: "students", label: "Students added", unit: "students", model: m("Student") },
  { key: "studentAttendance", label: "Student attendance", unit: "entries", model: m("StudentAttendance"), match: { verifyMode: { $ne: "auto" } } },
  { key: "fees", label: "Student fees and plans", unit: "subscriptions", model: m("StudentSubscription") },
  { key: "leads", label: "Enquiries", unit: "enquiries", model: m("Lead") },
  { key: "bookings", label: "Facility bookings", unit: "bookings", model: m("Booking") },
  { key: "events", label: "Events and tournaments", unit: "events", model: m("Event") },
  { key: "assessments", label: "Assessments", unit: "assessments", model: m("Assessment") },
  { key: "makeup", label: "Make-up classes", unit: "classes", model: m("MakeupClass") },
  // staff attendance points at the employee only; the nightly job's own "auto" rows are left out
  { key: "attendance", label: "Staff attendance", unit: "check-ins", model: m("Attendance"), at: "checkIn", match: { verifyMode: { $ne: "auto" } }, via: { model: m("Employee"), field: "employee" } },
  { key: "leave", label: "Staff leave", unit: "requests", model: m("Leave") },
  { key: "payroll", label: "Payroll", unit: "payslips", model: m("Payroll") },
  { key: "claims", label: "Expense claims", unit: "claims", model: m("ExpenseClaim") },
  { key: "expenses", label: "Academy expenses", unit: "entries", model: m("Expense") },
  { key: "inventory", label: "Inventory", unit: "movements", model: m("InventoryTransaction") },
  { key: "tasks", label: "Tasks", unit: "tasks", model: m("Task") },
  { key: "documents", label: "Employee documents", unit: "documents", model: m("EmployeeDocument") },
  { key: "letters", label: "Offer letters", unit: "letters", model: m("OfferLetter") },
  { key: "announcements", label: "Announcements", unit: "posts", model: m("Announcement") },
  { key: "bulk", label: "Bulk messages", unit: "campaigns", model: m("BulkMessage") },
  { key: "messages", label: "WhatsApp messages", unit: "messages", model: m("CreditLedger"), match: { type: "debit", status: "sent" }, auto: true },
];

const accounts = async () => {
  const [companies, admins, subs] = await Promise.all([
    Company.find().select("name email phone city state status subscription createdBy createdAt").lean(),
    User.find({ role: "super_admin", company: { $ne: null } }).select("name email phone lastLogin company").lean(),
    Subscription.find().sort({ createdAt: 1 }).select("company plan customPlanName status isTrial amountPaid paymentStatus maxEmployees renewalDate").lean(),
  ]);
  const byId = new Map(subs.map((s) => [String(s._id), s]));
  const newest = new Map(subs.map((s) => [String(s.company), s])); // newest wins
  return companies.map((c) => {
    const id = String(c._id);
    const s = byId.get(String(c.subscription)) || newest.get(id);
    const mine = admins.filter((a) => String(a.company) === id);
    const admin = mine.find((a) => String(a._id) === String(c.createdBy)) || mine[0];
    return {
      id, name: c.name, createdAt: c.createdAt, email: admin?.email || c.email, phone: admin?.phone || c.phone,
      contact: admin?.name, adminLastLogin: admin?.lastLogin, city: c.city, state: c.state, status: c.status,
      planName: s?.customPlanName || s?.plan, planStatus: s?.status || "none",
      plan: s?.amountPaid > 0 && s.paymentStatus === "completed" ? "paid" : !s || s.isTrial ? "trial" : "free",
      renewal: s?.renewalDate, seats: s?.maxEmployees,
    };
  });
};

// Who a WhatsApp-credit bill is made out to.
const billTo = async (ids) => {
  const companies = await Company.find({ _id: { $in: ids } }).select("name email phone address city state pincode gstNumber panNumber").lean();
  return new Map(companies.map((c) => [String(c._id), c]));
};

module.exports = {
  product: "NestAcademy",
  User,
  orgField: "company",
  hideRoles: ["parent"], // parents have logins too; they are the academy's customers, not its team
  features,
  records: features.filter((f) => ["students", "studentAttendance", "fees", "events", "bookings"].includes(f.key)),
  main: { step: "Added students", model: m("Student") },
  accounts,
  CreditTopup: m("CreditTopup"),
  billTo,
};
