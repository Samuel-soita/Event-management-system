import { QueryClient } from "@tanstack/react-query";
import { ApiError, SERVER_WAKING } from "../api/client";

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        // Client errors (404, 403…) will not fix themselves: only retry network and server failures.
        // Unreachable or starting servers get more attempts (about 30 s in total), to ride out a cold start.
        retry: (count, error) => {
          if (!(error instanceof ApiError) || error.status === 0 || SERVER_WAKING.has(error.status)) return count < 4;
          return count < 2 && error.status >= 500;
        },
      },
    },
  });
}
