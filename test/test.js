// --- HEALTH CHECK ROUTE ---
app.get("/health", (req, res) => {
  const dbStatus =
    mongoose.connection.readyState === 1 ? "Connected" : "Disconnected";

  if (dbStatus === "Connected") {
    res.status(200).json({
      status: "UP",
      database: dbStatus,
      uptime: process.uptime(), // How many seconds the server has been running
      timestamp: new Date().toISOString(),
    });
  } else {
    // If DB is down, return 503 Service Unavailable
    res.status(503).json({
      status: "DOWN",
      database: dbStatus,
    });
  }
});

const morgan = require("morgan");

// --- LOGGING MIDDLEWARE ---
if (process.env.NODE_ENV === "production") {
  // 'combined' gives you standard Apache logs (IP, Date, Method, Path, Status)
  app.use(morgan("combined"));
} else {
  // 'dev' gives you color-coded, concise logs for your local terminal
  app.use(morgan("dev"));
}
