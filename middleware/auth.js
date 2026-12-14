const { User } = require("../models");

async function requireUser(req, res, next) {
  try {
    const rawId = req.headers["x-user-id"];
    if (!rawId) {
      return res.status(401).json({ error: "Заголовок x-user-id обязателен" });
    }
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(401).json({ error: "Некорректный x-user-id" });
    }
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(401).json({ error: "Пользователь не найден" });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Требуется авторизация" });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Недостаточно прав" });
    }
    next();
  };
}

module.exports = { requireUser, requireRole };