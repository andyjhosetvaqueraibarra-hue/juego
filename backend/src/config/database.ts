import { DataSource } from "typeorm";
import { User } from "../entities/User";
import { GameSession } from "../entities/GameSession";
import { PlayerStats } from "../entities/PlayerStats";

const mongoDisableAuth = process.env.MONGODB_DISABLE_AUTH === "true";
const mongoUser = mongoDisableAuth ? "" : (process.env.MONGODB_USER || "admin").trim();
const mongoPass = mongoDisableAuth ? "" : (process.env.MONGODB_PASSWORD || "password").trim();
const mongoHost = process.env.MONGODB_HOST || "localhost:27017";
const mongoDb = process.env.MONGODB_DB || "gamearena";
const mongoAuthSource = process.env.MONGODB_AUTH_SOURCE || "admin";
const mongoUrlFromEnv = process.env.MONGODB_URL?.trim();

const buildMongoUrl = () => {
  if (mongoUrlFromEnv) {
    try {
      const parsedUrl = new URL(mongoUrlFromEnv);
      if (mongoUser && mongoPass && !parsedUrl.username) {
        parsedUrl.username = mongoUser;
        parsedUrl.password = mongoPass;
      }
      if (mongoUser && mongoPass && !parsedUrl.searchParams.get("authSource")) {
        parsedUrl.searchParams.set("authSource", mongoAuthSource);
      }
      if (!parsedUrl.pathname || parsedUrl.pathname === "/") {
        parsedUrl.pathname = `/${mongoDb}`;
      }
      return parsedUrl.toString();
    } catch {
      return mongoUrlFromEnv;
    }
  }

  if (mongoUser && mongoPass) {
    return `mongodb://${encodeURIComponent(mongoUser)}:${encodeURIComponent(mongoPass)}@${mongoHost}/${mongoDb}?authSource=${encodeURIComponent(mongoAuthSource)}`;
  }

  return `mongodb://${mongoHost}/${mongoDb}`;
};

const mongoUrl = buildMongoUrl();

export const AppDataSource = new DataSource({
  type: "mongodb",
  url: mongoUrl,
  database: mongoDb,
  synchronize: true,
  logging: true,
  entities: [User, GameSession, PlayerStats],
});
