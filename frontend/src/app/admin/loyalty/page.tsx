"use client";

import { useCallback, useEffect, useState } from "react";
import apiClient from "@/services/api/client";
import {
  Award,
  CheckCircle2,
  CircleAlert,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";

type LoyaltyTier = {
  key: string;
  name: string;
  minLifetimePoints: number;
  earningMultiplier: number;
  benefits: string[];
  sortOrder: number;
  active: boolean;
};

type LoyaltyProgram = {
  name: string;
  description: string;
  enabled: boolean;
  pointsPerCurrencyUnit: number;
  minimumOrderAmount: number;
  pointsExpiryDays: number | null;
  tiers: LoyaltyTier[];
};

const initialProgram: LoyaltyProgram = {
  name: "NOPTRIX Rewards",
  description: "Earn points on eligible purchases.",
  enabled: false,
  pointsPerCurrencyUnit: 1,
  minimumOrderAmount: 0,
  pointsExpiryDays: null,
  tiers: [
    {
      key: "BRONZE",
      name: "Bronze",
      minLifetimePoints: 0,
      earningMultiplier: 1,
      benefits: [],
      sortOrder: 0,
      active: true,
    },
    {
      key: "SILVER",
      name: "Silver",
      minLifetimePoints: 500,
      earningMultiplier: 1.1,
      benefits: [],
      sortOrder: 1,
      active: true,
    },
    {
      key: "GOLD",
      name: "Gold",
      minLifetimePoints: 2000,
      earningMultiplier: 1.25,
      benefits: [],
      sortOrder: 2,
      active: true,
    },
  ],
};

function getPayload<T>(response: unknown): T {
  const data = (response as { data?: unknown })?.data as
    | { data?: T; success?: boolean }
    | T
    | undefined;

  if (
    data &&
    typeof data === "object" &&
    "data" in data &&
    (data as { data?: T }).data !== undefined
  ) {
    return (data as { data: T }).data;
  }

  return data as T;
}

function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    err.response?.data?.message ||
    err.message ||
    "Something went wrong. Please try again."
  );
}

