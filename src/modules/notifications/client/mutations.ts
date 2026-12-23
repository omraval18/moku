import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/shared/api/client";
import type { Notification, ReadNotifications } from "../contract";
import { editNow, notificationsKey } from "./cache";

function useEdit<Input>(
  send: (input: Input) => Promise<unknown>,
  edit: (input: Input) => (item: Notification) => Notification | null,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onMutate: (input: Input) => editNow(queryClient, edit(input)),
    onError: (error, _input, undo) => {
      undo?.();
      toast.error("Couldn't update your notifications", {
        description: error.message,
      });
      queryClient.invalidateQueries({ queryKey: notificationsKey });
    },
  }).mutate;
}

/** The server answers with a `changed` event, which brings the exact counts. */
export const useReadNotifications = () =>
  useEdit(
    (json: ReadNotifications) =>
      api<void>("/notifications", { method: "PATCH", json }),
    (which) => (item) => {
      const isMeant =
        "keys" in which
          ? which.keys.includes(item.key)
          : item.at <= which.until;
      return isMeant ? { ...item, isRead: true } : item;
    },
  );

export const useRemoveNotification = () =>
  useEdit(
    (key: string) =>
      api<void>("/notifications", { method: "DELETE", json: { keys: [key] } }),
    (key) => (item) => (item.key === key ? null : item),
  );
