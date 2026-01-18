const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { createClient } = require("@supabase/supabase-js");

dotenv.config();

const app = express();

// Configure CORS properly
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));
app.use(express.json());

// Initialize Supabase with service role key (for admin operations)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

// Middleware to authenticate JWT token
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({ 
        error: "Missing Authorization header. Please login again." 
      });
    }

    // Extract token (format: "Bearer <token>")
    const token = authHeader.split(" ")[1];
    
    if (!token) {
      return res.status(401).json({ 
        error: "Invalid token format. Expected: Bearer <token>" 
      });
    }

    // ✅ Verify token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error) {
      console.error("Token verification error:", error.message);
      return res.status(401).json({ 
        error: `Invalid token: ${error.message}` 
      });
    }

    if (!user) {
      return res.status(401).json({ 
        error: "User not found. Token may be expired." 
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error("Authentication error:", error);
    return res.status(500).json({ 
      error: "Internal server error during authentication" 
    });
  }
};

// Test route to verify authentication
app.get("/api/verify-auth", authenticate, (req, res) => {
  res.json({ 
    message: "Authenticated successfully", 
    user: req.user 
  });
});

// Booking endpoint
app.post("/api/bookings", authenticate, async (req, res) => {
  try {
    const {
      booking_date,
      booking_time,
      guests,
      booking_name,
      phone,
      special_requests,
    } = req.body;

    // Validation
    if (!booking_date || !booking_time || !guests || !booking_name) {
      return res.status(400).json({ 
        error: "Required fields missing: booking_date, booking_time, guests, booking_name" 
      });
    }

    if (guests < 1 || guests > 10) {
      return res.status(400).json({ 
        error: "Guests must be between 1 and 10" 
      });
    }

    // Insert booking with user ID from token
    const { data, error } = await supabase
      .from("bookings")
      .insert({
        user_id: req.user.id, // ✅ Use req.user.id (not req.user.sub)
        booking_date,
        booking_time,
        guests,
        booking_name,
        phone,
        special_requests,
        status: "Booked",
        created_at: new Date().toISOString()
      })
      .select(); // Return the inserted record

    if (error) {
      console.error("Database insert error:", error);
      return res.status(400).json({ 
        error: `Failed to create booking: ${error.message}` 
      });
    }

    res.status(201).json({ 
      message: "Booking created successfully", 
      booking: data[0] 
    });
  } catch (error) {
    console.error("Booking creation error:", error);
    res.status(500).json({ 
      error: "Internal server error" 
    });
  }
});
// Get all bookings for logged-in user
app.get("/api/bookings", authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .eq("user_id", req.user.id)   // ✅ only own bookings
      .order("booking_date", { ascending: true })
      .order("booking_time", { ascending: true });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.json({ bookings: data });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});
// Cancel a booking
app.patch("/api/bookings/:id/cancel", authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from("bookings")
      .update({ status: "Cancelled" })
      .eq("id", id)
      .eq("user_id", req.user.id) // ✅ ownership check
      .select();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    if (!data || data.length === 0) {
      return res.status(404).json({
        error: "Booking not found or not authorized"
      });
    }

    res.json({
      message: "Booking cancelled successfully",
      booking: data[0]
    });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get booking by ID
app.get("/api/bookings/:id", authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", id)
      .eq("user_id", req.user.id)
      .single();

    if (error) {
      return res.status(404).json({
        error: "Booking not found or not authorized"
      });
    }

    res.json({ booking: data });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});


// Optional: Add a logout endpoint if needed
app.post("/api/logout", authenticate, async (req, res) => {
  // With JWT, client-side token removal is usually sufficient
  res.json({ message: "Logged out successfully" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});