export default function LoyaltyAdminPage() {
  const [program, setProgram] = useState<LoyaltyProgram>(initialProgram);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [newBenefit, setNewBenefit] = useState<Record<number, string>>({});

  const loadProgram = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiClient.get("/loyalty/admin/program");
      const data = getPayload<LoyaltyProgram>(response);

      if (!data || !Array.isArray(data.tiers)) {
        throw new Error("Invalid loyalty program response from server.");
      }

      setProgram({
        ...initialProgram,
        ...data,
        tiers: data.tiers.map((tier, index) => ({
          ...tier,
          benefits: Array.isArray(tier.benefits) ? tier.benefits : [],
          sortOrder: Number.isFinite(tier.sortOrder)
            ? tier.sortOrder
            : index,
        })),
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProgram();
  }, [loadProgram]);

  const updateProgram = <K extends keyof LoyaltyProgram>(
    key: K,
    value: LoyaltyProgram[K],
  ) => {
    setProgram((current) => ({ ...current, [key]: value }));
  };

  const updateTier = (
    index: number,
    key: keyof LoyaltyTier,
    value: string | number | boolean | string[],
  ) => {
    setProgram((current) => ({
      ...current,
      tiers: current.tiers.map((tier, i) =>
        i === index ? { ...tier, [key]: value } : tier,
      ),
    }));
  };

  const addTier = () => {
    if (program.tiers.length >= 20) {
      setError("Maximum 20 tiers are allowed.");
      return;
    }

    const nextOrder = program.tiers.length;

    setProgram((current) => ({
      ...current,
      tiers: [
        ...current.tiers,
        {
          key: `TIER_${nextOrder + 1}`,
          name: `Tier ${nextOrder + 1}`,
          minLifetimePoints: 0,
          earningMultiplier: 1,
          benefits: [],
          sortOrder: nextOrder,
          active: true,
        },
      ],
    }));
  };

  const removeTier = (index: number) => {
    if (program.tiers.length <= 1) {
      setError("At least one loyalty tier is required.");
      return;
    }

    setProgram((current) => ({
      ...current,
      tiers: current.tiers
        .filter((_, i) => i !== index)
        .map((tier, i) => ({ ...tier, sortOrder: i })),
    }));
  };

  const addBenefit = (index: number) => {
    const value = (newBenefit[index] || "").trim();

    if (!value) return;

    const tier = program.tiers[index];

    if (tier.benefits.length >= 20) {
      setError("A tier can have a maximum of 20 benefits.");
      return;
    }

    if (value.length > 200) {
      setError("Benefit must be 200 characters or less.");
      return;
    }

    updateTier(index, "benefits", [...tier.benefits, value]);
    setNewBenefit((current) => ({ ...current, [index]: "" }));
  };

  const removeBenefit = (tierIndex: number, benefitIndex: number) => {
    const benefits = program.tiers[tierIndex].benefits.filter(
      (_, index) => index !== benefitIndex,
    );

    updateTier(tierIndex, "benefits", benefits);
  };

  const saveProgram = async () => {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload: LoyaltyProgram = {
        name: program.name.trim(),
        description: program.description.trim(),
        enabled: program.enabled,
        pointsPerCurrencyUnit: Number(program.pointsPerCurrencyUnit),
        minimumOrderAmount: Number(program.minimumOrderAmount),
        pointsExpiryDays:
          program.pointsExpiryDays === null ||
          Number(program.pointsExpiryDays) === 0
            ? null
            : Number(program.pointsExpiryDays),
        tiers: program.tiers.map((tier, index) => ({
          key: tier.key.trim().toUpperCase(),
          name: tier.name.trim(),
          minLifetimePoints: Number(tier.minLifetimePoints),
          earningMultiplier: Number(tier.earningMultiplier),
          benefits: tier.benefits,
          sortOrder: index,
          active: tier.active,
        })),
      };

      if (!payload.name || payload.name.length < 2) {
        throw new Error("Program name must contain at least 2 characters.");
      }

      if (payload.tiers.some((tier) => !tier.key || !tier.name)) {
        throw new Error("Every tier needs a key and a name.");
      }

      if (
        payload.tiers.some(
          (tier) =>
            !Number.isSafeInteger(tier.minLifetimePoints) ||
            tier.minLifetimePoints < 0 ||
            !Number.isFinite(tier.earningMultiplier) ||
            tier.earningMultiplier < 0 ||
            tier.earningMultiplier > 10,
        )
      ) {
        throw new Error("Check the tier points and earning multipliers.");
      }

      const keys = payload.tiers.map((tier) => tier.key);
      if (new Set(keys).size !== keys.length) {
        throw new Error("Tier keys must be unique.");
      }

      const activeThresholds = payload.tiers
        .filter((tier) => tier.active)
        .map((tier) => tier.minLifetimePoints);

      if (new Set(activeThresholds).size !== activeThresholds.length) {
        throw new Error("Active tier point thresholds must be unique.");
      }

      await apiClient.patch("/loyalty/admin/program", payload);
      setSuccess("Loyalty program saved successfully.");
      await loadProgram();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Award className="h-7 w-7 text-indigo-600" />
            <h1 className="text-2xl font-bold text-gray-900">
              Loyalty Program
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Configure customer loyalty points, membership tiers and benefits.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => void loadProgram()}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
          <button
            onClick={() => void saveProgram()}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <CircleAlert size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
          <button
            onClick={() => setError("")}
            className="ml-auto"
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Program Status</p>
          <p
            className={`mt-2 text-xl font-bold ${
              program.enabled ? "text-green-600" : "text-gray-500"
            }`}
          >
            {program.enabled ? "Active" : "Disabled"}
          </p>
        </div>
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Points Rate</p>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {program.pointsPerCurrencyUnit} point(s)
          </p>
          <p className="text-xs text-gray-500">Per currency unit</p>
        </div>
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Membership Tiers</p>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {program.tiers.length}
          </p>
        </div>
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Minimum Order</p>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {program.minimumOrderAmount}
          </p>
        </div>
      </div>

      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Program Settings
            </h2>
            <p className="text-sm text-gray-500">
              General configuration for the loyalty program.
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={program.enabled}
              onChange={(e) => updateProgram("enabled", e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            Enabled
          </label>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium text-gray-700">
            Program Name
            <input
              value={program.name}
              onChange={(e) => updateProgram("name", e.target.value)}
              maxLength={120}
              className="w-full rounded-lg border px-3 py-2.5 outline-none focus:border-indigo-500"
            />
          </label>

          <label className="space-y-1.5 text-sm font-medium text-gray-700">
            Points Per Currency Unit
            <input
              type="number"
              min="0"
              max="1000"
              step="0.1"
              value={program.pointsPerCurrencyUnit}
              onChange={(e) =>
                updateProgram(
                  "pointsPerCurrencyUnit",
                  Number(e.target.value),
                )
              }
              className="w-full rounded-lg border px-3 py-2.5 outline-none focus:border-indigo-500"
            />
          </label>

          <label className="space-y-1.5 text-sm font-medium text-gray-700 md:col-span-2">
            Description
            <textarea
              rows={3}
              maxLength={2000}
              value={program.description}
              onChange={(e) => updateProgram("description", e.target.value)}
              className="w-full rounded-lg border px-3 py-2.5 outline-none focus:border-indigo-500"
            />
          </label>

          <label className="space-y-1.5 text-sm font-medium text-gray-700">
            Minimum Eligible Order Amount
            <input
              type="number"
              min="0"
              step="0.01"
              value={program.minimumOrderAmount}
              onChange={(e) =>
                updateProgram("minimumOrderAmount", Number(e.target.value))
              }
              className="w-full rounded-lg border px-3 py-2.5 outline-none focus:border-indigo-500"
            />
          </label>

          <label className="space-y-1.5 text-sm font-medium text-gray-700">
            Points Expiry (Days)
            <input
              type="number"
              min="1"
              value={program.pointsExpiryDays ?? ""}
              placeholder="Never expires"
              onChange={(e) =>
                updateProgram(
                  "pointsExpiryDays",
                  e.target.value === "" ? null : Number(e.target.value),
                )
              }
              className="w-full rounded-lg border px-3 py-2.5 outline-none focus:border-indigo-500"
            />
            <span className="block text-xs font-normal text-gray-500">
              Leave empty for no expiry.
            </span>
          </label>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Membership Tiers
            </h2>
            <p className="text-sm text-gray-500">
              Configure earning thresholds, multipliers and tier benefits.
            </p>
          </div>
          <button
            onClick={addTier}
            disabled={program.tiers.length >= 20}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
          >
            <Plus size={16} />
            Add Tier
          </button>
        </div>

        {program.tiers.map((tier, index) => (
          <div
            key={`${tier.key}-${index}`}
            className="rounded-xl border bg-white p-5 shadow-sm"
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                  <Award size={21} />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {tier.name || `Tier ${index + 1}`}
                  </h3>
                  <p className="text-xs text-gray-500">
                    Membership tier #{index + 1}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    checked={tier.active}
                    onChange={(e) =>
                      updateTier(index, "active", e.target.checked)
                    }
                    className="h-4 w-4 accent-indigo-600"
                  />
                  Active
                </label>
                <button
                  onClick={() => removeTier(index)}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                  aria-label={`Remove ${tier.name}`}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1.5 text-sm font-medium text-gray-700">
                Tier Key
                <input
                  value={tier.key}
                  onChange={(e) =>
                    updateTier(index, "key", e.target.value.toUpperCase())
                  }
                  maxLength={30}
                  className="w-full rounded-lg border px-3 py-2 outline-none focus:border-indigo-500"
                />
              </label>

              <label className="space-y-1.5 text-sm font-medium text-gray-700">
                Display Name
                <input
                  value={tier.name}
                  onChange={(e) =>
                    updateTier(index, "name", e.target.value)
                  }
                  maxLength={80}
                  className="w-full rounded-lg border px-3 py-2 outline-none focus:border-indigo-500"
                />
              </label>

              <label className="space-y-1.5 text-sm font-medium text-gray-700">
                Minimum Lifetime Points
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={tier.minLifetimePoints}
                  onChange={(e) =>
                    updateTier(
                      index,
                      "minLifetimePoints",
                      Number(e.target.value),
                    )
                  }
                  className="w-full rounded-lg border px-3 py-2 outline-none focus:border-indigo-500"
                />
              </label>

              <label className="space-y-1.5 text-sm font-medium text-gray-700">
                Earning Multiplier
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.05"
                  value={tier.earningMultiplier}
                  onChange={(e) =>
                    updateTier(
                      index,
                      "earningMultiplier",
                      Number(e.target.value),
                    )
                  }
                  className="w-full rounded-lg border px-3 py-2 outline-none focus:border-indigo-500"
                />
              </label>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-sm font-medium text-gray-700">
                Tier Benefits
              </p>

              <div className="mb-3 flex flex-wrap gap-2">
                {tier.benefits.map((benefit, benefitIndex) => (
                  <span
                    key={`${benefit}-${benefitIndex}`}
                    className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700"
                  >
                    {benefit}
                    <button
                      onClick={() => removeBenefit(index, benefitIndex)}
                      aria-label="Remove benefit"
                      className="text-indigo-500 hover:text-red-600"
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
                {tier.benefits.length === 0 && (
                  <span className="text-xs text-gray-400">
                    No benefits added.
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  value={newBenefit[index] || ""}
                  onChange={(e) =>
                    setNewBenefit((current) => ({
                      ...current,
                      [index]: e.target.value,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addBenefit(index);
                    }
                  }}
                  maxLength={200}
                  placeholder="e.g. Exclusive member discounts"
                  className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
                <button
                  onClick={() => addBenefit(index)}
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-gray-50"
                >
                  <Plus size={15} />
                  Add
                </button>
              </div>
            </div>
          </div>
        ))}
      </section>

      <div className="flex justify-end border-t pt-5">
        <button
          onClick={() => void saveProgram()}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <Save size={17} />
          )}
          {saving ? "Saving..." : "Save Loyalty Program"}
        </button>
      </div>
    </div>
  );
}
