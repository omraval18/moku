import { QueryClient } from "@tanstack/react-query";
import { expect, test } from "vitest";
import type { Notification, NotificationPage } from "../contract";
import { addNews, editNow, listKey } from "./cache";

const item = (key: string, over?: Partial<Notification>): Notification => ({
  key,
  kind: "job_needs_you",
  title: key,
  body: "",
  place: "",
  href: "/",
  agent: null,
  at: "2026-12-23T00:00:00.000Z",
  isRead: false,
  ...over,
});

test("news replaces older news, and an edit keeps the counts right", async () => {
  const queryClient = new QueryClient();
  const page = (items: Notification[]): NotificationPage => ({
    items,
    next: null,
    unread: { total: 9, urgent: 4 },
  });
  queryClient.setQueryData(listKey("all"), {
    pages: [page([item("a")]), page([item("b", { isRead: true }), item("c")])],
    pageParams: [null, "x"],
  });
  const all = () => {
    const { pages } = queryClient.getQueryData(listKey("all")) as {
      pages: NotificationPage[];
    };
    const keys = pages.map(({ items }) => items.map(({ key }) => key).join());
    return { keys, ...pages[0].unread };
  };

  const ready = item("c", { kind: "job_ready" });
  addNews(queryClient, ready, { total: 9, urgent: 3 });
  expect(all()).toEqual({ keys: ["c,a", "b"], total: 9, urgent: 3 });

  const undo = await editNow(queryClient, (each) =>
    each.key === "a" ? { ...each, isRead: true } : null,
  );
  // "b" was read before, so only "a" and "c" count.
  expect(all()).toEqual({ keys: ["a", ""], total: 7, urgent: 2 });
  undo();
  expect(all()).toEqual({ keys: ["c,a", "b"], total: 9, urgent: 3 });
});
