self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    return;
  }

  const title =
    typeof payload.title === "string" ? payload.title : "NOPTRIX notification";
  const message = typeof payload.message === "string" ? payload.message : "";
  const targetUrl =
    typeof payload.targetUrl === "string"
      ? payload.targetUrl
      : "/admin/notifications";
  const notificationId =
    typeof payload.id === "string" ? payload.id : "noptrix-notification";

  event.waitUntil(
    self.registration.showNotification(title, {
      body: message,
      icon: "/noptrix-mark.svg",
      badge: "/noptrix-mark.svg",
      tag: notificationId,
      renotify: false,
      data: { targetUrl },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const requestedUrl =
    typeof event.notification.data?.targetUrl === "string"
      ? event.notification.data.targetUrl
      : "/admin/notifications";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        const destination = new URL(requestedUrl, self.location.origin);
        const safeUrl =
          destination.origin === self.location.origin
            ? destination.href
            : new URL("/admin/notifications", self.location.origin).href;
        const existingClient = windowClients.find(
          (client) => new URL(client.url).origin === self.location.origin,
        );
        if (existingClient) {
          return existingClient
            .navigate(safeUrl)
            .then(() => existingClient.focus());
        }
        return self.clients.openWindow(safeUrl);
      }),
  );
});
