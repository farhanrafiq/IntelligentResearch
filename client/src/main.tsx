import { createRoot } from "react-dom/client";
import SimpleAskBox from "./components/SimpleAskBox";
import "./index.css";

// Global error handler for unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  // Prevent the default handling (which logs to console)
  event.preventDefault();
});

// Global error handler for uncaught exceptions
window.addEventListener('error', (event) => {
  console.error('Uncaught error:', event.error);
});

// Force SimpleAskBox component only
createRoot(document.getElementById("root")!).render(<SimpleAskBox />);
