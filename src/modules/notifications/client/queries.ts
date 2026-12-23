import {
  type InfiniteData,
  infiniteQueryOptions,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type { NotificationFilter, NotificationPage } from "../contract";
import { listKey } from "./cache";

const listQuery = (filter: NotificationFilter) =>
  infiniteQueryOptions({
    queryKey: listKey(filter),
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ filter });
      if (pageParam) query.set("cursor", pageParam);
      return api<NotificationPage>(`/notifications?${query}`, { signal });
    },
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.next,
    // The live stream keeps the lists up to date.
    staleTime: 60_000,
  });

const itemsOf = (data: InfiniteData<NotificationPage>) =>
  data.pages.flatMap(({ items }) => items);

export const useNotifications = (filter: NotificationFilter) =>
  useInfiniteQuery({ ...listQuery(filter), select: itemsOf });

/** Kept loaded by the bell, so the panel opens with its items in place. */
export const useUnread = () =>
  useInfiniteQuery({
    ...listQuery("all"),
    select: (data) => data.pages[0].unread,
  }).data ?? { total: 0, urgent: 0 };
