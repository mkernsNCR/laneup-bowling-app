import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, authenticatedFetch } from "@/lib/query-client";
import type { Tournament, TournamentFilters, Registration, Notification, OrganizerApplication, TournamentEvent, EventEntry, GameScore, EventStanding } from "@/lib/types";

export function useTournaments(filters?: TournamentFilters) {
  return useQuery({
    queryKey: ["/api/tournaments", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.search) params.set("search", filters.search);
      if (filters?.startDate) params.set("startDate", filters.startDate);
      if (filters?.endDate) params.set("endDate", filters.endDate);
      if (filters?.format) params.set("format", filters.format);
      if (filters?.limit) params.set("limit", String(filters.limit));
      if (filters?.offset) params.set("offset", String(filters.offset));

      const url = `/api/tournaments${params.toString() ? `?${params}` : ""}`;
      const res = await authenticatedFetch(url);
      const data = await res.json();
      return data.tournaments as Tournament[];
    },
    staleTime: 1000 * 60,
  });
}

export function useTournament(id: string) {
  return useQuery({
    queryKey: ["/api/tournaments", id],
    queryFn: async () => {
      const res = await authenticatedFetch(`/api/tournaments/${id}`);
      const data = await res.json();
      return { tournament: data.tournament as Tournament, registrationCount: data.registrationCount as number };
    },
    enabled: !!id,
  });
}

export function useOrganizerTournaments() {
  return useQuery({
    queryKey: ["/api/organizer/tournaments"],
    queryFn: async () => {
      const res = await authenticatedFetch("/api/organizer/tournaments");
      if (!res.ok) throw new Error("Failed to fetch tournaments");
      const data = await res.json();
      return data.tournaments as Tournament[];
    },
  });
}

export function useFavorites() {
  return useQuery({
    queryKey: ["/api/favorites"],
    queryFn: async () => {
      const res = await authenticatedFetch("/api/favorites");
      if (!res.ok) return [];
      const data = await res.json();
      return data.favorites as Tournament[];
    },
  });
}

export function useFollows() {
  return useQuery({
    queryKey: ["/api/follows"],
    queryFn: async () => {
      const res = await authenticatedFetch("/api/follows");
      if (!res.ok) return [];
      const data = await res.json();
      return data.follows as any[];
    },
  });
}

export function useNotifications() {
  return useQuery({
    queryKey: ["/api/notifications"],
    queryFn: async () => {
      const res = await authenticatedFetch("/api/notifications");
      if (!res.ok) return [];
      const data = await res.json();
      return data.notifications as Notification[];
    },
    refetchInterval: 1000 * 60,
  });
}

export function useVenues() {
  return useQuery({
    queryKey: ["/api/venues"],
    queryFn: async () => {
      const res = await authenticatedFetch("/api/venues");
      const data = await res.json();
      return data.venues as any[];
    },
  });
}

export function usePendingApplications() {
  return useQuery({
    queryKey: ["/api/admin/applications"],
    queryFn: async () => {
      const res = await authenticatedFetch("/api/admin/applications");
      if (!res.ok) return [];
      const data = await res.json();
      return data.applications as OrganizerApplication[];
    },
  });
}

export function useTournamentRegistrations(tournamentId: string) {
  return useQuery({
    queryKey: ["/api/tournaments", tournamentId, "registrations"],
    queryFn: async () => {
      const res = await authenticatedFetch(`/api/tournaments/${tournamentId}/registrations`);
      if (!res.ok) throw new Error("Failed to fetch registrations");
      const data = await res.json();
      return data.registrations as Registration[];
    },
    enabled: !!tournamentId,
  });
}

export function useCreateTournament() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Tournament>) => {
      const res = await apiRequest("POST", "/api/tournaments", data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create tournament");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/organizer/tournaments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments"] });
    },
  });
}

export function useUpdateTournament() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Tournament> }) => {
      const res = await apiRequest("PUT", `/api/tournaments/${id}`, data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update tournament");
      }
      return res.json();
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/organizer/tournaments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments"] });
    },
  });
}

