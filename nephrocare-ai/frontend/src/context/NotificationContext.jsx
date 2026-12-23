import { createContext, useCallback, useMemo, useState } from "react";

export const NotificationContext = createContext(null);

let nextId = 1;

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);

  const dismiss = useCallback((id) => setNotifications((list) => list.filter((n) => n.id !== id)), []);

  const notify = useCallback(
    (type, message, timeout = 5000) => {
      const id = nextId++;
      setNotifications((list) => [...list, { id, type, message }]);
      if (timeout) setTimeout(() => dismiss(id), timeout);
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      notifications,
      dismiss,
      notify,
      success: (m) => notify("success", m),
      error: (m) => notify("error", m, 7000),
      info: (m) => notify("info", m),
    }),
    [notifications, dismiss, notify]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
