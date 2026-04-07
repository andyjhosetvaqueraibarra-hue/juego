"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
const typeorm_1 = require("typeorm");
const User_1 = require("../entities/User");
const GameSession_1 = require("../entities/GameSession");
const PlayerStats_1 = require("../entities/PlayerStats");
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
        }
        catch {
            return mongoUrlFromEnv;
        }
    }
    if (mongoUser && mongoPass) {
        return `mongodb://${encodeURIComponent(mongoUser)}:${encodeURIComponent(mongoPass)}@${mongoHost}/${mongoDb}?authSource=${encodeURIComponent(mongoAuthSource)}`;
    }
    return `mongodb://${mongoHost}/${mongoDb}`;
};
const mongoUrl = buildMongoUrl();
exports.AppDataSource = new typeorm_1.DataSource({
    type: "mongodb",
    url: mongoUrl,
    database: mongoDb,
    synchronize: true,
    logging: true,
    entities: [User_1.User, GameSession_1.GameSession, PlayerStats_1.PlayerStats],
});
//# sourceMappingURL=database.js.map