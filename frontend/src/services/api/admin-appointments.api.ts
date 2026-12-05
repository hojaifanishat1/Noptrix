import apiClient from "./client";
import type { ApiResponse } from "@/types/api";

export type AdminAppointmentStatus =
    | "INVITED"
    | "ACCEPTED"
    | "ACTIVATED"
    | "REVOKED"
    | "EXPIRED";

export interface AdminAppointment {
    _id: string;
    status: AdminAppointmentStatus;
    category: "ADMINISTRATOR" | "SUPER_ADMINISTRATOR";
    expiresAt: string;
}

export interface AdminAppointmentInvitationDetails {
    name: string;
    email: string;
    vacancyTitle: string;
    category: "ADMINISTRATOR" | "SUPER_ADMINISTRATOR";
    expiresAt: string;
}

export const adminAppointmentsApi = {
    async create(applicationId: string): Promise<AdminAppointment> {
        const response = await apiClient.post<
            ApiResponse<AdminAppointment>
        >("/admin-appointments", { applicationId });
        return response.data.data;
    },

    async getByApplication(
        applicationId: string,
    ): Promise<AdminAppointment | null> {
        const response = await apiClient.get<
            ApiResponse<AdminAppointment | null>
        >(`/admin-appointments/application/${applicationId}`);
        return response.data.data;
    },

    async activate(appointmentId: string): Promise<void> {
        await apiClient.post(`/admin-appointments/${appointmentId}/activate`);
    },

    async revoke(appointmentId: string): Promise<void> {
        await apiClient.post(`/admin-appointments/${appointmentId}/revoke`);
    },

    async getInvitation(
        token: string,
    ): Promise<AdminAppointmentInvitationDetails> {
        const response = await apiClient.get<
            ApiResponse<AdminAppointmentInvitationDetails>
        >(`/admin-appointments/invitation/${encodeURIComponent(token)}`);
        return response.data.data;
    },

    async acceptInvitation(token: string): Promise<void> {
        await apiClient.post(
            `/admin-appointments/invitation/${encodeURIComponent(token)}/accept`,
        );
    },
};
