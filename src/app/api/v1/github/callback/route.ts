import { callbackSchema } from "@/modules/github/contract";
import { appOrigin, finishApp } from "@/modules/github/server";
import { route } from "@/shared/server";

/** GitHub sends the user here once the app exists. Next they pick the repos. */
export const GET = route({ query: callbackSchema }, ({ query }) =>
  finishApp(query.code, query.state).then(
    (next) => Response.redirect(next),
    (error) => {
      console.error(`GitHub connection failed: ${error.message}`);
      return Response.redirect(`${appOrigin()}/settings?failed=github`);
    },
  ),
);
