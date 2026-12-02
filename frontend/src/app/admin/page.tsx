"use client";

import {
    useEffect,
    useState,
} from "react";

import Link from "next/link";

import {
    AlertCircle,
    ArrowRight,
    BarChart3,
    BriefcaseBusiness,
    CheckCircle2,
    ClipboardList,
    Clock3,
    Package,
    RefreshCw,
    ShoppingCart,
    Store,
    Truck,
    Users,
    UserRound,
} from "lucide-react";

import {
    useAuthStore,
} from "@/stores/auth.store";

import {
    getDashboardOverview,
} from "@/services/api/dashboard.api";

import type {
    DashboardOverview,
} from "@/types/dashboard";

import {
    AnimatedBarGraph,
    AnimatedDonutChart,
} from "@/components/admin/analytics/AnalyticsCharts";
import {
    ErrorState,
    LoadingState,
    PageContainer,
    PageHeader,
    SectionCard,
    StatsCards,
} from "@/components/admin/ui";
import {
    Button,
} from "@/components/ui";


/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function formatNumber(
    value: number,
): string {
    return new Intl.NumberFormat(
        "en-US",
    ).format(value);
}


/*
|--------------------------------------------------------------------------
| Pipeline Row
|--------------------------------------------------------------------------
*/

interface PipelineRowProps {
    label: string;
    value: number;
    icon: typeof Clock3;
    href?: string;
}

function PipelineRow({
    label,
    value,
    icon: Icon,
    href,
}: PipelineRowProps) {
    const content = (
        <>
            <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-lg bg-gray-100 p-2 text-gray-600">
                    <Icon
                        size={17}
                        strokeWidth={1.8}
                    />
                </div>

                <span className="truncate text-sm font-medium text-gray-700">
                    {label}
                </span>
            </div>

            <span className="text-sm font-bold text-gray-900">
                {formatNumber(value)}
            </span>
        </>
    );

    if (href) {
        return (
            <Link
                href={href}
                className="group flex items-center justify-between rounded-xl border border-transparent px-3 py-3 transition-all duration-200 hover:border-gray-100 hover:bg-slate-50 hover:shadow-sm dark:hover:border-gray-800 dark:hover:bg-gray-800/70"
            >
                {content}
            </Link>
        );
    }

    return (
        <div className="flex items-center justify-between rounded-xl px-3 py-3">
            {content}
        </div>
    );
}


/*
|--------------------------------------------------------------------------
| Dashboard
|--------------------------------------------------------------------------
*/

