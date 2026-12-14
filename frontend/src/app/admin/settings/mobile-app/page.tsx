"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Save, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { settingsApi } from "@/services/api/settings.api";

type AppKey = "customer" | "seller" | "rider";

interface AppSettings {
    enabled: boolean;
    maintenanceMode: boolean;
    maintenanceMessage: string;
    minimumVersion: string;
    latestVersion: string;
    forceUpdate: boolean;
    updateMessage: string;
    androidStoreUrl: string;
    iosStoreUrl: string;
}

type MobileAppSettings = Record<AppKey, AppSettings>;

const defaultApp = (): AppSettings => ({
    enabled: true,
    maintenanceMode: false,
    maintenanceMessage: "",
    minimumVersion: "1.0.0",
    latestVersion: "1.0.0",
    forceUpdate: false,
    updateMessage: "",
    androidStoreUrl: "",
    iosStoreUrl: "",
});

const defaults: MobileAppSettings = {
    customer: defaultApp(),
    seller: defaultApp(),
    rider: defaultApp(),
};

const appLabels: Record<AppKey, string> = {
    customer: "Customer App",
    seller: "Seller App",
    rider: "Rider App",
};

const getError = (error: unknown) => {
    if (
        error &&
        typeof error === "object" &&
        "response" in error
    ) {
        const response = (
            error as {
                response?: {
                    data?: { message?: string };
                };
            }
        ).response;

        if (response?.data?.message) {
            return response.data.message;
        }
    }

    return error instanceof Error
        ? error.message
        : "Unable to complete request.";
};

export default function MobileAppSettingsPage() {
    const [settings, setSettings] =
        useState<MobileAppSettings>(defaults);

    const [activeApp, setActiveApp] =
        useState<AppKey>("customer");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        let active = true;

        settingsApi.getCategory("mobile-app")
            .then((record) => {
                if (!active) return;

                const values = record.values as Partial<MobileAppSettings>;

                setSettings({
                    customer: { ...defaults.customer, ...values.customer },
                    seller: { ...defaults.seller, ...values.seller },
                    rider: { ...defaults.rider, ...values.rider },
                });

                setError("");
            })
            .catch((err: unknown) => {
                if (active) setError(getError(err));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    const current = settings[activeApp];

    const updateField = (
        field: keyof AppSettings,
        value: string | boolean,
    ) => {
        setSettings((previous) => ({
            ...previous,
            [activeApp]: {
                ...previous[activeApp],
                [field]: value,
            },
        }));

        setSaved(false);
    };

    const saveSettings = async () => {
        try {
            setSaving(true);
            setError("");
            setSaved(false);

            // Backend schema requires all three app configurations.
            const result = await settingsApi.updateCategory(
                "mobile-app",
                settings as unknown as Record<string, unknown>,
            );

            const values = result.values as MobileAppSettings;

            setSettings({
                customer: { ...defaults.customer, ...values.customer },
                seller: { ...defaults.seller, ...values.seller },
                rider: { ...defaults.rider, ...values.rider },
            });

            setSaved(true);
        } catch (err) {
            setError(getError(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <main className="min-h-full p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-5xl space-y-6">

                <header className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            <Smartphone size={17} />
                            Mobile App Management
                        </div>

                        <h1 className="text-2xl font-semibold text-foreground">
                            App Version & Updates
                        </h1>

                        <p className="mt-2 text-sm text-muted-foreground">
                            Manage versions, forced updates and maintenance for all mobile apps.
                        </p>
                    </div>

                    <Button
                        onClick={() => void saveSettings()}
                        loading={saving}
                        disabled={loading || saving}
                    >
                        <Save size={16} />
                        Save Changes
                    </Button>
                </header>

                {error && (
                    <div role="alert" className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <AlertCircle size={18} />
                        {error}
                    </div>
                )}

                {saved && (
                    <div role="status" className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                        <CheckCircle2 size={18} />
                        Mobile app settings saved successfully.
                    </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                    {(["customer", "seller", "rider"] as AppKey[]).map((app) => (
                        <button
                            key={app}
                            type="button"
                            onClick={() => setActiveApp(app)}
                            className={`rounded-xl border px-3 py-4 text-sm font-semibold transition ${
                                activeApp === app
                                    ? "border-primary bg-primary/10 text-primary"
                                    : "border-border bg-card text-muted-foreground hover:bg-muted"
                            }`}
                        >
                            {appLabels[app]}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <Card>
                        <CardContent>
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                Loading mobile app settings...
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <Card>
                        <CardHeader>
                            <CardTitle>{appLabels[activeApp]} Configuration</CardTitle>
                        </CardHeader>

                        <CardContent>
                            <div className="grid gap-5 sm:grid-cols-2">

                                <div className="space-y-2">
                                    <Label>Latest Version</Label>
                                    <Input
                                        value={current.latestVersion}
                                        placeholder="1.0.0"
                                        onChange={(e) => updateField("latestVersion", e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Minimum Supported Version</Label>
                                    <Input
                                        value={current.minimumVersion}
                                        placeholder="1.0.0"
                                        onChange={(e) => updateField("minimumVersion", e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2 sm:col-span-2">
                                    <Label>Update Message</Label>
                                    <Input
                                        value={current.updateMessage}
                                        onChange={(e) => updateField("updateMessage", e.target.value)}
                                        placeholder="A new version is available. Please update."
                                    />
                                </div>

                                <div className="space-y-2 sm:col-span-2">
                                    <Label>Maintenance Message</Label>
                                    <Input
                                        value={current.maintenanceMessage}
                                        onChange={(e) => updateField("maintenanceMessage", e.target.value)}
                                        placeholder="The app is temporarily under maintenance."
                                    />
                                </div>

                                <div className="space-y-2 sm:col-span-2">
                                    <Label>Android Store URL</Label>
                                    <Input
                                        type="url"
                                        value={current.androidStoreUrl}
                                        onChange={(e) => updateField("androidStoreUrl", e.target.value)}
                                        placeholder="https://play.google.com/store/apps/..."
                                    />
                                </div>

                                <div className="space-y-2 sm:col-span-2">
                                    <Label>iOS App Store URL</Label>
                                    <Input
                                        type="url"
                                        value={current.iosStoreUrl}
                                        onChange={(e) => updateField("iosStoreUrl", e.target.value)}
                                        placeholder="https://apps.apple.com/..."
                                    />
                                </div>

                                {([
                                    ["enabled", "Enable App"],
                                    ["forceUpdate", "Force Update"],
                                    ["maintenanceMode", "Maintenance Mode"],
                                ] as const).map(([field, label]) => (
                                    <label
                                        key={field}
                                        className="flex items-center justify-between gap-3 rounded-lg border border-border p-4"
                                    >
                                        <span className="text-sm font-medium">
                                            {label}
                                        </span>

                                        <input
                                            type="checkbox"
                                            checked={current[field]}
                                            onChange={(e) => updateField(field, e.target.checked)}
                                            className="h-4 w-4 accent-primary"
                                        />
                                    </label>
                                ))}

                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </main>
    );
}
