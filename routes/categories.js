const express = require("express");
const { Category } = require("../models");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const categories = await Category.findAll({ order: [["id", "ASC"]] });
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

module.exports = router;