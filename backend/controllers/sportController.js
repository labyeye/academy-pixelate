const asyncHandler = require("express-async-handler");
const { stripProtected } = require("../middleware/validate");
const Sport = require("../models/Sport");
const Student = require("../models/Student");
const Employee = require("../models/Employee");
const SportsPlan = require("../models/SportsPlan");
const BatchSchedule = require("../models/BatchSchedule");
const { getMonthlyFeeSummary } = require("../utils/feeSummary");
const { validateBody } = require("../middleware/validate");

const createSchema = {
  name: { required: true, type: "string", minLength: 1, maxLength: 60 },
};

const updateSchema = {
  name: { type: "string", minLength: 1, maxLength: 60 },
  active: { type: "boolean" },
};

// Sports list with live student/coach headcounts, so the UI can show e.g.
// "Tennis — 42 students, 3 coaches" without a separate round trip.
const getSports = asyncHandler(async (req, res) => {
  const companyId = req.user.company;

  const [sports, studentCounts, coachCounts, fees] = await Promise.all([
    Sport.find({ company: companyId }).sort({ name: 1 }),
    Student.aggregate([
      { $match: { company: companyId, status: { $ne: "inactive" } } },
      { $group: { _id: "$sport", count: { $sum: 1 } } },
    ]),
    Employee.aggregate([
      {
        $match: {
          company: companyId,
          role: "coach",
          status: { $ne: "terminated" },
        },
      },
      { $group: { _id: "$sport", count: { $sum: 1 } } },
    ]),
    getMonthlyFeeSummary(companyId),
  ]);

  const studentCountBySport = Object.fromEntries(
    studentCounts.map((c) => [c._id, c.count]),
  );
  const coachCountBySport = Object.fromEntries(
    coachCounts.map((c) => [c._id, c.count]),
  );

  const data = sports.map((sport) => ({
    ...sport.toObject(),
    studentCount: studentCountBySport[sport.name] || 0,
    coachCount: coachCountBySport[sport.name] || 0,
    collectedThisMonth: fees.bySport[sport.name]?.collected || 0,
    remainingThisMonth: fees.bySport[sport.name]?.remaining || 0,
  }));

  res.json({ success: true, data });
});

// Names for the group and batch pickers. Includes names typed as free text on
// older students and plans, so existing data is never missing from the list.
const getSportOptions = asyncHandler(async (req, res) => {
  const company = req.user.company;
  const pair = { $group: { _id: { sport: "$sport", batch: "$batch" } } };
  const [sports, planSports, students, slots] = await Promise.all([
    Sport.find({ company }).select("name active").lean(),
    SportsPlan.distinct("sport", { company }),
    Student.aggregate([
      { $match: { company, status: { $ne: "inactive" } } },
      pair,
    ]),
    BatchSchedule.aggregate([{ $match: { company } }, pair]),
  ]);
  const pairs = [...students, ...slots].map((r) => r._id);
  const hidden = new Set(sports.filter((s) => !s.active).map((s) => s.name));
  const groups = [
    ...new Set([
      ...sports.map((s) => s.name),
      ...planSports,
      ...pairs.map((p) => p.sport),
    ]),
  ]
    .filter((n) => n && !hidden.has(n))
    .sort((a, b) => a.localeCompare(b));
  const batches = [
    ...new Map(
      pairs
        .filter((p) => p.batch)
        .map((p) => [JSON.stringify([p.sport, p.batch]), p]),
    ).values(),
  ].sort((a, b) => a.batch.localeCompare(b.batch));
  res.json({ success: true, data: { groups, batches } });
});

const createSport = [
  validateBody(createSchema),
  asyncHandler(async (req, res) => {
    const name = req.body.name.trim();
    const existing = await Sport.findOne({ company: req.user.company, name });
    if (existing) {
      res.status(201).json({ success: true, data: existing });
      return;
    }
    const sport = await Sport.create({ company: req.user.company, name });
    res.status(201).json({ success: true, data: sport });
  }),
];

const updateSport = [
  validateBody(updateSchema),
  asyncHandler(async (req, res) => {
    const update = stripProtected(req.body);
    if (typeof update.name === "string") update.name = update.name.trim();
    const sport = await Sport.findOneAndUpdate(
      { _id: req.params.id, company: req.user.company },
      update,
      { new: true, runValidators: true },
    );
    if (!sport) {
      res.status(404);
      throw new Error("Group not found");
    }
    res.json({ success: true, data: sport });
  }),
];

const deleteSport = asyncHandler(async (req, res) => {
  const sport = await Sport.findOneAndUpdate(
    { _id: req.params.id, company: req.user.company },
    { active: false },
    { new: true },
  );
  if (!sport) {
    res.status(404);
    throw new Error("Group not found");
  }
  res.json({ success: true, message: "Group deactivated" });
});

module.exports = {
  getSports,
  getSportOptions,
  createSport,
  updateSport,
  deleteSport,
};
