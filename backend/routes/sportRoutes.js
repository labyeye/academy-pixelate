const express = require("express");
const {
  getSports,
  getSportOptions,
  createSport,
  updateSport,
  deleteSport,
} = require("../controllers/sportController");
const { protect, authorize } = require("../middleware/auth");
const router = express.Router();

router
  .route("/")
  .get(protect, getSports)
  .post(protect, authorize("super_admin", "hr_manager"), createSport);

router.get(
  "/options",
  protect,
  authorize(
    "super_admin",
    "hr_manager",
    "hr_executive",
    "department_head",
    "employee",
  ),
  getSportOptions,
);

router
  .route("/:id")
  .put(protect, authorize("super_admin", "hr_manager"), updateSport)
  .delete(protect, authorize("super_admin", "hr_manager"), deleteSport);

module.exports = router;
