import type { SerializedExpense } from "@/types/trip";

export interface MemberBalance {
  name: string;
  paid: number;
  share: number;
  net: number; // positive = owed back, negative = owes group
}

export interface SettlementTransfer {
  from: string;
  to: string;
  amount: number;
}

export interface GroupSplitSummary {
  totalTrackedSpend: number;
  participants: string[];
  balances: MemberBalance[];
  settlements: SettlementTransfer[];
}

export function getDefaultParticipants(
  savedParticipants: string[] | null | undefined,
  travelerCount: number
): string[] {
  if (Array.isArray(savedParticipants) && savedParticipants.length > 0) {
    return savedParticipants.map((p) => p.trim()).filter(Boolean);
  }
  const count = Math.max(1, Math.min(12, travelerCount || 2));
  const list = ["You"];
  for (let i = 2; i <= count; i++) {
    list.push(`Traveller ${i}`);
  }
  return list;
}

export function calculateGroupSettlements(
  expenses: SerializedExpense[],
  participantsInput: string[]
): GroupSplitSummary {
  const memberSet = new Set<string>(
    participantsInput.map((p) => p.trim()).filter(Boolean)
  );

  for (const exp of expenses) {
    if (exp.paidBy?.trim()) memberSet.add(exp.paidBy.trim());
    if (Array.isArray(exp.splitBetween)) {
      for (const m of exp.splitBetween) {
        if (m.trim()) memberSet.add(m.trim());
      }
    }
  }

  const participants = Array.from(memberSet);
  if (participants.length === 0) {
    return {
      totalTrackedSpend: 0,
      participants: [],
      balances: [],
      settlements: [],
    };
  }

  const paidMap = new Map<string, number>(participants.map((p) => [p, 0]));
  const shareMap = new Map<string, number>(participants.map((p) => [p, 0]));
  let totalTrackedSpend = 0;

  for (const exp of expenses) {
    const amount = Number(exp.actualAmount ?? 0);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const payer = exp.paidBy?.trim();
    if (!payer) continue; // Only split expenses where someone logged an actual payment

    totalTrackedSpend += amount;
    paidMap.set(payer, (paidMap.get(payer) ?? 0) + amount);

    const targets =
      Array.isArray(exp.splitBetween) && exp.splitBetween.length > 0
        ? exp.splitBetween.map((s) => s.trim()).filter(Boolean)
        : participants;

    const perHead = amount / Math.max(1, targets.length);
    for (const member of targets) {
      shareMap.set(member, (shareMap.get(member) ?? 0) + perHead);
    }
  }

  const balances: MemberBalance[] = participants.map((name) => {
    const paid = Math.round((paidMap.get(name) ?? 0) * 100) / 100;
    const share = Math.round((shareMap.get(name) ?? 0) * 100) / 100;
    const net = Math.round((paid - share) * 100) / 100;
    return { name, paid, share, net };
  });

  // Greedy minimum-transfer debt simplification
  const debtors = balances
    .filter((b) => b.net < -0.5)
    .map((b) => ({ name: b.name, remaining: -b.net }))
    .sort((a, b) => b.remaining - a.remaining);

  const creditors = balances
    .filter((b) => b.net > 0.5)
    .map((b) => ({ name: b.name, remaining: b.net }))
    .sort((a, b) => b.remaining - a.remaining);

  const settlements: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settleAmt = Math.min(debtor.remaining, creditor.remaining);
    const rounded = Math.round(settleAmt);

    if (rounded >= 1) {
      settlements.push({
        from: debtor.name,
        to: creditor.name,
        amount: rounded,
      });
    }

    debtor.remaining -= settleAmt;
    creditor.remaining -= settleAmt;

    if (debtor.remaining < 0.5) i++;
    if (creditor.remaining < 0.5) j++;
  }

  return {
    totalTrackedSpend: Math.round(totalTrackedSpend * 100) / 100,
    participants,
    balances,
    settlements,
  };
}
