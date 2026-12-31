const express = require("express");
const asyncHandler = require("express-async-handler");
const Company = require("../models/Company");
const Employee = require("../models/Employee");
const Lead = require("../models/Lead");
const Student = require("../models/Student");
const StudentAttendance = require("../models/StudentAttendance");
const StudentSubscription = require("../models/StudentSubscription");
const { authorize } = require("../middleware/auth");
const { getMonthlyFeeSummary } = require("../utils/feeSummary");
const { getCompanyAccess } = require("../utils/subscriptionStatus");
const { mount, fail } = require("../utils/nestoConnect");

// Read-only data for Nesto. Only the fields listed here leave NestAcademy: no guardian, medical, address or face data.
const router = express.Router();
const MAX_ROWS = 50;

mount(router, async (user, res) => {
  if (user.role === "parent") fail(res, 403, "Only academy staff can connect Nesto.");
  const company = user.company && (await Company.findById(user.company).select("name").lean());
  if (!company) fail(res, 403, "This account has no academy in NestAcademy.");
  if (!(await getCompanyAccess(user.company)).live)
    fail(res, 403, "The NestAcademy plan of this academy is not active.");
  return { name: user.name, role: user.role, company: company.name };
});

// A coach sees only the students assigned to them, as in studentController and studentAttendanceController.
router.use(
  asyncHandler(async (req, res, next) => {
    const coach =
      req.user.role === "employee" &&
      (await Employee.findOne({ user: req.user._id, role: "coach" }).select("_id").lean());
    req.students = { company: req.user.company, ...(coach && { coach: coach._id }) };
    req.scope = coach ? "own students" : "academy";
    next();
  }),
);

const text = (v) => (typeof v === "string" ? v.trim().slice(0, 80) : "");
const like = (v) => new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
const day = (d) => (d ? new Date(+new Date(d) + 5.5 * 3600000).toISOString().slice(0, 10) : null);
const fullName = (s) => `${s?.firstName || ""} ${s?.lastName || ""}`.trim();
const DATE = /^\d{4}-\d{2}-\d{2}$/;

router.get(
  "/students",
  asyncHandler(async (req, res) => {
    const [search, status, group, batch] = ["search", "status", "group", "batch"].map((k) => text(req.query[k]));
    const filter = {
      ...req.students,
      // Every word must match, so "Aarav Sharma" is found although the name is stored in two fields.
      ...(search && {
        $and: search.split(/\s+/).map((w) => ({ $or: ["firstName", "lastName", "studentId"].map((k) => ({ [k]: like(w) })) })),
      }),
      ...(status && { status }),
      ...(group && { sport: like(group) }),
      ...(batch && { batch: like(batch) }),
    };
    const [total, counts, rows] = await Promise.all([
      Student.countDocuments(filter),
      Student.aggregate([{ $match: filter }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      Student.find(filter)
        .select("firstName lastName studentId sport batch status enrollmentDate coach")
        .populate("coach", "firstName lastName")
        .sort({ createdAt: -1 })
        .limit(MAX_ROWS)
        .lean(),
    ]);
    res.json({
      success: true,
      data: {
        scope: req.scope,
        total,
        by_status: Object.fromEntries(counts.map((c) => [c._id, c.n])),
        students: rows.map((s) => ({
          name: fullName(s),
          id: s.studentId,
          group: s.sport,
          batch: s.batch,
          coach: fullName(s.coach),
          status: s.status,
          joined: day(s.enrollmentDate),
        })),
      },
    });
  }),
);

router.get(
  "/attendance",
  asyncHandler(async (req, res) => {
    const date = text(req.query.date);
    if (!DATE.test(date) || isNaN(new Date(date))) fail(res, 400, "The date must be YYYY-MM-DD.");
    const students = await Student.find({ ...req.students, status: "active" })
      .select("firstName lastName sport batch")
      .sort({ firstName: 1 })
      .lean();
    // Attendance days are stored as 00:00 UTC of the calendar day.
    const marks = await StudentAttendance.find({
      company: req.user.company,
      date: new Date(date),
      student: { $in: students.map((s) => s._id) },
    })
      .select("student status")
      .lean();
    const statusOf = new Map(marks.map((m) => [String(m.student), m.status]));
    const groups = { present: [], late: [], absent: [], excused: [], not_marked: [] };
    for (const s of students)
      groups[statusOf.get(String(s._id)) || "not_marked"].push({ name: fullName(s), group: s.sport, batch: s.batch });
    const { present, not_marked, ...lists } = groups;
    res.json({
      success: true,
      data: {
        date,
        scope: req.scope,
        counts: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])),
        ...Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.slice(0, MAX_ROWS)])),
      },
    });
  }),
);

