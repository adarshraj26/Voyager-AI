"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Camera, Check, ChevronDown, Loader2, Plus, RefreshCw, Sparkles, Trash2, Users, Wallet } from "lucide-react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Popover from "@mui/material/Popover";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import { useNotification } from "@/components/ui/NotificationProvider";
import { GroupSplitCard } from "@/components/budget/GroupSplitCard";
import { getDefaultParticipants } from "@/services/split.service";
import { formatCurrency } from "@/lib/utilities/currency";
import { CURRENCIES, type BudgetTierType } from "@/lib/validation/trip.schema";
import type { SerializedExpense, SerializedTrip, SerializedTripBudget } from "@/types/trip";

interface BudgetManagerProps {
  trip: SerializedTrip;
  readOnly?: boolean;
  collaborativeToken?: string;
  onTripUpdated: (trip: SerializedTrip) => void;
}

const PIE_COLORS = [
  "#006A60",
  "#3B6280",
  "#7A5528",
  "#2F8F83",
  "#5D87A8",
  "#B68449",
  "#6F7976",
];

const VEHICLE_CATEGORIES: SerializedExpense["category"][] = [
  "FLIGHTS",
  "TRAIN",
  "BUS",
  "ROAD_TRIP",
  "TRANSPORTATION",
];

const CATEGORY_META: Array<{
  value: SerializedExpense["category"];
  label: string;
}> = [
  { value: "FLIGHTS", label: "Flights" },
  { value: "TRAIN", label: "Train (IRCTC)" },
  { value: "BUS", label: "Bus" },
  { value: "ROAD_TRIP", label: "By Road / Fuel" },
  { value: "ACCOMMODATION", label: "Accommodation" },
  { value: "TRANSPORTATION", label: "Local Transport" },
  { value: "FOOD", label: "Food & Dining" },
  { value: "ACTIVITIES", label: "Activities" },
  { value: "SHOPPING", label: "Shopping" },
  { value: "MISCELLANEOUS", label: "Miscellaneous" },
];

const CHART_GROUPS: Array<{ key: string; label: string }> = [
  { key: "INTERCITY", label: "Intercity Travel" },
  { key: "ACCOMMODATION", label: "Accommodation" },
  { key: "TRANSPORTATION", label: "Local Transport" },
  { key: "FOOD", label: "Food" },
  { key: "ACTIVITIES", label: "Activities" },
  { key: "SHOPPING", label: "Shopping" },
  { key: "MISCELLANEOUS", label: "Miscellaneous" },
];

function buildBudgetChartData(
  breakdown: SerializedTripBudget["breakdown"] | undefined,
  expenses: SerializedExpense[],
  fxRate: number
) {
  const scale = (val: number) => Math.round(val * fxRate * 100) / 100;
  const baseMap: Record<string, { estimated: number; actual: number }> = {
    INTERCITY: { estimated: breakdown?.flights ?? 0, actual: 0 },
    ACCOMMODATION: { estimated: breakdown?.accommodation ?? 0, actual: 0 },
    TRANSPORTATION: { estimated: breakdown?.transportation ?? 0, actual: 0 },
    FOOD: { estimated: breakdown?.food ?? 0, actual: 0 },
    ACTIVITIES: { estimated: breakdown?.activities ?? 0, actual: 0 },
    SHOPPING: { estimated: breakdown?.shopping ?? 0, actual: 0 },
    MISCELLANEOUS: { estimated: breakdown?.miscellaneous ?? 0, actual: 0 },
  };
  for (const exp of expenses) {
    if (exp.actualAmount === null) continue;
    const groupKey =
      exp.category === "FLIGHTS" ||
      exp.category === "TRAIN" ||
      exp.category === "BUS" ||
      exp.category === "ROAD_TRIP"
        ? "INTERCITY"
        : exp.category;
    if (baseMap[groupKey]) {
      baseMap[groupKey].actual += exp.actualAmount;
    }
  }
  return CHART_GROUPS.map((g) => ({
    name: g.label,
    estimated: scale(baseMap[g.key].estimated),
    actual: scale(baseMap[g.key].actual),
  }));
}

