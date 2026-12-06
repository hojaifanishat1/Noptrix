import { connectDatabase, disconnectDatabase } from "../src/config/database";
import { Permission } from "../src/modules/permissions/permission.model";

const permissions = [
  ["broadcast", "send", "broadcast.send"],
  ["broadcast", "read", "broadcast.read"],
  ["users", "read", "users.read"],
  ["customers", "read", "customers.read"],
  ["seller_opportunities", "read", "seller_opportunities.read"],
  ["rider_invitations", "read", "rider_invitations.read"],
] as const;

const run = async (): Promise<void> => {
  await connectDatabase();

  for (const [resource, action, key] of permissions) {
    await Permission.updateOne(
      { key },
      {
        $set: {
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
      throw new Error(`Failed to activate permission: ${key}`);
    }

    console.log(`Verified: ${key} (${permission.status})`);
  }

  console.log("All six permissions are ACTIVE.");
};

run()
  .catch((error: unknown) => {
    console.error("Permission update failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
