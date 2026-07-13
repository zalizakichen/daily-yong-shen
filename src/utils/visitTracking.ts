export function trackSiteVisit(path = "/"): void {
  const params = new URLSearchParams({ path });
  void fetch(`/api/visit/track?${params.toString()}`, {
    method: "GET",
    keepalive: true,
  }).catch(() => {
    // Ignore tracking failures so they never block the app.
  });
}
