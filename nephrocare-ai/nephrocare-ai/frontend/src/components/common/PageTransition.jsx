import { motion } from "framer-motion";
import { useLocation } from "react-router-dom";

/** Re-runs a short fade/slide whenever the route changes. */
export default function PageTransition({ children, className = "" }) {
  const { pathname } = useLocation();
  return (
    <motion.div
      key={pathname}
      className={className}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
