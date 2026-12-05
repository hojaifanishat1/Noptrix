"use client";

import { isAxiosError } from "axios";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { adminAppointmentsApi, type AdminAppointmentInvitationDetails } from "@/services/api/admin-appointments.api";
import { useAuthStore } from "@/stores/auth.store";

const getErrorMessage = (error: unknown): string => {
    if (isAxiosError(error)) {
        const message = error.response?.data?.message;
        if (typeof message === "string" && message.trim()) return message;
    }
    return error instanceof Error
        ? error.message
        : "Unable to load this appointment invitation.";
};

export default function AdminAppointmentInvitationPage() {
    const params = useParams<{ token: string }>();
    const router = useRouter();
    const user = useAuthStore((state) => state.user);
    const isLoadingAuth = useAuthStore((state) => state.isLoading);
    const token = typeof params?.token === "string" ? params.token : "";
    const nextPath = `/admin-appointment/${encodeURIComponent(token)}`;
    const accountError =
        user && user.accountType !== "USER"
            ? "Sign in with the NOPTRIX user account associated with this appointment."
            : "";
    const [invitation, setInvitation] =
        useState<AdminAppointmentInvitationDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [accepting, setAccepting] = useState(false);
    const [accepted, setAccepted] = useState(false);
    const [error, setError] = useState("");
    const waitingForInvitation =
        isLoadingAuth ||
        !user ||
        (user.accountType === "USER" && loading);

    const loadInvitation = useCallback(async () => {
        if (!token || user?.accountType !== "USER") return;
        try {
            setInvitation(await adminAppointmentsApi.getInvitation(token));
            setError("");
        } catch (requestError) {
            setError(getErrorMessage(requestError));
            setInvitation(null);
        } finally {
            setLoading(false);
        }
    }, [token, user?.accountType]);

    useEffect(() => {
        if (isLoadingAuth) return;
        if (!user) {
            router.replace(`/customer/login?next=${encodeURIComponent(nextPath)}`);
            return;
        }
        if (user.accountType !== "USER") {
            return;
        }
        const timer = window.setTimeout(() => {
            void loadInvitation();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [isLoadingAuth, loadInvitation, nextPath, router, user]);

    const accept = async () => {
        try {
            setAccepting(true);
            setError("");
            await adminAppointmentsApi.acceptInvitation(token);
            setAccepted(true);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setAccepting(false);
        }
    };

    return (
        <main className="min-h-screen bg-gray-50 px-4 py-10 text-gray-900 sm:py-16">
            <section className="mx-auto max-w-xl rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-9">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
                    NOPTRIX · Appointment
                </p>
                {waitingForInvitation ? (
                    <p className="mt-6 text-sm text-gray-600">Loading your appointment...</p>
                ) : accepted ? (
                    <>
                        <h1 className="mt-4 text-2xl font-bold">Appointment accepted</h1>
                        <p className="mt-3 text-sm leading-6 text-gray-600">
                            Your acceptance is recorded. The Owner must review and explicitly activate the account before any Administrator permissions are granted.
                        </p>
                    </>
                ) : invitation ? (
                    <>
                        <h1 className="mt-4 text-2xl font-bold">Review your appointment</h1>
                        <p className="mt-3 text-sm leading-6 text-gray-600">
                            The Owner has invited {invitation.name} to accept the {invitation.category === "ADMINISTRATOR" ? "Administrator" : "Super Administrator"} appointment for <strong>{invitation.vacancyTitle}</strong>.
                        </p>
                        <p className="mt-3 text-sm text-gray-600">
                            Account: {invitation.email}
                        </p>
                        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900">
                            Accepting does not activate the account or grant a role. The Owner must perform that separate step.
                        </p>
                        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
                        <Button type="button" onClick={() => void accept()} disabled={accepting} className="mt-6 w-full">
                            {accepting ? "Accepting..." : "Accept appointment"}
                        </Button>
                    </>
                ) : (
                    <>
                        <h1 className="mt-4 text-2xl font-bold">Appointment unavailable</h1>
                        <p role="alert" className="mt-3 text-sm leading-6 text-red-700">
                            {accountError || error || "This appointment invitation is invalid, expired, or no longer active."}
                        </p>
                    </>
                )}
            </section>
        </main>
    );
}