export default function AdminPage() {
    const user = useAuthStore(
        (state) => state.user,
    );

    const [
        dashboard,
        setDashboard,
    ] = useState<DashboardOverview | null>(null);

    const [
        isLoading,
        setIsLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState<string | null>(null);

    const isOwner =
        user?.accountType === "OWNER";

    const isEmployee =
        user?.accountType === "EMPLOYEE";

    const roleLabel =
        user?.role
            ?.trim()
            .toLowerCase()
            .split(/[_\s-]+/)
            .filter(Boolean)
            .map((part) =>
                part.charAt(0).toUpperCase() +
                part.slice(1),
            )
            .join(" ") || "Employee";

    const dashboardTitle =
        isOwner
            ? "Owner Dashboard"
            : isEmployee
                ? `${roleLabel} Dashboard`
                : "Admin Dashboard";

    const accountLabel =
        isOwner
            ? "Owner"
            : isEmployee
                ? roleLabel
                : "Administrator";

    const canSeeDashboardOverview =
        dashboard !== null &&
        (
            dashboard.access.users ||
            dashboard.access.customers ||
            dashboard.access.admins ||
            dashboard.access.sellers ||
            dashboard.access.riders
        );

    const canSeeAttention =
        dashboard !== null &&
        (
            dashboard.access.sellerApplications ||
            dashboard.access.jobApplications
        );

    const canSeePipelines =
        dashboard !== null &&
        (
            dashboard.access.sellerApplications ||
            dashboard.access.jobApplications
        );

    const hasEmployeeDashboardContent =
        canSeeDashboardOverview ||
        canSeeAttention ||
        canSeePipelines;


    /*
     * Load dashboard
     */
    async function loadDashboard() {
        try {
            setError(null);
            setIsLoading(true);

            const data =
                await getDashboardOverview();

            setDashboard(data);
        } catch {
            setError(
                "Unable to load dashboard data.",
            );
        } finally {
            setIsLoading(false);
        }
    }


    useEffect(() => {
        // The dashboard must load once when the page mounts.
        // The loader manages the async request lifecycle and its state.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadDashboard();
    }, []);


    /*
     |--------------------------------------------------------------------------
     | Loading
     |--------------------------------------------------------------------------
     */

    if (isLoading) {
        return (
            <main className="admin-dashboard min-h-full bg-background">
                <PageContainer>
                    <LoadingState
                        label="Loading dashboard..."
                        className="min-h-[60vh]"
                    />
                </PageContainer>
            </main>
        );
    }


    /*
     |--------------------------------------------------------------------------
     | Error
     |--------------------------------------------------------------------------
     */

    if (error || !dashboard) {
        return (
            <main className="admin-dashboard min-h-full bg-background">
                <PageContainer className="flex min-h-[70vh] items-center justify-center">
                    <div className="w-full max-w-xl">
                        <ErrorState
                            title="Dashboard unavailable"
                            description={error ?? "No dashboard data is available."}
                            onRetry={() => void loadDashboard()}
                            className="w-full"
                        />
                    </div>
                </PageContainer>
            </main>
        );
    }


    const sellerApplications =
        dashboard.applications
            .sellerApplications;

    const jobApplications =
        dashboard.applications
            .jobApplications;


    /*
     |--------------------------------------------------------------------------
     | Render
     |--------------------------------------------------------------------------
     */

    return (
        <main className="admin-dashboard min-h-full bg-background">
            <PageContainer>
                <PageHeader
                    title={dashboardTitle}
                    description={
                        isEmployee
                            ? `Your dashboard and available sections follow the permissions assigned to the ${roleLabel} role.`
                            : "Monitor your NOPTRIX platform, applications, sellers, riders, and customer activity from one place."
                    }
                    eyebrow={accountLabel}
                    actions={
                        <Button
                            type="button"
                            variant="primary"
                            onClick={() => void loadDashboard()}
                        >
                            <RefreshCw size={16} strokeWidth={1.8} />
                            Refresh
                        </Button>
                    }
                />

            {isEmployee && dashboard && !hasEmployeeDashboardContent && (
                <SectionCard
                    title="No dashboard widgets assigned"
                    description={`Ask an administrator to assign dashboard permissions to the ${roleLabel} role. Your permitted sections will appear in the navigation.`}
                >
                    <p className="text-sm text-muted-foreground">
                        Dashboard widgets are shown only when your role has
                        permission to access their data.
                    </p>
                </SectionCard>
            )}


            {/* KPI Cards */}

            {canSeeDashboardOverview && dashboard && (
            <section>
                <SectionCard
                    title="Platform Overview"
                    description="Current platform account statistics."
                >
                    <StatsCards
                        columns={5}
                        items={[
                            ...(dashboard.access.users
                                ? [{ id: "users", label: "Users", value: formatNumber(dashboard.counts.users), description: "All platform users", icon: Users }]
                                : []),
                            ...(dashboard.access.customers
                                ? [{ id: "customers", label: "Customers", value: formatNumber(dashboard.counts.customers), description: "Customer profiles", icon: UserRound }]
                                : []),
                            ...(dashboard.access.admins
                                ? [{ id: "admins", label: "Admins", value: formatNumber(dashboard.counts.admins), description: "Active administrators", icon: Users }]
                                : []),
                            ...(dashboard.access.sellers
                                ? [{ id: "sellers", label: "Sellers", value: formatNumber(dashboard.counts.sellers), description: "Seller accounts", icon: Store }]
                                : []),
                            ...(dashboard.access.riders
                                ? [{ id: "riders", label: "Riders", value: formatNumber(dashboard.counts.riders), description: "Rider accounts", icon: Truck }]
                                : []),
                        ]}
                    />
                </SectionCard>
            </section>
            )}


            {/* Attention */}

            {canSeeAttention && dashboard && <section className="mt-8">
                <div className="mb-4">
                    <h2 className="text-lg font-semibold text-gray-900">
                        Requires Attention
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Items currently waiting for administration.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    {dashboard.access.sellerApplications && <Link
                        href="/admin/seller-applications"
                        className="group relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100/40 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-blue-900 dark:hover:shadow-black/30"
                    >
                        <div className="flex items-center justify-between">
                            <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 p-3.5 text-blue-700 shadow-sm ring-1 ring-blue-100 transition-transform duration-300 group-hover:scale-110 dark:from-blue-950 dark:to-indigo-950 dark:text-blue-300 dark:ring-blue-900">
                                <Store
                                    size={21}
                                    strokeWidth={1.8}
                                />
                            </div>

                            <ArrowRight
                                size={18}
                                className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-gray-700"
                            />
                        </div>

                        <p className="mt-6 text-3xl font-bold tracking-tight text-slate-950 tabular-nums dark:text-white">
                            {formatNumber(
                                dashboard.counts
                                    .pendingSellerApplications,
                            )}
                        </p>

                        <p className="mt-1 text-sm font-medium text-gray-700">
                            Seller applications
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                            Submitted or under review
                        </p>
                    </Link>}

                    {dashboard.access.jobApplications && <Link
                        href="/admin/job-applications"
                        className="group relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100/40 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-blue-900 dark:hover:shadow-black/30"
                    >
                        <div className="flex items-center justify-between">
                            <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 p-3.5 text-blue-700 shadow-sm ring-1 ring-blue-100 transition-transform duration-300 group-hover:scale-110 dark:from-blue-950 dark:to-indigo-950 dark:text-blue-300 dark:ring-blue-900">
                                <BriefcaseBusiness
                                    size={21}
                                    strokeWidth={1.8}
                                />
                            </div>

                            <ArrowRight
                                size={18}
                                className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-gray-700"
                            />
                        </div>

                        <p className="mt-6 text-3xl font-bold tracking-tight text-slate-950 tabular-nums dark:text-white">
                            {formatNumber(
                                dashboard.counts
                                    .pendingJobApplications,
                            )}
                        </p>

                        <p className="mt-1 text-sm font-medium text-gray-700">
                            Job applications
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                            Applications requiring review
                        </p>
                    </Link>}
                </div>
            </section>}


            {/* Application Charts */}

            {canSeePipelines && (
                <section className="mt-8 grid gap-6 xl:grid-cols-2">
                    {dashboard.access.sellerApplications && (
                        <AnimatedDonutChart
                            title="Seller Application Status"
                            description="Current seller application distribution"
                            data={[
                                { label: "Submitted", value: sellerApplications.submitted },
                                { label: "Under review", value: sellerApplications.underReview },
                                { label: "Approved", value: sellerApplications.approved },
                                { label: "Rejected", value: sellerApplications.rejected },
                            ]}
                        />
                    )}

                    {dashboard.access.jobApplications && (
                        <AnimatedBarGraph
                            title="Recruitment Pipeline"
                            description="Job applications by current lifecycle stage"
                            data={[
                                { label: "Submitted", value: jobApplications.submitted },
                                { label: "Review", value: jobApplications.underReview },
                                { label: "Shortlisted", value: jobApplications.shortlisted },
                                { label: "Interview", value: jobApplications.interview },
                                { label: "Selected", value: jobApplications.selected },
                                { label: "Rejected", value: jobApplications.rejected },
                                { label: "Withdrawn", value: jobApplications.withdrawn },
                            ]}
                        />
                    )}
                </section>
            )}

            {/* Pipelines */}

            {canSeePipelines && <section className="mt-8 grid gap-6 lg:grid-cols-2">

                {/* Seller Pipeline */}

                {dashboard.access.sellerApplications &&
                <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:border-gray-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700">
                    <div className="flex items-start justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900">
                                Seller Pipeline
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Seller application lifecycle.
                            </p>
                        </div>

                        <Store
                            size={21}
                            strokeWidth={1.8}
                            className="text-gray-400"
                        />
                    </div>

                    <div className="mt-5 space-y-1">
                        <PipelineRow
                            label="Submitted"
                            value={
                                sellerApplications.submitted
                            }
                            icon={ClipboardList}
                            href="/admin/seller-applications"
                        />

                        <PipelineRow
                            label="Under review"
                            value={
                                sellerApplications.underReview
                            }
                            icon={Clock3}
                            href="/admin/seller-applications"
                        />

                        <PipelineRow
                            label="Approved"
                            value={
                                sellerApplications.approved
                            }
                            icon={CheckCircle2}
                            href="/admin/seller-applications"
                        />

                        <PipelineRow
                            label="Rejected"
                            value={
                                sellerApplications.rejected
                            }
                            icon={AlertCircle}
                            href="/admin/seller-applications"
                        />
                    </div>
                </div>
                }

                {/* Recruitment Pipeline */}

                {dashboard.access.jobApplications &&
                <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:border-gray-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700">
                    <div className="flex items-start justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900">
                                Recruitment Pipeline
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Job application lifecycle.
                            </p>
                        </div>

                        <BriefcaseBusiness
                            size={21}
                            strokeWidth={1.8}
                            className="text-gray-400"
                        />
                    </div>

                    <div className="mt-5 space-y-1">
                        <PipelineRow
                            label="Submitted"
                            value={
                                jobApplications.submitted
                            }
                            icon={ClipboardList}
                            href="/admin/job-applications"
                        />

                        <PipelineRow
                            label="Under review"
                            value={
                                jobApplications.underReview
                            }
                            icon={Clock3}
                            href="/admin/job-applications"
                        />

                        <PipelineRow
                            label="Shortlisted"
                            value={
                                jobApplications.shortlisted
                            }
                            icon={Users}
                            href="/admin/job-applications"
                        />

                        <PipelineRow
                            label="Interview"
                            value={
                                jobApplications.interview
                            }
                            icon={BriefcaseBusiness}
                            href="/admin/job-applications"
                        />

                        <PipelineRow
                            label="Selected"
                            value={
                                jobApplications.selected
                            }
                            icon={CheckCircle2}
                            href="/admin/job-applications"
                        />
                    </div>
                </div>
                }
            </section>
            }


            {/* Commerce Availability */}

            {(!isEmployee || isOwner) && <section className="mt-8">
                <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:border-gray-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900">
                                Commerce Metrics
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                These metrics will become available as
                                commerce modules are implemented.
                            </p>
                        </div>

                        <BarChart3
                            size={21}
                            strokeWidth={1.8}
                            className="text-gray-400"
                        />
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                        <div className="group rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-5 transition-all duration-300 hover:border-blue-300 hover:bg-blue-50/50 dark:border-gray-700 dark:bg-gray-800/50 dark:hover:border-blue-900">
                            <div className="flex items-center gap-2">
                                <ShoppingCart
                                    size={17}
                                    className="text-gray-400"
                                />

                                <span className="text-sm font-medium text-gray-600">
                                    Orders
                                </span>
                            </div>

                            <p className="mt-3 text-sm font-semibold text-gray-400">
                                Coming with Orders module
                            </p>
                        </div>

                        <div className="group rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-5 transition-all duration-300 hover:border-blue-300 hover:bg-blue-50/50 dark:border-gray-700 dark:bg-gray-800/50 dark:hover:border-blue-900">
                            <div className="flex items-center gap-2">
                                <Package
                                    size={17}
                                    className="text-gray-400"
                                />

                                <span className="text-sm font-medium text-gray-600">
                                    Products
                                </span>
                            </div>

                            <p className="mt-3 text-sm font-semibold text-gray-400">
                                Coming with Catalog module
                            </p>
                        </div>

                        <div className="group rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-5 transition-all duration-300 hover:border-blue-300 hover:bg-blue-50/50 dark:border-gray-700 dark:bg-gray-800/50 dark:hover:border-blue-900">
                            <div className="flex items-center gap-2">
                                <BarChart3
                                    size={17}
                                    className="text-gray-400"
                                />

                                <span className="text-sm font-medium text-gray-600">
                                    Revenue
                                </span>
                            </div>

                            <p className="mt-3 text-sm font-semibold text-gray-400">
                                Coming with Orders & Payments
                            </p>
                        </div>
                    </div>
                </div>
            </section>}


            {/* Footer status */}

            <div className="mt-9 flex flex-col gap-3 border-t border-slate-200/80 pt-5 text-xs font-medium text-slate-400 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
                <span>
                    NOPTRIX Command Center
                </span>

                <span>
                    Updated{" "}
                    {new Date(
                        dashboard.generatedAt,
                    ).toLocaleString()}
                </span>
            </div>
            </PageContainer>
        </main>
    );
}
