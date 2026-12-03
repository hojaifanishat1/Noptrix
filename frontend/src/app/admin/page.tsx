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
                <div className="rounded-lg bg-primary/10 p-2 text-primary">
                    <Icon
                        size={17}
                        strokeWidth={1.8}
                    />
                </div>

                <span className="truncate text-sm font-medium text-foreground">
                    {label}
                </span>
            </div>

            <span className="flex items-center gap-2 text-sm font-bold tabular-nums text-foreground">
                <span>{formatNumber(value)}</span>
                {href && (
                    <ArrowRight
                        aria-hidden="true"
                        size={15}
                        className="text-muted-foreground opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100"
                    />
                )}
            </span>
        </>
    );

    if (href) {
        return (
            <Link
                href={href}
                className="group flex items-center justify-between rounded-xl border border-transparent px-3 py-3 transition-colors duration-200 hover:border-border/70 hover:bg-primary/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 motion-reduce:transition-none"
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
                    icon={BarChart3}
                    breadcrumbs={[
                        { label: "Command Center", href: "/admin/quick-actions" },
                        { label: accountLabel },
                    ]}
                    description={
                        isEmployee
                            ? `Your dashboard and available sections follow the permissions assigned to the ${roleLabel} role.`
                            : "Monitor your NOPTRIX platform, applications, sellers, riders, and customer activity from one place."
                    }
                    eyebrow={accountLabel}
                    className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-r from-card to-primary/[0.035] px-5 py-6 shadow-sm sm:px-7 sm:py-7"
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
                    className="rounded-2xl border-border/70 shadow-sm"
                >
                    <StatsCards
                        columns={5}
                    className="gap-4 md:grid-cols-3 [&>div]:min-h-[132px] [&>div]:rounded-2xl [&>div]:border-border/70 [&>div]:transition-[transform,border-color,box-shadow] [&>div:hover]:-translate-y-0.5 [&>div:hover]:shadow-md"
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

            {canSeeAttention && dashboard && <section className="mt-8" aria-labelledby="dashboard-attention-heading">
                <div className="mb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                        Action queue
                    </p>
                    <h2 id="dashboard-attention-heading" className="mt-1 text-lg font-semibold text-foreground">
                        Requires Attention
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Items currently waiting for administration.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    {dashboard.access.sellerApplications && <Link
                        href="/admin/seller-applications"
                        className="group relative flex min-h-52 flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 motion-reduce:transition-none sm:p-6"
                    >
                        <div className="flex items-center justify-between">
                            <div className="rounded-2xl bg-primary/10 p-3.5 text-primary ring-1 ring-primary/15 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none">
                                <Store
                                    size={21}
                                    strokeWidth={1.8}
                                />
                            </div>

                            <ArrowRight
                                size={18}
                                aria-hidden="true"
                                className="text-muted-foreground transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                            />
                        </div>

                        <p className="mt-6 text-4xl font-bold tracking-tight text-foreground tabular-nums">
                            {formatNumber(
                                dashboard.counts
                                    .pendingSellerApplications,
                            )}
                        </p>

                        <p className="mt-1 text-sm font-semibold text-foreground">
                            Seller applications
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                            Submitted or under review
                        </p>
                    </Link>}

                    {dashboard.access.jobApplications && <Link
                        href="/admin/job-applications"
                        className="group relative flex min-h-52 flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 motion-reduce:transition-none sm:p-6"
                    >
                        <div className="flex items-center justify-between">
                            <div className="rounded-2xl bg-primary/10 p-3.5 text-primary ring-1 ring-primary/15 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none">
                                <BriefcaseBusiness
                                    size={21}
                                    strokeWidth={1.8}
                                />
                            </div>

                            <ArrowRight
                                size={18}
                                aria-hidden="true"
                                className="text-muted-foreground transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                            />
                        </div>

                        <p className="mt-6 text-4xl font-bold tracking-tight text-foreground tabular-nums">
                            {formatNumber(
                                dashboard.counts
                                    .pendingJobApplications,
                            )}
                        </p>

                        <p className="mt-1 text-sm font-semibold text-foreground">
                            Job applications
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                            Applications requiring review
                        </p>
                    </Link>}
                </div>
            </section>}


            {/* Application Charts */}

            {canSeePipelines && (
                <section className="mt-8 grid min-w-0 gap-5 xl:grid-cols-2 xl:gap-6 [&_.noptrix-chart-card]:border-border/70 [&_.noptrix-chart-card]:transition-[transform,border-color,box-shadow] [&_.noptrix-chart-card:hover]:-translate-y-0.5 [&_.noptrix-chart-card:hover]:shadow-md">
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

            {canSeePipelines && <section className="mt-8 grid gap-5 lg:grid-cols-2 xl:gap-6" aria-label="Application pipelines">

                {/* Seller Pipeline */}

                {dashboard.access.sellerApplications &&
                <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-[border-color,box-shadow] duration-200 hover:shadow-md motion-reduce:transition-none sm:p-6">
                    <div className="flex items-start justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-foreground">
                                Seller Pipeline
                            </h2>

                            <p className="mt-1 text-sm text-muted-foreground">
                                Seller application lifecycle.
                            </p>
                        </div>

                        <Store
                            size={21}
                            strokeWidth={1.8}
                            aria-hidden="true"
                            className="text-primary"
                        />
                    </div>

                    <div className="mt-5 divide-y divide-border/70">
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
                <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-[border-color,box-shadow] duration-200 hover:shadow-md motion-reduce:transition-none sm:p-6">
                    <div className="flex items-start justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-foreground">
                                Recruitment Pipeline
                            </h2>

                            <p className="mt-1 text-sm text-muted-foreground">
                                Job application lifecycle.
                            </p>
                        </div>

                        <BriefcaseBusiness
                            size={21}
                            strokeWidth={1.8}
                            aria-hidden="true"
                            className="text-primary"
                        />
                    </div>

                    <div className="mt-5 divide-y divide-border/70">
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
                <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-semibold text-foreground">
                                Commerce Metrics
                            </h2>

                            <p className="mt-1 text-sm text-muted-foreground">
                                These metrics will become available as
                                commerce modules are implemented.
                            </p>
                        </div>

                        <BarChart3
                            size={21}
                            strokeWidth={1.8}
                            aria-hidden="true"
                            className="text-primary"
                        />
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                        <div className="rounded-2xl border border-dashed border-border bg-muted/40 p-4 sm:p-5">
                            <div className="flex items-center gap-2">
                                <ShoppingCart
                                    size={17}
                                    aria-hidden="true"
                                    className="text-primary"
                                />

                                <span className="text-sm font-semibold text-foreground">
                                    Orders
                                </span>
                            </div>

                            <p className="mt-3 text-sm font-medium text-muted-foreground">
                                Coming with Orders module
                            </p>
                        </div>

                        <div className="rounded-2xl border border-dashed border-border bg-muted/40 p-4 sm:p-5">
                            <div className="flex items-center gap-2">
                                <Package
                                    size={17}
                                    aria-hidden="true"
                                    className="text-primary"
                                />

                                <span className="text-sm font-semibold text-foreground">
                                    Products
                                </span>
                            </div>

                            <p className="mt-3 text-sm font-medium text-muted-foreground">
                                Coming with Catalog module
                            </p>
                        </div>

                        <div className="rounded-2xl border border-dashed border-border bg-muted/40 p-4 sm:p-5">
                            <div className="flex items-center gap-2">
                                <BarChart3
                                    size={17}
                                    aria-hidden="true"
                                    className="text-primary"
                                />

                                <span className="text-sm font-semibold text-foreground">
                                    Revenue
                                </span>
                            </div>

                            <p className="mt-3 text-sm font-medium text-muted-foreground">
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