export function useDeleteTournament() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/tournaments/${id}`);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to delete tournament");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/organizer/tournaments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments"] });
    },
  });
}

export function useRegisterForTournament() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ tournamentId, data }: { tournamentId: string; data: Partial<Registration> }) => {
      const res = await apiRequest("POST", `/api/tournaments/${tournamentId}/register`, data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to register");
      }
      return res.json();
    },
    onSuccess: (_, { tournamentId }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments", tournamentId] });
    },
  });
}

export function useExpressInterest() {
  return useMutation({
    mutationFn: async ({ tournamentId, bowlerName, email }: { tournamentId: string; bowlerName: string; email: string }) => {
      const res = await apiRequest("POST", `/api/tournaments/${tournamentId}/interest`, { bowlerName, email });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to record interest");
      }
      return res.json();
    },
  });
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ tournamentId, isFavorited }: { tournamentId: string; isFavorited: boolean }) => {
      const method = isFavorited ? "DELETE" : "POST";
      const res = await apiRequest(method, `/api/tournaments/${tournamentId}/favorite`);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update favorite");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites"] });
    },
  });
}

export function useToggleFollow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ organizerId, isFollowing }: { organizerId: string; isFollowing: boolean }) => {
      const method = isFollowing ? "DELETE" : "POST";
      const res = await apiRequest(method, `/api/organizers/${organizerId}/follow`);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update follow");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/follows"] });
    },
  });
}

export function useApplyOrganizer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { bowlingCenterName: string; bowlingCenterLocation: string; usbcNumber?: string; websiteLink?: string }) => {
      const res = await apiRequest("POST", "/api/organizer/apply", data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to submit application");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });
}

export function useApproveApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, adminNotes }: { id: string; adminNotes?: string }) => {
      const res = await apiRequest("POST", `/api/admin/applications/${id}/approve`, { adminNotes });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to approve");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/applications"] });
    },
  });
}

export function useDenyApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, adminNotes }: { id: string; adminNotes?: string }) => {
      const res = await apiRequest("POST", `/api/admin/applications/${id}/deny`, { adminNotes });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to deny");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/applications"] });
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/notifications/${id}/read`);
      if (!res.ok) throw new Error("Failed to mark as read");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });
}

export function useCreateVenue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/venues", data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create venue");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/venues"] });
    },
  });
}

export function useVerifyRegistration(tournamentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ registrationId, averageVerificationStatus, verificationNotes }: { registrationId: string; averageVerificationStatus: string; verificationNotes?: string }) => {
      const res = await apiRequest("PUT", `/api/registrations/${registrationId}/verify`, { averageVerificationStatus, verificationNotes });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update verification");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments", tournamentId, "registrations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments"] });
    },
  });
}

export interface HandicapPolicy {
  id: string;
  tournamentId: string;
  enabled: boolean;
  baseScore: number;
  percent: string;
  roundingMode: "floor" | "round" | "ceil";
  minHandicap: number | null;
  maxHandicap: number | null;
  minGamesRequired: number;
  enteringAverageRule: "usbc_verified" | "highest_league" | "composite" | "current_season" | "prior_season";
  useFallbackComposite: boolean;
  scratchIfNoAverage: boolean;
  allowNegativeHandicap: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export function useHandicapPolicy(tournamentId: string) {
  return useQuery({
    queryKey: ["/api/tournaments", tournamentId, "handicap-policy"],
    queryFn: async () => {
      const res = await authenticatedFetch(`/api/tournaments/${tournamentId}/handicap-policy`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch handicap policy");
      const data = await res.json();
      return { policy: data.policy as HandicapPolicy, summary: data.summary as string };
    },
    enabled: !!tournamentId,
  });
}

export function useCreateHandicapPolicy(tournamentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<HandicapPolicy>) => {
      const res = await apiRequest("POST", `/api/tournaments/${tournamentId}/handicap-policy`, data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create handicap policy");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments", tournamentId, "handicap-policy"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments", tournamentId] });
    },
  });
}

