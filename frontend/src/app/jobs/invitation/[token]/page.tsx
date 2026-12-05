"use client";

import { isAxiosError } from "axios";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/stores/auth.store";
import {
    restrictedApplicationInvitationsApi,
    type RestrictedVacancyInvitationDetails,
} from "@/services/api/restricted-application-invitations.api";

const getErrorMessage = (error: unknown): string => {
    if (isAxiosError(error)) {
        const message = error.response?.data?.message;
        if (typeof message === "string" && message.trim()) return message;
    }
    return error instanceof Error
        ? error.message
        : "Unable to load this private application invitation.";
};

export default function RestrictedApplicationInvitationPage() {
    const params = useParams<{ token: string }>();
    const router = useRouter();
    const user = useAuthStore((state) => state.user);
    const isLoadingAuth = useAuthStore((state) => state.isLoading);
    const token = typeof params?.token === "string" ? params.token : "";
    const nextPath = `/jobs/invitation/${encodeURIComponent(token)}`;
    const accountError =
        user && user.accountType !== "USER"
            ? "Sign in with the NOPTRIX user account invited to apply."
            : "";
    const [invitation, setInvitation] =
        useState<RestrictedVacancyInvitationDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState("");
    const [phone, setPhone] = useState("");
    const [resumeUrl, setResumeUrl] = useState("");
    const [coverLetter, setCoverLetter] = useState("");
    const waitingForInvitation =
        isLoadingAuth ||
        !user ||
        (user.accountType === "USER" && loading);

    const loadInvitation = useCallback(async () => {
        if (!token || user?.accountType !== "USER") return;
        try {
            const result =
                await restrictedApplicationInvitationsApi.getForCandidate(token);
            setInvitation(result);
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

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!invitation) return;
        try {
            setSubmitting(true);
            setError("");
            await restrictedApplicationInvitationsApi.submit(token, {
                phone: phone.trim() || undefined,
                resumeUrl: resumeUrl.trim() || undefined,
                coverLetter: coverLetter.trim() || undefined,
            });
            setSubmitted(true);
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen bg-gray-50 px-4 py-10 text-gray-900 sm:py-16">
            <section className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-9">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
                    NOPTRIX · Private recruitment
                </p>
                {waitingForInvitation ? (
                    <p className="mt-6 text-sm text-gray-600">Loading your invitation...</p>
                ) : submitted ? (
                    <>
                        <h1 className="mt-4 text-2xl font-bold">Application submitted</h1>
                        <p className="mt-3 text-sm leading-6 text-gray-600">
                            Thank you. Your private application has been received and will be reviewed by the Owner.
                        </p>
                    </>
                ) : invitation ? (
                    <>
                        <h1 className="mt-4 text-2xl font-bold">{invitation.title}</h1>
                        <p className="mt-2 text-sm text-gray-600">
                            {invitation.jobTitle} · {invitation.department} · {invitation.vacancyType === "ADMINISTRATOR" ? "Administrator" : "Super Administrator"}
                        </p>
                        <div className="mt-6 rounded-xl bg-gray-50 p-4 text-sm leading-6 text-gray-700">
                            <p>{invitation.description}</p>
                        </div>
                        <p className="mt-5 text-sm text-gray-600">
                            Applying as <strong>{invitation.candidateName}</strong> ({user?.email}). This private invitation is bound to your verified account.
                        </p>
                        <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4">
                            <label className="block text-sm font-medium text-gray-700">
                                Phone
                                <input
                                    value={phone}
                                    onChange={(event) => setPhone(event.target.value)}
                                    type="tel"
                                    maxLength={30}
                                    className="mt-1.5 h-11 w-full rounded-lg border border-gray-300 px-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </label>
                            <label className="block text-sm font-medium text-gray-700">
                                Resume URL
                                <input
                                    value={resumeUrl}
                                    onChange={(event) => setResumeUrl(event.target.value)}
                                    type="url"
                                    maxLength={2000}
                                    className="mt-1.5 h-11 w-full rounded-lg border border-gray-300 px-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    placeholder="https://..."
                                />
                            </label>
                            <label className="block text-sm font-medium text-gray-700">
                                Cover letter
                                <textarea
                                    value={coverLetter}
                                    onChange={(event) => setCoverLetter(event.target.value)}
                                    rows={6}
                                    maxLength={10000}
                                    className="mt-1.5 w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </label>
                            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                            <Button type="submit" disabled={submitting} className="w-full">
                                {submitting ? "Submitting..." : "Submit private application"}
                            </Button>
                        </form>
                    </>
                ) : (
                    <>
                        <h1 className="mt-4 text-2xl font-bold">Invitation unavailable</h1>
                        <p role="alert" className="mt-3 text-sm leading-6 text-red-700">
                            {accountError || error || "This private application invitation is invalid, expired, or already used."}
                        </p>
                    </>
                )}
            </section>
        </main>
    );
}
