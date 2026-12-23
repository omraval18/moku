import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import {
  type Notification,
  type NotificationFilter,
  type NotificationPage,
  notificationFilters,
  type Unread,
  urgentKinds,
} from "../contract";

export const notificationsKey = ["notifications"];
export const listKey = (filter: NotificationFilter) => [
  ...notificationsKey,
  filter,
];

type Cache = InfiniteData<NotificationPage>;

export const isUrgent = ({ kind }: Notification) => urgentKinds.includes(kind);

/** Puts news on top and takes the older news about the same thing away. */
export function addNews(
  queryClient: QueryClient,
  item: Notification,
  unread: Unread,
) {
  for (const filter of notificationFilters) {
    const isListed = filter === "all" || isUrgent(item);
    queryClient.setQueryData<Cache>(
      listKey(filter),
      (cache) =>
        cache && {
          ...cache,
          pages: cache.pages.map((page, index) => {
            const others = page.items.filter(({ key }) => key !== item.key);
            const isTop = index === 0 && isListed;
            return {
              ...page,
              unread,
              items: isTop ? [item, ...others] : others,
            };
          }),
        },
    );
  }
}

/**
 * Changes the loaded items before the server has answered, `null` removes one.
 * Returns the way back.
 */
export async function editNow(
  queryClient: QueryClient,
  edit: (item: Notification) => Notification | null,
) {
  await queryClient.cancelQueries({ queryKey: notificationsKey });
  const before = queryClient.getQueriesData<Cache>({
    queryKey: notificationsKey,
  });
  queryClient.setQueriesData<Cache>({ queryKey: notificationsKey }, (cache) => {
    if (!cache) return cache;
    const seen = { total: 0, urgent: 0 };
    const pages = cache.pages.map((page) => ({
      ...page,
      items: page.items.flatMap((item) => {
        const after = edit(item);
        if (!item.isRead && (after?.isRead ?? true)) {
          seen.total += 1;
          if (isUrgent(item)) seen.urgent += 1;
        }
        return after ?? [];
      }),
    }));
    return {
      ...cache,
      pages: pages.map(({ unread, ...page }) => ({
        ...page,
        unread: {
          total: Math.max(0, unread.total - seen.total),
          urgent: Math.max(0, unread.urgent - seen.urgent),
        },
      })),
    };
  });
  return () => {
    for (const [key, data] of before) queryClient.setQueryData(key, data);
  };
}
