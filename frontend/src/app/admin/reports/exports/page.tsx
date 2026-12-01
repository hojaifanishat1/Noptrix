import { AdminAuthGuard } from "@/components/common/AdminAuthGuard";
import ExportJobsWorkspace from "@/features/developer-operations/export-jobs-workspace";

export default function ExportCenterPage() {
  return (
    <AdminAuthGuard>
      <div className="space-y-2">
        <div className="px-4 pt-5 md:px-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Export Center
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Create, monitor, retry and securely download business data exports.
          </p>
        </div>

        <ExportJobsWorkspace />
      </div>
    </AdminAuthGuard>
  );
}
