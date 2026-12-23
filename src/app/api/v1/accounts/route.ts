import { listAccounts } from "@/modules/accounts/server";
import { route } from "@/shared/server";

export const GET = route({}, listAccounts);
