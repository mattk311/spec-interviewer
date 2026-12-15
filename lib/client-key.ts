export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const raw = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "local";
  const cleaned = raw.slice(0, 80).replace(/[^\w.:]/g, "");
  return cleaned || "local";
}