export function useUpdateHandicapPolicy(tournamentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<HandicapPolicy>) => {
      const res = await apiRequest("PUT", `/api/tournaments/${tournamentId}/handicap-policy`, data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update handicap policy");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments", tournamentId, "handicap-policy"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments", tournamentId] });
    },
  });
}

export function useSimulateHandicap(tournamentId: string) {
  return useMutation({
    mutationFn: async (average: number | null) => {
      const res = await apiRequest("POST", `/api/tournaments/${tournamentId}/simulate-handicap`, { average });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to simulate handicap");
      }
      return res.json();
    },
  });
}

export function useComputeHandicap(tournamentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (registrationId: string) => {
      const res = await apiRequest("POST", `/api/registrations/${registrationId}/compute-handicap`);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to compute handicap");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments", tournamentId, "registrations"] });
    },
  });
}

// ============ Tournament Events API ============

export function useTournamentEvents(tournamentId: string) {
  return useQuery({
    queryKey: ["/api/tournaments", tournamentId, "events"],
    queryFn: async () => {
      const res = await authenticatedFetch(`/api/tournaments/${tournamentId}/events`);
      const data = await res.json();
      return data.events as TournamentEvent[];
    },
    enabled: !!tournamentId,
  });
}

export function useCreateTournamentEvent(tournamentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<TournamentEvent>) => {
      const res = await apiRequest("POST", `/api/tournaments/${tournamentId}/events`, data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create event");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments", tournamentId, "events"] });
    },
  });
}

export function useUpdateTournamentEvent(tournamentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<TournamentEvent> }) => {
      const res = await apiRequest("PUT", `/api/events/${id}`, data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update event");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments", tournamentId, "events"] });
    },
  });
}

export function useDeleteTournamentEvent(tournamentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/events/${id}`);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to delete event");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments", tournamentId, "events"] });
    },
  });
}

// ============ Event Entries API ============

export function useEventEntries(eventId: string) {
  return useQuery({
    queryKey: ["/api/events", eventId, "entries"],
    queryFn: async () => {
      const res = await authenticatedFetch(`/api/events/${eventId}/entries`);
      const data = await res.json();
      return data.entries as EventEntry[];
    },
    enabled: !!eventId,
  });
}

export function useCreateEventEntry(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { registrationId: string; partnerId?: string; handicapUsed?: number }) => {
      const res = await apiRequest("POST", `/api/events/${eventId}/entries`, data);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to add entry");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events", eventId, "entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events", eventId, "standings"] });
    },
  });
}

export function useDeleteEventEntry(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (entryId: string) => {
      const res = await apiRequest("DELETE", `/api/entries/${entryId}`);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to remove entry");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events", eventId, "entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events", eventId, "standings"] });
    },
  });
}

// ============ Scores API ============

export function useEventScores(eventId: string) {
  return useQuery({
    queryKey: ["/api/events", eventId, "scores"],
    queryFn: async () => {
      const res = await authenticatedFetch(`/api/events/${eventId}/scores`);
      const data = await res.json();
      return data.scores as GameScore[];
    },
    enabled: !!eventId,
  });
}

export function useSubmitScores(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ entryId, scores }: { entryId: string; scores: { gameNumber: number; scratchScore: number | null }[] }) => {
      const res = await apiRequest("POST", `/api/entries/${entryId}/scores`, { scores });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to submit scores");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events", eventId, "scores"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events", eventId, "standings"] });
    },
  });
}

// ============ Standings API ============

export function useEventStandings(eventId: string) {
  return useQuery({
    queryKey: ["/api/events", eventId, "standings"],
    queryFn: async () => {
      const res = await authenticatedFetch(`/api/events/${eventId}/standings`);
      const data = await res.json();
      return data.standings as EventStanding[];
    },
    enabled: !!eventId,
    refetchInterval: 30000,
  });
}

export function useUpdateStandingPayout(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ standingId, prizeAmount, isPaid }: { standingId: string; prizeAmount: string | null; isPaid: boolean }) => {
      const res = await apiRequest("PUT", `/api/standings/${standingId}/payout`, { prizeAmount, isPaid });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update payout");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events", eventId, "standings"] });
    },
  });
}
