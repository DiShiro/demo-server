const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Product = sequelize.define(
  "Product",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(200), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    price: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 0 },
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 0 },
    },
    image: { type: DataTypes.STRING(255), allowNull: true },
    manufacturerName: { type: DataTypes.STRING(120), allowNull: true },
    composition: { type: DataTypes.STRING(255), allowNull: true },
    variants: { type: DataTypes.JSONB, allowNull: true, defaultValue: [] },
    categoryId: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: "products" }
);

module.exports = Product;