export function BudgetManager({
  trip,
  readOnly = false,
  collaborativeToken,
  onTripUpdated,
}: BudgetManagerProps) {
  const { notify } = useNotification();
  const [displayCurrency, setDisplayCurrency] = useState(trip.currency);
  const [fxRate, setFxRate] = useState(1);
  const [fxSource, setFxSource] = useState<string | null>(null);
  const [spendingLimit, setSpendingLimit] = useState<string>(
    trip.customBudget ? String(trip.customBudget) : ""
  );
  const [dayFilter, setDayFilter] = useState<string>("ALL");

  // Add Expense Dialog & Inline Split Popover
  const groupMembers = getDefaultParticipants(trip.participants, trip.travelers);
  const [addOpen, setAddOpen] = useState(false);
  const receiptInputRef = useRef<HTMLInputElement | null>(null);
  const [scanningReceipt, setScanningReceipt] = useState(false);
  const [scanSummary, setScanSummary] = useState<string | null>(null);
  const [splitAnchorEl, setSplitAnchorEl] = useState<HTMLElement | null>(null);
  const [splitTargetExpenseId, setSplitTargetExpenseId] = useState<string | null>(null);
  const [expCat, setExpCat] = useState<SerializedExpense["category"]>("FOOD");
  const [expDesc, setExpDesc] = useState("");
  const [expEst, setExpEst] = useState("0");
  const [expAct, setExpAct] = useState("");
  const [expDay, setExpDay] = useState<string>("");
  const [expPaidBy, setExpPaidBy] = useState<string>(groupMembers[0] ?? "You");
  const [expSplitBetween, setExpSplitBetween] = useState<string[]>(groupMembers);

  const activeBudget: SerializedTripBudget | undefined = trip.budgets.find(
    (b) => b.budgetType === trip.selectedBudgetTier
  );

  const convert = useCallback(
    (val: number) => Math.round(val * fxRate * 100) / 100,
    [fxRate]
  );

  const handleCurrencySwitch = async (nextCurrency: string) => {
    setDisplayCurrency(nextCurrency);
    if (nextCurrency === trip.currency) {
      setFxRate(1);
      setFxSource(null);
      return;
    }
    try {
      const res = await fetch(
        `/api/currency?from=${encodeURIComponent(trip.currency)}&to=${encodeURIComponent(
          nextCurrency
        )}`
      );
      const data = await res.json();
      if (data.available && typeof data.rate === "number") {
        setFxRate(data.rate);
        setFxSource(`Live Frankfurter rate: 1 ${trip.currency} = ${data.rate} ${nextCurrency}`);
      } else {
        setFxRate(1);
        setDisplayCurrency(trip.currency);
        notify("Exchange rate service unavailable right now", "warning");
      }
    } catch {
      setFxRate(1);
      setDisplayCurrency(trip.currency);
    }
  };

  const switchBudgetTier = async (tier: BudgetTierType) => {
    if (readOnly || tier === trip.selectedBudgetTier) return;
    try {
      const res = await fetch(`/api/trips/${trip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedBudgetTier: tier }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Failed to switch tier", "error");
        return;
      }
      if (data.trip) onTripUpdated(data.trip);
      notify(`Switched to ${tier} budget itinerary`, "success");
    } catch {
      notify("Network error switching budget tier", "error");
    }
  };

  const saveSpendingLimit = async () => {
    const val = spendingLimit.trim() ? Number(spendingLimit) : null;
    try {
      const res = await fetch(`/api/trips/${trip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customBudget: val }),
      });
      const data = await res.json();
      if (res.ok && data.trip) {
        onTripUpdated(data.trip);
        notify("Spending limit saved", "success");
      }
    } catch {
      notify("Failed to save limit", "error");
    }
  };

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const endpoint = collaborativeToken
        ? `/api/share/${collaborativeToken}/expenses`
        : `/api/trips/${trip.id}/expenses`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: expCat,
          description: expDesc,
          estimatedAmount: Number(expEst) || 0,
          actualAmount: expAct.trim()
            ? Number(expAct)
            : collaborativeToken
              ? Number(expEst) || 0
              : null,
          paidBy:
            expAct.trim() || collaborativeToken ? expPaidBy : null,
          splitBetween: expSplitBetween.length > 0 ? expSplitBetween : groupMembers,
          currency: trip.currency,
          dayNumber: expDay ? Number(expDay) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Could not add expense", "error");
        return;
      }
      if (data.trip) onTripUpdated(data.trip);
      setAddOpen(false);
      setExpDesc("");
      setExpEst("0");
      setExpAct("");
      setScanSummary(null);
      notify("Expense recorded", "success");
    } catch {
      notify("Network error adding expense", "error");
    }
  };

  const compressReceiptToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read receipt file"));
      reader.onload = () => {
        const rawUrl = String(reader.result ?? "");
        const img = new Image();
        img.onerror = () => resolve(rawUrl);
        img.onload = () => {
          const maxDim = 1400;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.84));
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });

  const handleReceiptSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setScanningReceipt(true);
    setScanSummary(null);
    try {
      const imageDataUrl = await compressReceiptToDataUrl(file);
      const res = await fetch(`/api/trips/${trip.id}/scan-receipt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl }),
      });
      const data = await res.json();
      if (!res.ok || !data.scan) {
        notify(data.error ?? "Could not extract bill details", "error");
        return;
      }
      setExpCat(data.scan.category);
      setExpDesc(data.scan.description || data.scan.merchant || "Scanned Receipt");
      const amtStr = String(data.scan.amount ?? 0);
      setExpAct(amtStr);
      setExpEst(amtStr);
      setScanSummary(
        `Scanned "${data.scan.merchant}" (${data.scan.confidence} confidence)${data.scan.notes ? ` · ${data.scan.notes}` : ""}`
      );
      setAddOpen(true);
      notify("Receipt scanned! Review split & save.", "success");
    } catch {
      notify("Failed to scan receipt image", "error");
    } finally {
      setScanningReceipt(false);
    }
  };

  const updateExpenseField = async (
    expenseId: string,
    patch: {
      category?: SerializedExpense["category"];
      actualAmount?: number | null;
      paidBy?: string | null;
      splitBetween?: string[] | null;
    }
  ) => {
    const prevExpenses = trip.expenses;
    onTripUpdated({
      ...trip,
      expenses: prevExpenses.map((e) =>
        e.id === expenseId ? { ...e, ...patch } : e
      ),
    });

    try {
      const res = await fetch(`/api/trips/${trip.id}/expenses`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expenseId, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        onTripUpdated({ ...trip, expenses: prevExpenses });
        notify(data.error ?? "Failed to update expense", "error");
        return;
      }
      if (data.trip) onTripUpdated(data.trip);
    } catch {
      onTripUpdated({ ...trip, expenses: prevExpenses });
      notify("Failed to update expense", "error");
    }
  };

  const updateActualAmount = async (expenseId: string, rawVal: string) => {
    const actualAmount = rawVal.trim() === "" ? null : Number(rawVal);
    if (actualAmount !== null && Number.isNaN(actualAmount)) return;
    await updateExpenseField(expenseId, { actualAmount });
  };

  const deleteExpense = async (expenseId: string) => {
    try {
      const res = await fetch(
        `/api/trips/${trip.id}/expenses?expenseId=${encodeURIComponent(expenseId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok && data.trip) {
        onTripUpdated(data.trip);
        notify("Expense removed", "info");
      }
    } catch {
      notify("Failed to delete expense", "error");
    }
  };

  const totalEstimated = activeBudget?.totalEstimatedCost ?? 0;
  const totalActual = useMemo(
    () => trip.expenses.reduce((sum, e) => sum + (e.actualAmount ?? 0), 0),
    [trip.expenses]
  );

  const effectiveLimit = trip.customBudget ?? totalEstimated;
  const remainingBudget = effectiveLimit - (totalActual > 0 ? totalActual : totalEstimated);

  const chartData = buildBudgetChartData(activeBudget?.breakdown, trip.expenses, fxRate);

  const filteredExpenses = useMemo(() => {
    if (dayFilter === "ALL") return trip.expenses;
    return trip.expenses.filter((e) => String(e.dayNumber ?? "") === dayFilter);
  }, [trip.expenses, dayFilter]);

  const lowB = trip.budgets.find((b) => b.budgetType === "LOW");
  const medB = trip.budgets.find((b) => b.budgetType === "MEDIUM");
  const highB = trip.budgets.find((b) => b.budgetType === "HIGH");

  return (
    <div className="space-y-6">
      <Alert severity="info">
        All totals below are calculated from your itinerary activities, meals, transit, and stay
        estimates—not live airline or hotel booking quotes.
      </Alert>

      {/* Currency & Spending Limit Bar */}
      <Card>
        <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <TextField
              select
              size="small"
              label="Display Currency"
              value={displayCurrency}
              onChange={(e) => handleCurrencySwitch(e.target.value)}
              sx={{ minWidth: 160 }}
            >
              {CURRENCIES.map((c) => (
                <MenuItem key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </MenuItem>
              ))}
            </TextField>
            {fxSource && <Chip size="small" label={fxSource} color="secondary" />}
          </div>

          {!readOnly && (
            <div className="flex items-center gap-2">
              <TextField
                size="small"
                type="number"
                label={`Spending Limit (${trip.currency})`}
                value={spendingLimit}
                onChange={(e) => setSpendingLimit(e.target.value)}
              />
              <Button variant="outlined" size="small" onClick={saveSpendingLimit}>
                Save Limit
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs text-[var(--m3-on-surface-variant)]">Total Estimated</p>
            <p className="text-2xl font-bold text-[var(--m3-primary)]">
              {formatCurrency(convert(totalEstimated), displayCurrency)}
            </p>
            <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
              {trip.selectedBudgetTier} Budget Plan
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs text-[var(--m3-on-surface-variant)]">Cost per Person</p>
            <p className="text-2xl font-bold">
              {formatCurrency(convert(totalEstimated / Math.max(1, trip.travelers)), displayCurrency)}
            </p>
            <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
              {trip.travelers} Traveller(s)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs text-[var(--m3-on-surface-variant)]">Daily Average</p>
            <p className="text-2xl font-bold">
              {formatCurrency(convert(totalEstimated / Math.max(1, trip.totalDays)), displayCurrency)}
            </p>
            <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
              Across {trip.totalDays} Days
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs text-[var(--m3-on-surface-variant)]">
              {totalActual > 0 ? "Actual Logged vs Limit" : "Remaining vs Limit"}
            </p>
            <p
              className={`text-2xl font-bold ${
                remainingBudget < 0 ? "text-[var(--m3-error)]" : ""
              }`}
            >
              {formatCurrency(convert(remainingBudget), displayCurrency)}
            </p>
            <p className="text-[11px] text-[var(--m3-on-surface-variant)]">
              Actual spent: {formatCurrency(convert(totalActual), displayCurrency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 3-Tier Comparison Table */}
      <Card>
        <CardContent className="p-5 space-y-4 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold">Compare Low, Medium & High Plans</h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">
                Switch plans instantly without regenerating your trip.
              </p>
            </div>
            {!readOnly && (
              <div className="flex gap-2">
                {(["LOW", "MEDIUM", "HIGH"] as BudgetTierType[]).map((tier) => (
                  <Button
                    key={tier}
                    size="small"
                    variant={trip.selectedBudgetTier === tier ? "contained" : "outlined"}
                    startIcon={trip.selectedBudgetTier === tier ? <Check className="w-3.5 h-3.5" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    onClick={() => switchBudgetTier(tier)}
                  >
                    {tier}
                  </Button>
                ))}
              </div>
            )}
          </div>

          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>Category</strong></TableCell>
                <TableCell><strong>Low Budget</strong></TableCell>
                <TableCell><strong>Medium Budget</strong></TableCell>
                <TableCell><strong>High Budget</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell>Accommodation</TableCell>
                <TableCell>
                  {lowB?.overview?.accommodationStyle ?? "Budget"} (
                  {formatCurrency(convert(lowB?.breakdown?.accommodation ?? 0), displayCurrency)})
                </TableCell>
                <TableCell>
                  {medB?.overview?.accommodationStyle ?? "Comfortable"} (
                  {formatCurrency(convert(medB?.breakdown?.accommodation ?? 0), displayCurrency)})
                </TableCell>
                <TableCell>
                  {highB?.overview?.accommodationStyle ?? "Premium"} (
                  {formatCurrency(convert(highB?.breakdown?.accommodation ?? 0), displayCurrency)})
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Transportation</TableCell>
                <TableCell>
                  {formatCurrency(convert(lowB?.breakdown?.transportation ?? 0), displayCurrency)}
                </TableCell>
                <TableCell>
                  {formatCurrency(convert(medB?.breakdown?.transportation ?? 0), displayCurrency)}
                </TableCell>
                <TableCell>
                  {formatCurrency(convert(highB?.breakdown?.transportation ?? 0), displayCurrency)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Dining</TableCell>
                <TableCell>
                  {formatCurrency(convert(lowB?.breakdown?.food ?? 0), displayCurrency)}
                </TableCell>
                <TableCell>
                  {formatCurrency(convert(medB?.breakdown?.food ?? 0), displayCurrency)}
                </TableCell>
                <TableCell>
                  {formatCurrency(convert(highB?.breakdown?.food ?? 0), displayCurrency)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Activities</TableCell>
                <TableCell>
                  {formatCurrency(convert(lowB?.breakdown?.activities ?? 0), displayCurrency)}
                </TableCell>
                <TableCell>
                  {formatCurrency(convert(medB?.breakdown?.activities ?? 0), displayCurrency)}
                </TableCell>
                <TableCell>
                  {formatCurrency(convert(highB?.breakdown?.activities ?? 0), displayCurrency)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell><strong>Calculated Total</strong></TableCell>
                <TableCell>
                  <strong>{formatCurrency(convert(lowB?.totalEstimatedCost ?? 0), displayCurrency)}</strong>
                </TableCell>
                <TableCell>
                  <strong>{formatCurrency(convert(medB?.totalEstimatedCost ?? 0), displayCurrency)}</strong>
                </TableCell>
                <TableCell>
                  <strong>{formatCurrency(convert(highB?.totalEstimatedCost ?? 0), displayCurrency)}</strong>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Recharts Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardContent className="p-5 space-y-3">
            <h3 className="font-bold">Estimated vs Actual by Category ({displayCurrency})</h3>
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <RechartsTooltip />
                  <Legend />
                  <Bar dataKey="estimated" name="Estimated" fill="#006A60" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="actual" name="Actual" fill="#3B6280" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardContent className="p-5 space-y-3">
            <h3 className="font-bold">Estimated Budget Allocation</h3>
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData.filter((d) => d.estimated > 0)}
                    dataKey="estimated"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
                    label
                  >
                    {chartData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Splitwise-style Group Expense Split */}
      <GroupSplitCard
        trip={trip}
        displayCurrency={displayCurrency}
        fxRate={fxRate}
        readOnly={readOnly}
        onTripUpdated={onTripUpdated}
      />

      {/* Expense Ledger */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[var(--m3-primary)]" />
              <h3 className="font-bold text-lg">Expense Tracker</h3>
            </div>
            <div className="flex items-center gap-2">
              <TextField
                select
                size="small"
                label="Filter Day"
                value={dayFilter}
                onChange={(e) => setDayFilter(e.target.value)}
                sx={{ minWidth: 120 }}
              >
                <MenuItem value="ALL">All Days</MenuItem>
                {Array.from({ length: trip.totalDays }, (_, i) => i + 1).map((d) => (
                  <MenuItem key={d} value={String(d)}>
                    Day {d}
                  </MenuItem>
                ))}
              </TextField>
              {(!readOnly || Boolean(collaborativeToken)) && (
                <>
                  {!readOnly && (
                    <>
                      <input
                        ref={receiptInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleReceiptSelected}
                      />
                      <Button
                        variant="outlined"
                        size="small"
                        disabled={scanningReceipt}
                        startIcon={
                          scanningReceipt ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Camera className="w-4 h-4" />
                          )
                        }
                        onClick={() => receiptInputRef.current?.click()}
                      >
                        {scanningReceipt ? "Scanning Bill..." : "Scan Receipt"}
                      </Button>
                    </>
                  )}
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<Plus className="w-4 h-4" />}
                    onClick={() => {
                      setScanSummary(null);
                      setAddOpen(true);
                    }}
                  >
                    Add Expense
                  </Button>
                </>
              )}
            </div>
          </div>

          {scanningReceipt && (
            <div className="relative overflow-hidden rounded-2xl p-4 border border-[var(--m3-primary)]/50 bg-[var(--m3-primary-container)]/25 flex items-center gap-3.5">
              <div className="relative w-10 h-12 rounded-xl border border-[var(--m3-primary)] bg-[var(--m3-surface-lowest)] flex items-center justify-center overflow-hidden shrink-0">
                <Camera className="w-4 h-4 text-[var(--m3-primary)]" />
                <span className="animate-voyager-laser absolute inset-x-0 h-0.5 bg-[var(--m3-primary)] shadow-[0_0_8px_var(--m3-primary)]" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[var(--m3-primary)] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Gemini Vision Receipt Scanner
                </p>
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  Reading merchant name, currency & total paid from your bill...
                </p>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <Table size="small" sx={{ minWidth: 820 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Category</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Day</TableCell>
                  <TableCell>Estimated</TableCell>
                  <TableCell>Actual Spent ({trip.currency})</TableCell>
                  <TableCell>Paid By</TableCell>
                  <TableCell>Split</TableCell>
                  {!readOnly && <TableCell align="right">Actions</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredExpenses.map((exp) => (
                  <TableRow key={exp.id}>
                    <TableCell>
                      {readOnly || !VEHICLE_CATEGORIES.includes(exp.category) ? (
                        <Chip
                          size="small"
                          label={
                            CATEGORY_META.find((c) => c.value === exp.category)?.label ??
                            exp.category
                          }
                          variant="outlined"
                        />
                      ) : (
                        <TextField
                          select
                          size="small"
                          value={exp.category}
                          onChange={(e) =>
                            updateExpenseField(exp.id, {
                              category: e.target.value as SerializedExpense["category"],
                            })
                          }
                          sx={{ minWidth: 145 }}
                        >
                          {CATEGORY_META.filter((c) =>
                            VEHICLE_CATEGORIES.includes(c.value)
                          ).map((c) => (
                            <MenuItem key={c.value} value={c.value}>
                              {c.label}
                            </MenuItem>
                          ))}
                        </TextField>
                      )}
                    </TableCell>
                    <TableCell>{exp.description}</TableCell>
                    <TableCell>{exp.dayNumber ? `Day ${exp.dayNumber}` : "Trip-wide"}</TableCell>
                    <TableCell>
                      {formatCurrency(convert(exp.estimatedAmount), displayCurrency)}
                    </TableCell>
                    <TableCell>
                      {readOnly ? (
                        formatCurrency(convert(exp.actualAmount ?? 0), displayCurrency)
                      ) : (
                        <TextField
                          size="small"
                          type="number"
                          defaultValue={exp.actualAmount ?? ""}
                          placeholder="0"
                          onBlur={(e) => updateActualAmount(exp.id, e.target.value)}
                          sx={{ width: 105 }}
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      {readOnly ? (
                        exp.paidBy || "—"
                      ) : (
                        <TextField
                          select
                          size="small"
                          value={exp.paidBy ?? ""}
                          onChange={(e) =>
                            updateExpenseField(exp.id, {
                              paidBy: e.target.value || null,
                            })
                          }
                          sx={{ minWidth: 115 }}
                        >
                          <MenuItem value="">Unassigned</MenuItem>
                          {groupMembers.map((m) => (
                            <MenuItem key={m} value={m}>
                              {m}
                            </MenuItem>
                          ))}
                        </TextField>
                      )}
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const activeSplit =
                          Array.isArray(exp.splitBetween) && exp.splitBetween.length > 0
                            ? exp.splitBetween
                            : groupMembers;
                        const isAll =
                          activeSplit.length === groupMembers.length &&
                          groupMembers.every((m) => activeSplit.includes(m));
                        const label = isAll
                          ? `All (${groupMembers.length})`
                          : activeSplit.length === 1
                            ? `Only ${activeSplit[0]}`
                            : `${activeSplit.length}: ${activeSplit.join(", ")}`;

                        if (readOnly) {
                          return (
                            <span className="text-xs text-[var(--m3-on-surface-variant)]">
                              {label}
                            </span>
                          );
                        }

                        return (
                          <Chip
                            size="small"
                            clickable
                            icon={<Users className="w-3.5 h-3.5" />}
                            deleteIcon={<ChevronDown className="w-3.5 h-3.5" />}
                            onDelete={(e) => {
                              setSplitAnchorEl(e.currentTarget.closest(".MuiChip-root") as HTMLElement);
                              setSplitTargetExpenseId(exp.id);
                            }}
                            onClick={(e) => {
                              setSplitAnchorEl(e.currentTarget);
                              setSplitTargetExpenseId(exp.id);
                            }}
                            label={label}
                            color={isAll ? "default" : "primary"}
                            variant={isAll ? "outlined" : "filled"}
                            sx={{ maxWidth: 185 }}
                          />
                        );
                      })()}
                    </TableCell>
                    {!readOnly && (
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => deleteExpense(exp.id)}
                          aria-label="Delete expense"
                        >
                          <Trash2 className="w-4 h-4" />
                        </IconButton>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={addExpense}>
          <DialogTitle>Add Custom Expense</DialogTitle>
          <DialogContent className="space-y-4 pt-2">
            {!readOnly && (
              <div className="rounded-2xl p-3 border border-dashed border-[var(--m3-primary)]/50 bg-[var(--m3-primary-container)]/20 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--m3-primary)] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Gemini Receipt Vision
                  </p>
                  <p className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                    {scanSummary ?? "Upload a bill/fuel/hotel photo to auto-fill."}
                  </p>
                </div>
                <Button
                  size="small"
                  variant="outlined"
                  disabled={scanningReceipt}
                  onClick={() => receiptInputRef.current?.click()}
                  className="shrink-0"
                >
                  {scanningReceipt ? "Reading..." : "Scan"}
                </Button>
              </div>
            )}
            <TextField
              select
              fullWidth
              label="Category"
              value={expCat}
              onChange={(e) => setExpCat(e.target.value as SerializedExpense["category"])}
            >
              {CATEGORY_META.map((c) => (
                <MenuItem key={c.value} value={c.value}>
                  {c.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              required
              label="Description"
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <TextField
                type="number"
                label={`Estimated (${trip.currency})`}
                value={expEst}
                onChange={(e) => setExpEst(e.target.value)}
              />
              <TextField
                type="number"
                label={`Actual (${trip.currency})`}
                value={expAct}
                onChange={(e) => setExpAct(e.target.value)}
              />
            </div>
            <TextField
              select
              fullWidth
              label="Day (Optional)"
              value={expDay}
              onChange={(e) => setExpDay(e.target.value)}
            >
              <MenuItem value="">Trip-wide</MenuItem>
              {Array.from({ length: trip.totalDays }, (_, i) => i + 1).map((d) => (
                <MenuItem key={d} value={String(d)}>
                  Day {d}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              fullWidth
              label="Paid By"
              value={expPaidBy}
              onChange={(e) => setExpPaidBy(e.target.value)}
            >
              {groupMembers.map((m) => (
                <MenuItem key={m} value={m}>
                  {m}
                </MenuItem>
              ))}
            </TextField>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                Split Among:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {groupMembers.map((m) => {
                  const selected = expSplitBetween.includes(m);
                  return (
                    <Chip
                      key={m}
                      size="small"
                      label={m}
                      clickable
                      color={selected ? "primary" : "default"}
                      variant={selected ? "filled" : "outlined"}
                      onClick={() =>
                        setExpSplitBetween((prev) =>
                          prev.includes(m)
                            ? prev.length > 1
                              ? prev.filter((x) => x !== m)
                              : prev
                            : [...prev, m]
                        )
                      }
                    />
                  );
                })}
              </div>
            </div>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Add Expense
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Inline Split Selector Popover */}
      <Popover
        open={Boolean(splitAnchorEl && splitTargetExpenseId)}
        anchorEl={splitAnchorEl}
        onClose={() => {
          setSplitAnchorEl(null);
          setSplitTargetExpenseId(null);
        }}
        disableScrollLock
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{
          paper: {
            sx: {
              p: 2,
              borderRadius: "20px",
              minWidth: 240,
              maxWidth: 300,
              backgroundColor: "var(--m3-surface-high)",
              border: "1px solid var(--m3-outline-variant)",
            },
          },
        }}
      >
        {(() => {
          const targetExp = trip.expenses.find((e) => e.id === splitTargetExpenseId);
          if (!targetExp) return null;
          const currentSplit =
            Array.isArray(targetExp.splitBetween) && targetExp.splitBetween.length > 0
              ? targetExp.splitBetween
              : groupMembers;

          const toggleMember = (member: string) => {
            const exists = currentSplit.includes(member);
            if (exists && currentSplit.length <= 1) {
              notify("At least 1 person must be included in the split", "info");
              return;
            }
            const nextSplit = exists
              ? currentSplit.filter((m) => m !== member)
              : [...currentSplit, member];
            updateExpenseField(targetExp.id, { splitBetween: nextSplit });
          };

          return (
            <div className="space-y-3">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--m3-primary)]">
                  Split Expense Among
                </p>
                <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                  {targetExp.description}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() =>
                    updateExpenseField(targetExp.id, { splitBetween: groupMembers })
                  }
                >
                  All ({groupMembers.length})
                </Button>
                {groupMembers.length >= 2 && (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() =>
                      updateExpenseField(targetExp.id, {
                        splitBetween: groupMembers.slice(0, 2),
                      })
                    }
                  >
                    First 2
                  </Button>
                )}
                {targetExp.paidBy && (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() =>
                      updateExpenseField(targetExp.id, {
                        splitBetween: [targetExp.paidBy!],
                      })
                    }
                  >
                    Only {targetExp.paidBy}
                  </Button>
                )}
              </div>

              <div className="flex flex-col border-t border-[var(--m3-outline-variant)] pt-2">
                {groupMembers.map((member) => (
                  <FormControlLabel
                    key={member}
                    control={
                      <Checkbox
                        size="small"
                        checked={currentSplit.includes(member)}
                        onChange={() => toggleMember(member)}
                      />
                    }
                    label={<span className="text-sm">{member}</span>}
                  />
                ))}
              </div>
            </div>
          );
        })()}
      </Popover>
    </div>
  );
}
