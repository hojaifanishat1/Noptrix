import apiClient from "./client";
import type { ApiResponse, PaginatedResponse } from "@/types/api";

export interface RestrictedApplicationInvitation {
    _id: string;
    email: string;
    status: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";
    expiresAt: string;
    createdAt: string;
}

export interface RestrictedVacancyInvitationDetails {
    title: string;
    jobTitle: string;
    department: string;
    vacancyType: "ADMINISTRATOR" | "SUPER_ADMINISTRATOR";
    description: string;
    responsibilities: string[];
    requirements: string[];
    qualifications: string[];
    skills: string[];
    employmentType: string;
    location?: string;
    isRemote: boolean;
    salaryType: string;
    salaryMin?: number;
    salaryMax?: number;
    salaryCurrency?: string;
    applicationDeadline?: string;
    candidateName: string;
}

export interface SubmitRestrictedApplicationInput {
    phone?: string;
    resumeUrl?: string;
    coverLetter?: string;
}

export const restrictedApplicationInvitationsApi = {
    async create(input: {
        vacancyId: string;
        email: string;
    }): Promise<{ invitationId: string; email: string; expiresAt: string }> {
        const response = await apiClient.post<
            ApiResponse<{ invitationId: string; email: string; expiresAt: string }>
        >("/job-applications/restricted-invitations", input);
        return response.data.data;
    },

    async list(
        vacancyId: string,
    ): Promise<RestrictedApplicationInvitation[]> {
        const response = await apiClient.get<
            ApiResponse<RestrictedApplicationInvitation[]> & {
                pagination: PaginatedResponse<RestrictedApplicationInvitation>["pagination"];
            }
        >("/job-applications/restricted-invitations", {
            params: { vacancyId, page: 1, limit: 100 },
        });
        return response.data.data;
    },

    async revoke(invitationId: string): Promise<void> {
        await apiClient.post(
            `/job-applications/restricted-invitations/${invitationId}/revoke`,
        );
    },

    async getForCandidate(
        token: string,
    ): Promise<RestrictedVacancyInvitationDetails> {
        const response = await apiClient.get<
            ApiResponse<RestrictedVacancyInvitationDetails>
        >(
            `/job-applications/restricted-invitations/${encodeURIComponent(token)}`,
        );
        return response.data.data;
    },

    async submit(
        token: string,
        input: SubmitRestrictedApplicationInput,
    ): Promise<void> {
        await apiClient.post(
            `/job-applications/restricted-invitations/${encodeURIComponent(token)}/application`,
            input,
        );
    },
};
