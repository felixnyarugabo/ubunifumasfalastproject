
self.addEventListener("push", (event) => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {
      title: "New private message",
      body: event.data?.text() || "You received a new message."
    };
  }

  const title = data.title || "New private message";

  const options = {
    body: data.body || "You received a new message.",
    tag: `private-message-${data.conversationId || "new"}`,
    renotify: true,
    data: {
      url: data.url || "/",
      conversationId: data.conversationId
    }
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url || "/",
    self.location.origin
  ).href;

  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then(async (windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin)) {
          try {
            await client.navigate(targetUrl);
            return client.focus();
          } catch {
            return clients.openWindow(targetUrl);
          }
        }
      }

      return clients.openWindow(targetUrl);
    })
  );
});
