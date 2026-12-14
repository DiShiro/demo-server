const express = require("express");
const { Op } = require("sequelize");
const { sequelize, Order, Product, User } = require("../models");
const { requireUser, requireRole } = require("../middleware/auth");
const { getDiscountPercent, applyDiscount } = require("../utils/discount");

const router = express.Router();

router.use(requireUser);

router.get("/", async (req, res, next) => {
  try {
    const where = {};
    if (req.user.role === "client") {
      where.userId = req.user.id;
    }

    const orders = await Order.findAll({
      where,
      include: [
        {
          model: Product,
          as: "product",
          attributes: ["id", "name", "price", "image"],
        },
        {
          model: User,
          as: "user",
          attributes: ["id", "login", "fullName", "role"],
        },
      ],
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
    });

    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const productId = Number(req.body?.productId);
    const quantity = Number(req.body?.quantity);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res
        .status(400)
        .json({ error: "productId должен быть положительным целым" });
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return res
        .status(400)
        .json({ error: "quantity должен быть целым числом >= 1" });
    }

    const result = await sequelize.transaction(async (t) => {
      const product = await Product.findByPk(productId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!product) {
        throw Object.assign(new Error("Товар не найден"), { status: 404 });
      }
      if (product.stock < quantity) {
        throw Object.assign(
          new Error(`Недостаточно товара. Доступно: ${product.stock}`),
          { status: 400 }
        );
      }

      const activeOrders = await Order.findAll({
        where: { status: { [Op.ne]: "cancelled" } },
        attributes: ["productId", "status", "createdAt"],
        transaction: t,
      });
      const ordersPlain = activeOrders.map((o) => o.toJSON());

      const discountPercent = getDiscountPercent(productId, ordersPlain);
      const finalPrice = applyDiscount(product.price, discountPercent);
      const totalPrice = finalPrice * quantity;

      await product.update(
        { stock: product.stock - quantity },
        { transaction: t }
      );

      const order = await Order.create(
        {
          userId: req.user.id,
          productId,
          quantity,
          totalPrice,
          status: "new",
        },
        { transaction: t }
      );

      return { order, discountPercent, finalPrice };
    });

    res.status(201).json(result);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Некорректный id" });
    }

    const status = req.body?.status;
    if (!["new", "completed", "cancelled"].includes(status)) {
      return res
        .status(400)
        .json({ error: "status должен быть new, completed или cancelled" });
    }

    const result = await sequelize.transaction(async (t) => {
      const order = await Order.findByPk(id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!order) {
        throw Object.assign(new Error("Заказ не найден"), { status: 404 });
      }

      if (req.user.role === "client") {
        if (order.userId !== req.user.id) {
          throw Object.assign(new Error("Нет доступа к чужому заказу"), {
            status: 403,
          });
        }
        if (status !== "cancelled") {
          throw Object.assign(
            new Error("Клиент может только отменить свой заказ"),
            { status: 403 }
          );
        }
      }

      if (status === "cancelled") {
        if (order.status === "cancelled") {
          throw Object.assign(new Error("Заказ уже отменён"), { status: 400 });
        }

        const product = await Product.findByPk(order.productId, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (product) {
          await product.update(
            { stock: product.stock + order.quantity },
            { transaction: t }
          );
        }
      }

      await order.update({ status }, { transaction: t });
      return order;
    });

    res.json(result);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    next(err);
  }
});

router.delete("/:id", requireRole("admin"), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Некорректный id" });
    }

    const result = await sequelize.transaction(async (t) => {
      const order = await Order.findByPk(id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!order) {
        throw Object.assign(new Error("Заказ не найден"), { status: 404 });
      }

      if (order.status !== "cancelled") {
        const product = await Product.findByPk(order.productId, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (product) {
          await product.update(
            { stock: product.stock + order.quantity },
            { transaction: t }
          );
        }
      }

      await order.destroy({ transaction: t });
      return { message: "Заказ удалён", id };
    });

    res.json(result);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    next(err);
  }
});

module.exports = router;