router.get(
  "/fees",
  authorize("super_admin", "hr_manager"),
  asyncHandler(async (req, res) => {
    const month = text(req.query.month);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) fail(res, 400, "The month must be YYYY-MM.");
    const [y, m] = month.split("-").map(Number);
    const [sum, unpaid] = await Promise.all([
      getMonthlyFeeSummary(req.user.company, new Date(y, m - 1, 15)),
      // The same subscriptions that make up `remaining` in getMonthlyFeeSummary.
      StudentSubscription.find({
        company: req.user.company,
        status: { $in: ["active", "pending_renewal"] },
        paymentStatus: { $in: ["pending", "partial"] },
      })
        .select("student planName amount amountPaid")
        .populate("student", "firstName lastName sport batch")
        .lean(),
    ]);
    const due = unpaid
      .map((s) => ({ name: fullName(s.student), group: s.student?.sport, batch: s.student?.batch, plan: s.planName, due: s.amount - (s.amountPaid || 0) }))
      .filter((s) => s.name && s.due > 0)
      .sort((a, b) => b.due - a.due);
    res.json({
      success: true,
      data: { month, collected_in_month: sum.collected, unpaid_now: sum.remaining, students_with_unpaid_fees: due.length, unpaid: due.slice(0, MAX_ROWS) },
    });
  }),
);

router.get(
  "/enquiries",
  authorize("super_admin", "hr_manager", "employee"),
  asyncHandler(async (req, res) => {
    const [status, from, to, followUp] = ["status", "from", "to", "followUp"].map((k) => text(req.query[k]));
    const between = (a, b) => {
      const range = { $gte: new Date(`${a}T00:00:00.000+05:30`), $lte: new Date(`${b}T23:59:59.999+05:30`) };
      if (!DATE.test(a) || !DATE.test(b) || isNaN(range.$gte) || isNaN(range.$lte) || range.$gte > range.$lte)
        fail(res, 400, "Dates must be YYYY-MM-DD, with the start before the end.");
      return range;
    };
    const filter = {
      company: req.user.company,
      ...((from || to) && { createdAt: between(from || "2000-01-01", to || "2100-01-01") }),
      ...(followUp && { followUpDate: between(followUp, followUp), status: { $nin: ["converted", "lost"] } }),
      ...(status && { status }),
    };
    const [total, counts, rows] = await Promise.all([
      Lead.countDocuments(filter),
      Lead.aggregate([{ $match: filter }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      Lead.find(filter)
        .select("childName guardianName phone sport source status trialDate followUpDate createdAt")
        .sort({ createdAt: -1 })
        .limit(MAX_ROWS)
        .lean(),
    ]);
    res.json({
      success: true,
      data: {
        total,
        by_status: Object.fromEntries(counts.map((c) => [c._id, c.n])),
        enquiries: rows.map((l) => ({
          name: l.childName,
          guardian: l.guardianName,
          phone: l.phone,
          group: l.sport,
          source: l.source,
          status: l.status,
          trial: day(l.trialDate),
          followUp: day(l.followUpDate),
          created: day(l.createdAt),
        })),
      },
    });
  }),
);

module.exports = router;
