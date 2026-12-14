const express = require("express");
const { Op } = require("sequelize");
const { Product, Category, Order } = require("../models");
const { getDiscountPercent, applyDiscount } = require("../utils/discount");

const router = express.Router();

async function loadActiveOrders() {
  return Order.findAll({
    where: { status: { [Op.ne]: "cancelled" } },
    attributes: ["productId", "status", "createdAt"],
  });
}

function enrich(product, ordersPlain) {
  const plain = product.toJSON ? product.toJSON() : product;
  const discountPercent = getDiscountPercent(plain.id, ordersPlain);
  return {
    ...plain,
    discountPercent,
    finalPrice: applyDiscount(plain.price, discountPercent),
  };
}

router.get("/", async (req, res, next) => {
  try {
    const { search, categoryId, sort } = req.query;

    const where = {};
    if (categoryId) {
      const catId = Number(categoryId);
      if (!Number.isInteger(catId)) {
        return res.status(400).json({ error: "categoryId должен быть числом" });
      }
      where.categoryId = catId;
    }

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      where[Op.or] = [
        { name: { [Op.iLike]: term } },
        { description: { [Op.iLike]: term } },
      ];
    }

    const products = await Product.findAll({
      where,
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
      ],
      order: [["id", "ASC"]],
    });

    const activeOrders = await loadActiveOrders();
    const ordersPlain = activeOrders.map((o) => o.toJSON());

    let result = products.map((p) => enrich(p, ordersPlain));

    if (sort === "price_asc") {
      result.sort((a, b) => a.finalPrice - b.finalPrice);
    } else if (sort === "price_desc") {
      result.sort((a, b) => b.finalPrice - a.finalPrice);
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Некорректный id" });
    }

    const product = await Product.findByPk(id, {
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
      ],
    });

    if (!product) {
      return res.status(404).json({ error: "Товар не найден" });
    }

    const activeOrders = await loadActiveOrders();
    const ordersPlain = activeOrders.map((o) => o.toJSON());

    res.json(enrich(product, ordersPlain));
  } catch (err) {
    next(err);
  }
});

module.exports = router;