import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import pool from "./database.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export const initDB = async () => {
  const sql = readFileSync(join(__dirname, "schema.sql"), "utf8");
  await pool.query(sql);
  console.log("[DB] Esquema verificado — tablas listas");
};
