import "server-only";

// An allow list, so no GitHub, Sonar or API key ever reaches an agent program.
const passed =
  /^(PATH|HOME|USER|LOGNAME|SHELL|TMPDIR|LANG|LC_.*|SSL_CERT_(FILE|DIR)|(HTTPS?|NO)_PROXY)$/i;

export const plainEnv = (): NodeJS.ProcessEnv => ({
  ...Object.fromEntries(
    Object.entries(process.env).filter(([name]) => passed.test(name)),
  ),
  NODE_ENV: process.env.NODE_ENV,
});
