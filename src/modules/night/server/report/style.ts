import "server-only";

/** The page stands alone, so it copies the values of the BoardUI tokens it uses. */
export const style = `
:root{color-scheme:light dark;--background-full:#fff;--background-secondary:#f5f5f5;--text-primary:#0a0a0a;--text-secondary:#737373;--text-error:#ef4444;--separator:#e5e5e5;--accent:#059669}
@media (prefers-color-scheme:dark){:root{--background-full:#111;--background-secondary:#171717;--text-primary:#fafafa;--text-error:#f87171;--separator:#262626;--accent:#10b981}}
*{box-sizing:border-box}
body{margin:0 auto;max-width:52rem;padding:2rem 1rem 4rem;background:var(--background-full);color:var(--text-primary);font:15px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
h1{font-size:1.75rem;line-height:1.2;margin:.75rem 0 .5rem}
h2{font-size:1.05rem;margin:2.5rem 0 .75rem}
a{color:var(--accent)}
p{margin:.25rem 0}
ul{list-style:none;margin:0;padding:0}
li{display:flex;gap:.75rem;align-items:flex-start;padding:.6rem 0;border-top:1px solid var(--separator)}
li>div{min-width:0;flex:1}
.quiet{color:var(--text-secondary);font-size:.875rem}
.error{color:var(--text-error)}
.stopped{background:var(--background-secondary);border-radius:1rem;padding:.75rem 1rem}
.av{flex:none;width:2rem;height:2rem;background-size:contain;background-repeat:no-repeat}
`;
