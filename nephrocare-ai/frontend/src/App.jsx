import { BrowserRouter } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import { ThemeProvider } from "./context/ThemeContext";
import Notification from "./components/common/Notification";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <ThemeProvider>
      {/* reducedMotion="user": animations are skipped for people who enabled "reduce motion" in their OS */}
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <NotificationProvider>
            <AuthProvider>
              <AppRoutes />
              <Notification />
            </AuthProvider>
          </NotificationProvider>
        </BrowserRouter>
      </MotionConfig>
    </ThemeProvider>
  );
}
