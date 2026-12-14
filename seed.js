require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { sequelize, Category, User, Product, Order } = require("./models");

const VARIANT = "variantA";
const dataPath = path.join(__dirname, "data", "mockData.json");

async function seed() {
  if (!fs.existsSync(dataPath)) {
    console.error(`Файл данных не найден: ${dataPath}`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
  const dataset = raw[VARIANT];
  if (!dataset) {
    console.error(`Вариант ${VARIANT} не найден в mockData.json`);
    process.exit(1);
  }

  await sequelize.sync({ force: true });

  const categories = await Category.bulkCreate(
    dataset.categories.map((c) => ({ id: c.id, name: c.name }))
  );

  const users = await User.bulkCreate(
    dataset.users.map((u) => ({
      id: u.id,
      login: u.login,
      fullName: u.full_name,
      role: u.role_code,
    }))
  );

  let productsCount = 0;
  for (const p of dataset.products) {
    const stock = p.variants.reduce((sum, v) => sum + v.quantity, 0);
    await Product.create({
      id: p.id,
      name: p.name,
      description: p.description,
      price: p.base_price,
      stock,
      image: p.image && p.image.trim() !== "" ? p.image : null,
      manufacturerName: p.manufacturer_name,
      composition: p.composition,
      variants: p.variants,
      categoryId: p.category_id,
    });
    productsCount += 1;
  }

  let ordersCount = 0;
  for (const o of dataset.orders) {
    for (const item of o.items) {
      await Order.create({
        userId: o.user_id,
        productId: item.product_id,
        quantity: item.quantity,
        totalPrice: item.unit_price * item.quantity,
        status: "completed",
        createdAt: new Date(o.order_date),
      });
      ordersCount += 1;
    }
  }

  console.log(`Категорий: ${categories.length}`);
  console.log(`Пользователей: ${users.length}`);
  console.log(`Товаров: ${productsCount}`);
  console.log(`Заказов (позиций): ${ordersCount}`);
  console.log("База заполнена.");

  await sequelize.close();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});