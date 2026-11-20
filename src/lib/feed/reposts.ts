export function feedRepostsEnabled() {
  return process.env.WELDOO_FEED_REPOSTS_V23_ENABLED === "true";
}
