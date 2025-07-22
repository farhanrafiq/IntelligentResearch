// Revolutionary AI Interface - No React Override
console.log("QuantaFONS AI Revolutionary Interface Loading...");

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

// Don't render React - let the HTML interface show
console.log("Revolutionary AI interface ready with all advanced features!");
