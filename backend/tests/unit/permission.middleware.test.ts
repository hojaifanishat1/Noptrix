import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { requirePermission } from "../../src/middlewares/permission.middleware";

describe("requirePermission", () => {
  it("allows owners through user-specific menu denials", async () => {
    const app = express();
    app.get(
      "/protected",
      (req, _res, next) => {
        req.ownerAuth = {
          ownerId: "owner-id",
          userId: "owner-id",
          role: "OWNER",
          secretVerified: true,
          claims: {},
        };
        req.menuPermissionDenials = ["orders.read"];
        next();
      },
      requirePermission("orders.create"),
      (_req, res) => res.sendStatus(204),
    );

    const response = await request(app).get("/protected");

    expect(response.status).toBe(204);
  });

  it("rejects requests without an authenticated user or admin", async () => {
    const app = express();
    app.get("/protected", requirePermission("orders.read"), (_req, res) =>
      res.sendStatus(204),
    );

    const response = await request(app).get("/protected");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Authentication required.");
  });

  it("denies role-granted actions when the user has a menu denial", async () => {
    const app = express();
    app.get(
      "/protected",
      (req, _res, next) => {
        req.adminAuth = {
          adminId: "admin-id",
          role: "ADMIN",
          permissions: ["orders.create"],
          secretVerified: true,
          claims: {},
        };
        req.permissions = ["orders.create"];
        req.menuPermissionDenials = ["orders.read"];
        next();
      },
      requirePermission("orders.create"),
      (_req, res) => res.sendStatus(204),
    );

    const response = await request(app).get("/protected");

    expect(response.status).toBe(403);
  });

  it("does not grant an action when only the read permission is assigned", async () => {
    const app = express();
    app.get(
      "/protected",
      (req, _res, next) => {
        req.adminAuth = {
          adminId: "admin-id",
          role: "ADMIN",
          permissions: ["orders.read"],
          secretVerified: true,
          claims: {},
        };
        req.permissions = ["orders.read"];
        next();
      },
      requirePermission("orders.create"),
      (_req, res) => res.sendStatus(204),
    );

    const response = await request(app).get("/protected");

    expect(response.status).toBe(403);
  });
});
