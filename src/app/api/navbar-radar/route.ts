import { NextResponse } from "next/server";
import { connection } from "next/server";
import { auth } from "@/lib/auth/auth";
import { prisma, isDatabaseConfigured } from "@/lib/database/prisma";
import { getIndiaSeasonalAdvisories } from "@/lib/utilities/india-advisories";
import type { DocumentChecklistItem, TravelInfoBundle, WeatherForecastResult } from "@/types/trip";

export interface NavbarNextTrip {
  id: string;
  title: string;
  destination: string;
  statusLabel: string;
  isLive: boolean;
  startDate: string;
  endDate: string;
  totalDays: number;
  todayTempC: number | null;
  todayCondition: string | null;
  nextStop: {
    placeName: string;
    startTime: string;
    category: string;
  } | null;
}

export interface NavbarRadarAlert {
  id: string;
  tripId: string;
  tripTitle: string;
  severity: "warning" | "info" | "success";
  kind: "RAIN" | "SEASONAL" | "VOTES" | "CHECKLIST";
  title: string;
  detail: string;
  href: string;
}

export async function GET() {
  await connection();
  try {
    const session = await auth();
    if (!session?.user?.id || !isDatabaseConfigured()) {
      return NextResponse.json({ nextTrip: null, alerts: [] });
    }

    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);

    const trips = await prisma.trip.findMany({
      where: {
        userId: session.user.id,
        status: { not: "ARCHIVED" },
        endDate: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
      },
      orderBy: { startDate: "asc" },
      take: 6,
      select: {
        id: true,
        title: true,
        destination: true,
        startDate: true,
        endDate: true,
        totalDays: true,
        selectedBudgetTier: true,
        weatherSummary: true,
        travelInfo: true,
        documentChecklist: true,
        days: {
          orderBy: { dayNumber: "asc" },
          select: {
            dayNumber: true,
            budgetType: true,
            date: true,
            activities: {
              orderBy: { sequence: "asc" },
              select: {
                placeName: true,
                startTime: true,
                category: true,
                isCompleted: true,
              },
            },
          },
        },
      },
    });

    let nextTrip: NavbarNextTrip | null = null;
    const alerts: NavbarRadarAlert[] = [];

    for (const t of trips) {
      const startIso = t.startDate.toISOString().slice(0, 10);
      const endIso = t.endDate.toISOString().slice(0, 10);
      const msPerDay = 86_400_000;
      const startMidnight = new Date(`${startIso}T00:00:00Z`).getTime();
      const todayMidnight = new Date(`${todayIso}T00:00:00Z`).getTime();
      const diffDays = Math.round((startMidnight - todayMidnight) / msPerDay);

      const weather = (t.weatherSummary ?? null) as WeatherForecastResult | null;
      const travelInfo = (t.travelInfo ?? null) as TravelInfoBundle | null;
      const checklist = (t.documentChecklist ?? null) as DocumentChecklistItem[] | null;

      if (!nextTrip) {
        const isLive = todayIso >= startIso && todayIso <= endIso;
        const currentDayNum = isLive ? Math.max(1, -diffDays + 1) : 1;
        const statusLabel = isLive
          ? `Day ${Math.min(currentDayNum, t.totalDays)} Live`
          : diffDays <= 0
            ? "Starts Today"
            : diffDays === 1
              ? "Tomorrow"
              : `In ${diffDays}d`;

        const activeDays = t.days.filter((d) => d.budgetType === t.selectedBudgetTier);
        const targetDay =
          activeDays.find((d) => d.dayNumber === currentDayNum) ?? activeDays[0] ?? t.days[0];
        const nextAct =
          targetDay?.activities.find((a) => !a.isCompleted) ?? targetDay?.activities[0] ?? null;

        const targetDateIso = isLive ? todayIso : startIso;
        const matchingForecast =
          weather?.daily?.find((d) => d.date === targetDateIso) ?? weather?.daily?.[0] ?? null;

        nextTrip = {
          id: t.id,
          title: t.title,
          destination: t.destination,
          statusLabel,
          isLive,
          startDate: t.startDate.toISOString(),
          endDate: t.endDate.toISOString(),
          totalDays: t.totalDays,
          todayTempC: matchingForecast ? Math.round(matchingForecast.tempMaxC) : null,
          todayCondition: matchingForecast?.conditionLabel ?? null,
          nextStop: nextAct
            ? {
                placeName: nextAct.placeName,
                startTime: nextAct.startTime,
                category: nextAct.category,
              }
            : null,
        };
      }

      // 1. Rain risk alerts
      const rainyDays = weather?.daily?.filter((d) => d.isRainyRisk) ?? [];
      if (rainyDays.length > 0) {
        const firstRain = rainyDays[0];
        alerts.push({
          id: `rain-${t.id}`,
          tripId: t.id,
          tripTitle: t.destination,
          severity: "warning",
          kind: "RAIN",
          title: `Rain expected in ${t.destination.split(",")[0]}`,
          detail: `${firstRain.conditionLabel} (${firstRain.precipitationProbability ?? 60}% chance) on ${firstRain.date}. Open Trip Studio for 1-click Plan B.`,
          href: `/trips/${t.id}`,
        });
      }

      // 2. India seasonal & permit advisories
      const seasonal = getIndiaSeasonalAdvisories({
        destination: t.destination,
        startDate: startIso,
        endDate: endIso,
      });
      if (seasonal.length > 0) {
        alerts.push({
          id: `seasonal-${t.id}-${seasonal[0].id}`,
          tripId: t.id,
          tripTitle: t.destination,
          severity: seasonal[0].severity,
          kind: "SEASONAL",
          title: seasonal[0].title,
          detail: seasonal[0].description,
          href: `/trips/${t.id}`,
        });
      }

      // 3. Collaborative votes
      if (travelInfo?.activityVotes) {
        const voteCount = Object.values(travelInfo.activityVotes).reduce(
          (acc, voterMap) => acc + Object.keys(voterMap).length,
          0
        );
        if (voteCount > 0) {
          alerts.push({
            id: `votes-${t.id}`,
            tripId: t.id,
            tripTitle: t.destination,
            severity: "success",
            kind: "VOTES",
            title: `${voteCount} group vote${voteCount === 1 ? "" : "s"} on ${t.destination.split(",")[0]}`,
            detail: "Friends have voted on activities via your Collaborate link.",
            href: `/trips/${t.id}`,
          });
        }
      }

      // 4. Pending travel documents for upcoming trips <= 7 days
      if (diffDays >= 0 && diffDays <= 7 && Array.isArray(checklist)) {
        const unchecked = checklist.filter((c) => !c.isChecked).length;
        if (unchecked > 0) {
          alerts.push({
            id: `checklist-${t.id}`,
            tripId: t.id,
            tripTitle: t.destination,
            severity: "info",
            kind: "CHECKLIST",
            title: `${unchecked} travel item${unchecked === 1 ? "" : "s"} pending`,
            detail: `Prepare IDs/tickets before ${t.destination.split(",")[0]} departure.`,
            href: `/trips/${t.id}`,
          });
        }
      }
    }

    return NextResponse.json({
      nextTrip,
      alerts: alerts.slice(0, 6),
    });
  } catch (error) {
    console.error("[api/navbar-radar GET] error:", error);
    return NextResponse.json({ nextTrip: null, alerts: [] });
  }
}
