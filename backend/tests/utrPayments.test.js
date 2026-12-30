// A UTR typed by a parent must wait for the club; it must never mark a fee paid by itself.
const test = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const id = () => new mongoose.Types.ObjectId();

const PaymentLink = require("../models/PaymentLink");
const StudentSubscription = require("../models/StudentSubscription");
const Student = require("../models/Student");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");

// One subscription and one link held in memory instead of a database.
const company = id();
let sub, link;
const matches = (f) =>
  !f.status || (typeof f.status === "string" ? link.status === f.status : f.status.$in ? f.status.$in.includes(link.status) : link.status !== f.status.$ne);
const setLink = async (f, u) => {
  if (!matches(f)) return null;
  const before = { status: link.status };
  Object.assign(link, u.$set);
  return before;
};
PaymentLink.findOne = async () => link;
PaymentLink.findOneAndUpdate = setLink;
PaymentLink.updateOne = setLink;
StudentSubscription.findById = () => ({ populate: async () => sub, then: (r) => r(sub) });
StudentSubscription.findOne = async () => sub;
StudentSubscription.exists = async ({ payments }) =>
  sub.payments.some((p) => p.utrNumber === payments.$elemMatch.utrNumber && p.status !== "rejected");
Student.findById = () => ({ select: async () => null });
User.find = () => ({ select: async () => [] });
AuditLog.create = async () => ({});

const { claimUtr, bookLink } = require("../services/paymentLinkService");
const ctl = require("../controllers/subscriptionController");
const call = (fn, paymentId) =>
  new Promise((resolve) => {
    const res = { code: 200, status(c) { this.code = c; return this; }, json: (b) => resolve({ code: res.code, ...b }) };
    fn({ params: { id: sub._id, paymentId }, body: {}, headers: {}, user: { _id: id(), company, role: "super_admin", name: "Owner" } }, res, (e) =>
      resolve({ code: res.code, message: e?.message }),
    );
  });

const setup = (type) => {
  const lastMonth = new Date(Date.now() - 40 * 86400000);
  sub = new StudentSubscription({
    company, student: id(), plan: id(), planName: "Cricket", billingCycle: "monthly", amount: 1000,
    startDate: lastMonth, renewalDate: new Date(Date.now() - 10 * 86400000),
    status: "pending_renewal", paymentMethod: "qr",
    ...(type === "renewal" ? { amountPaid: 1000, paymentStatus: "completed" } : { amountPaid: 0, paymentStatus: "pending" }),
  });
  sub.plan = { monthlyPrice: 1000 };
  sub.save = async () => sub;
  sub.populate = async () => sub;
  link = { _id: id(), company, subscription: sub._id, student: sub.student, type, amount: 1000, status: "pending", token: "t".repeat(30), expiresAt: new Date(Date.now() + 86400000), save: async () => link };
};
const claim = (utr = "412345678901") => claimUtr(link.token, utr);

for (const type of ["balance", "renewal"])
  test(`${type}: a UTR waits, and the fee is paid only when staff verify it`, async () => {
    setup(type);
    const paidBefore = sub.amountPaid;
    assert.deepEqual((await claim()).data, { status: "review" });
    const p = sub.payments[0];
    assert.equal(p.status, "pending");
    assert.equal(sub.amountPaid, paidBefore);
    assert.equal(sub.status, "pending_renewal");
    assert.equal(link.status, "review");
    await claim("499999999999");
    assert.equal(sub.payments.length, 1, "a second claim adds nothing");

    assert.equal((await call(ctl.verifyQrPayment, p._id)).code, 200);
    assert.equal(p.status, "verified");
    assert.equal(sub.paymentStatus, "completed");
    assert.equal(sub.amountPaid, 1000);
    assert.equal(sub.status, "active");
    assert.ok(sub.renewalDate > new Date());
    assert.equal(link.status, "paid");
  });

test("a rejected UTR changes no money and frees the link", async () => {
  setup("renewal");
  await claim();
  assert.equal((await call(ctl.rejectQrPayment, sub.payments[0]._id)).code, 200);
  assert.equal(sub.payments[0].status, "rejected");
  assert.equal(sub.amountPaid, 1000);
  assert.equal(link.status, "pending");
  assert.deepEqual((await claim("412345678902")).data, { status: "review" });
});

test("an online payment still counts while a UTR waits, and the UTR cannot be verified on top", async () => {
  setup("balance");
  await claim();
  assert.deepEqual((await bookLink(link, { method: "cashfree" }, "Online")).data, { status: "paid" });
  assert.equal(sub.amountPaid, 1000);
  assert.equal((await call(ctl.verifyQrPayment, sub.payments[0]._id)).code, 409);
  assert.equal(sub.payments[0].status, "pending");
});
