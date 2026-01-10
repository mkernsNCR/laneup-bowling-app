import type { HandicapPolicy, BowlerAverageRecord, RoundingMode, AverageSource } from "@shared/schema";

export interface HandicapComputationInput {
  enteringAverage: number | null;
  averageSource: AverageSource | null;
  averageSourceDetails: string | null;
  gamesUsed: number | null;
}

export interface HandicapComputationResult {
  enteringAverage: number | null;
  averageSource: AverageSource | null;
  averageSourceDetails: string | null;
  gamesUsed: number | null;
  computedHandicap: number;
  rawHandicap: number;
  wasCapped: boolean;
  capApplied: string | null;
  computationNotes: string;
}

function applyRounding(value: number, mode: RoundingMode): number {
  switch (mode) {
    case "floor":
      return Math.floor(value);
    case "ceil":
      return Math.ceil(value);
    case "round":
    default:
      return Math.round(value);
  }
}

export function selectEnteringAverage(
  averageRecords: BowlerAverageRecord[],
  policy: HandicapPolicy,
  registrationAverage?: number | null,
  registrationUsbcId?: string | null
): HandicapComputationInput {
  const minGames = policy.minGamesRequired;
  const now = new Date();

  const validRecords = averageRecords.filter(r => {
    if (r.games < minGames) return false;
    if (r.expiresAt && new Date(r.expiresAt) < now) return false;
    return true;
  });

  const verifiedRecords = validRecords.filter(r => r.isVerified);
  const usbcRecords = verifiedRecords.filter(r => r.source === "usbc");
  const leagueRecords = verifiedRecords.filter(r => r.source === "league");
  const compositeRecords = validRecords.filter(r => r.source === "composite");

  let selectedRecord: BowlerAverageRecord | null = null;
  let sourceDetails = "";

  switch (policy.enteringAverageRule) {
    case "usbc_verified":
      if (usbcRecords.length > 0) {
        selectedRecord = usbcRecords.reduce((a, b) => a.average > b.average ? a : b);
        sourceDetails = `USBC verified${selectedRecord.season ? ` (${selectedRecord.season})` : ""}`;
      } else if (policy.useFallbackComposite && compositeRecords.length > 0) {
        selectedRecord = compositeRecords.reduce((a, b) => a.average > b.average ? a : b);
        sourceDetails = "Composite (fallback)";
      }
      break;

    case "highest_league":
      if (leagueRecords.length > 0) {
        selectedRecord = leagueRecords.reduce((a, b) => a.average > b.average ? a : b);
        sourceDetails = selectedRecord.leagueName || "League average";
      } else if (policy.useFallbackComposite && compositeRecords.length > 0) {
        selectedRecord = compositeRecords.reduce((a, b) => a.average > b.average ? a : b);
        sourceDetails = "Composite (fallback)";
      }
      break;

    case "composite":
      if (compositeRecords.length > 0) {
        selectedRecord = compositeRecords.reduce((a, b) => a.average > b.average ? a : b);
        sourceDetails = "Composite average";
      }
      break;

    case "current_season":
    case "prior_season":
      const seasonRecords = verifiedRecords.filter(r => r.season);
      if (seasonRecords.length > 0) {
        seasonRecords.sort((a, b) => {
          const aYear = parseInt(a.season?.split("-")[0] || "0");
          const bYear = parseInt(b.season?.split("-")[0] || "0");
          return policy.enteringAverageRule === "current_season" ? bYear - aYear : aYear - bYear;
        });
        selectedRecord = seasonRecords[0];
        sourceDetails = `${selectedRecord.season} season`;
      }
      break;
  }

  if (selectedRecord) {
    return {
      enteringAverage: selectedRecord.average,
      averageSource: selectedRecord.source,
      averageSourceDetails: sourceDetails,
      gamesUsed: selectedRecord.games,
    };
  }

  if (registrationAverage && registrationAverage > 0) {
    return {
      enteringAverage: registrationAverage,
      averageSource: "manual",
      averageSourceDetails: "Registration-provided average (unverified)",
      gamesUsed: null,
    };
  }

  return {
    enteringAverage: null,
    averageSource: null,
    averageSourceDetails: null,
    gamesUsed: null,
  };
}

export function computeHandicap(
  input: HandicapComputationInput,
  policy: HandicapPolicy
): HandicapComputationResult {
  const baseScore = policy.baseScore;
  const percent = parseFloat(policy.percent.toString());
  const roundingMode = policy.roundingMode;

  if (input.enteringAverage === null) {
    if (policy.scratchIfNoAverage) {
      return {
        ...input,
        computedHandicap: 0,
        rawHandicap: 0,
        wasCapped: false,
        capApplied: null,
        computationNotes: "No average available - bowling scratch per tournament policy",
      };
    }
    const scratchHandicap = applyRounding((baseScore - baseScore) * percent, roundingMode);
    return {
      ...input,
      enteringAverage: baseScore,
      averageSource: "manual",
      averageSourceDetails: "Base score used (no average)",
      computedHandicap: scratchHandicap,
      rawHandicap: 0,
      wasCapped: false,
      capApplied: null,
      computationNotes: `No average - using base score ${baseScore} as entering average`,
    };
  }

  const enteringAvg = input.enteringAverage;
  let rawHandicap = (baseScore - enteringAvg) * percent;
  let notes = `Formula: (${baseScore} - ${enteringAvg}) × ${(percent * 100).toFixed(0)}% = ${rawHandicap.toFixed(2)}`;

  if (!policy.allowNegativeHandicap && rawHandicap < 0) {
    rawHandicap = 0;
    notes += "; Negative handicap not allowed, set to 0";
  }

  let computedHandicap = rawHandicap;
  let wasCapped = false;
  let capApplied: string | null = null;

  if (policy.minHandicap !== null && computedHandicap < policy.minHandicap) {
    computedHandicap = policy.minHandicap;
    wasCapped = true;
    capApplied = `min:${policy.minHandicap}`;
    notes += `; Capped to minimum ${policy.minHandicap}`;
  }

  if (policy.maxHandicap !== null && computedHandicap > policy.maxHandicap) {
    computedHandicap = policy.maxHandicap;
    wasCapped = true;
    capApplied = `max:${policy.maxHandicap}`;
    notes += `; Capped to maximum ${policy.maxHandicap}`;
  }

  computedHandicap = applyRounding(computedHandicap, roundingMode);
  notes += `; Rounded (${roundingMode}) = ${computedHandicap}`;

  return {
    ...input,
    computedHandicap,
    rawHandicap,
    wasCapped,
    capApplied,
    computationNotes: notes,
  };
}

export function simulateHandicap(
  average: number | null,
  policy: HandicapPolicy
): HandicapComputationResult {
  const input: HandicapComputationInput = {
    enteringAverage: average,
    averageSource: average !== null ? "manual" : null,
    averageSourceDetails: average !== null ? "Simulation input" : null,
    gamesUsed: null,
  };

  return computeHandicap(input, policy);
}

export function formatPolicySummary(policy: HandicapPolicy): string {
  const percent = parseFloat(policy.percent.toString()) * 100;
  let summary = `${percent}% of ${policy.baseScore}`;

  if (policy.maxHandicap !== null) {
    summary += `, max ${policy.maxHandicap}`;
  }
  if (policy.minHandicap !== null && policy.minHandicap > 0) {
    summary += `, min ${policy.minHandicap}`;
  }

  summary += `, ${policy.roundingMode} rounding`;
  summary += `, ${policy.minGamesRequired}+ games required`;

  return summary;
}
