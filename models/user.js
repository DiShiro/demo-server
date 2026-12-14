const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    login: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    fullName: { type: DataTypes.STRING(200), allowNull: false },
    role: {
      type: DataTypes.STRING(30),
      allowNull: false,
      validate: { isIn: [["client", "manager", "admin"]] },
    },
  },
  { tableName: "users" }
);

module.exports = User;