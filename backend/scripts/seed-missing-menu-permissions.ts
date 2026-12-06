import { connectDatabase, disconnectDatabase } from "../src/config/database";
import { Permission } from "../src/modules/permissions/permission.model";

const missingPermissions = [
  ["activity-logs", "read", "activity-logs.read"],
  ["area_fee_overrides", "read", "area_fee_overrides.read"],
  ["delivery_areas", "read", "delivery_areas.read"],
  ["delivery_methods", "read", "delivery_methods.read"],
  ["warehouses", "read", "warehouses.read"],
] as const;

const run = async (): Promise<void> => {
  await connectDatabase();

  for (const [resource, action, key] of missingPermissions) {
    await Permission.updateOne(
      { key },
      {
        $setOnInsert: {
          resource,
          action,
          key,
          description: `${resource} ${action} permission.`,
          isSystemPermission: true,
          status: "ACTIVE",
        },
      },
      { upsert: true, runValidators: true },
    );

    const permission = await Permission.findOne({ key })
      .select("key status")
      .lean()
      .exec();

    if (!permission || permission.status !== "ACTIVE") {
      throw new Error(`Permission is not ACTIVE: ${key}`);
    }

    console.log(`Verified: ${key} (${permission.status})`);
  }

  console.log("Missing menu permissions verified successfully.");
};

run()
  .catch((error: unknown) => {
    console.error("Permission seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
