const express = require("express");
const { User } = require("../models");

const router = express.Router();

router.post("/login", async (req, res, next) => {
  try {
    const login = typeof req.body?.login === "string" ? req.body.login.trim() : "";
    if (!login) {
      return res.status(400).json({ error: "Поле login обязательно" });
    }

    const user = await User.findOne({ where: { login } });
    if (!user) {
      return res.status(404).json({ error: "Пользователь не найден" });
    }

    res.json({
      id: user.id,
      login: user.login,
      fullName: user.fullName,
      role: user.role,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;