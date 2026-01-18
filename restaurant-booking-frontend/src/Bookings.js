import { useEffect, useState, useCallback } from "react";
import { supabase } from "./supabaseClient";
import { useNavigate } from "react-router-dom";
import "./Restaurant.css";

function ProfessionalBookings() {
  const [user, setUser] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form states
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [guests, setGuests] = useState(2);
  const [bookingName, setBookingName] = useState("");
  const [phone, setPhone] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  
  const navigate = useNavigate();

  // Time slots for dropdown
  const timeSlots = [
    "17:00", "17:30", "18:00", "18:30", "19:00", 
    "19:30", "20:00", "20:30", "21:00", "21:30"
  ];

  /* ------------------ AUTH USER ------------------ */
  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        navigate("/login");
        return;
      }
      setUser(data.user);
    };
    fetchUser();
  }, [navigate]);

  /* ------------------ FETCH BOOKINGS ------------------ */
  const fetchBookings = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .eq("user_id", user.id)
      .order("booking_date", { ascending: true })
      .order("booking_time", { ascending: true });

    if (!error) {
      setBookings(data || []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  /* ------------------ CREATE BOOKING ------------------ */
  const createBooking = async (e) => {
    e.preventDefault();
    
    if (!bookingDate || !bookingTime || !bookingName) {
      alert("Please fill in all required fields");
      return;
    }

    if (guests < 1 || guests > 10) {
      alert("Number of guests must be between 1 and 10");
      return;
    }

    const today = new Date().toISOString().split("T")[0];
    if (bookingDate < today) {
      alert("Cannot book for past dates");
      return;
    }

    try {
      const { error } = await supabase.from("bookings").insert([
        {
          user_id: user.id,
          booking_date: bookingDate,
          booking_time: bookingTime,
          guests: guests,
          booking_name: bookingName,
          phone: phone || null,
          special_requests: specialRequests || null,
          status: "Booked"
        }
      ]);

      if (error) throw error;

      // Show success
      alert(`✅ Table booked successfully for ${bookingName}!`);
      
      // Reset form
      setBookingDate("");
      setBookingTime("");
      setGuests(2);
      setBookingName("");
      setPhone("");
      setSpecialRequests("");
      
      // Refresh bookings list
      fetchBookings();
      
    } catch (error) {
      alert(`Booking failed: ${error.message}`);
    }
  };

  /* ------------------ CANCEL BOOKING ------------------ */
  const cancelBooking = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;

    const { error } = await supabase
      .from("bookings")
      .update({ status: "Cancelled" })
      .eq("id", id)
      .eq("user_id", user.id);

    if (!error) {
      fetchBookings();
      alert("Booking cancelled successfully");
    }
  };

  /* ------------------ LOGOUT ------------------ */
  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem("auth_token");
    navigate("/login");
  };

  // Format date for display
  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="booking-container">
      {/* Header */}
      <header className="booking-header">
        <div>
          <h1 style={{ color: 'var(--primary)', fontSize: '32px', marginBottom: '8px' }}>
            Table Reservations
          </h1>
          <p style={{ color: 'var(--gray)', fontSize: '16px' }}>
            Secure your dining experience at Epicurean Retreat
          </p>
        </div>
        
        {user && (
          <div className="user-info">
            <div className="user-avatar">
              {user.email?.[0]?.toUpperCase() || "U"}
            </div>
            <div>
              <div style={{ fontWeight: '600' }}>{user.email}</div>
              <div style={{ fontSize: '12px', color: 'var(--gray)' }}>
                {bookings.filter(b => b.status === "Booked").length} Active Bookings
              </div>
            </div>
            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </div>
        )}
      </header>

      <div className="booking-grid">
        {/* Left Column: Booking Form */}
        <div className="booking-card">
          <h2 className="card-title">
            <i>📅</i> New Reservation
          </h2>
          
          <form onSubmit={createBooking}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">
                  <i>📅</i> Date
                </label>
                <input
                  type="date"
                  className="form-input"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">
                  <i>⏰</i> Time
                </label>
                <select
                  className="form-input"
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  required
                >
                  <option value="">Select time</option>
                  {timeSlots.map(time => (
                    <option key={time} value={time}>{time}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                <i>👥</i> Number of Guests
              </label>
              <div className="guests-selector">
                <button
                  type="button"
                  className="guests-btn"
                  onClick={() => setGuests(Math.max(1, guests - 1))}
                  disabled={guests <= 1}
                >
                  −
                </button>
                <div className="guests-display">{guests}</div>
                <button
                  type="button"
                  className="guests-btn"
                  onClick={() => setGuests(Math.min(10, guests + 1))}
                  disabled={guests >= 10}
                >
                  +
                </button>
                <div style={{ marginLeft: 'auto', fontSize: '14px', color: 'var(--gray)' }}>
                  Max: 10 guests
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">
                  <i>👤</i> Name on Booking *
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter full name"
                  value={bookingName}
                  onChange={(e) => setBookingName(e.target.value)}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">
                  <i>📱</i> Phone Number
                </label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="(123) 456-7890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                <i>💬</i> Special Requests
              </label>
              <textarea
                className="form-textarea"
                placeholder="Any dietary restrictions, allergies, or special occasions?"
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                rows="3"
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '20px' }}
            >
              <i>✅</i> Confirm Reservation
            </button>
          </form>
        </div>

        {/* Right Column: Bookings List */}
        <div className="booking-card">
          <h2 className="card-title">
            <i>📋</i> Your Reservations
            <span style={{ 
              fontSize: '14px', 
              background: 'var(--primary-light)', 
              color: 'white',
              padding: '4px 12px',
              borderRadius: '20px',
              marginLeft: '10px'
            }}>
              {bookings.filter(b => b.status === "Booked").length} Active
            </span>
          </h2>
          
          {loading ? (
            <div className="loading">
              <div className="loading-spinner"></div>
              Loading bookings...
            </div>
          ) : bookings.length === 0 ? (
            <div className="no-bookings">
              <div className="no-bookings-icon">📭</div>
              <p>No reservations yet</p>
              <p style={{ fontSize: '14px', marginTop: '10px' }}>
                Book your first table using the form!
              </p>
            </div>
          ) : (
            <div className="bookings-list">
              {bookings.map((booking) => (
                <div 
                  key={booking.id} 
                  className={`booking-item ${booking.status === "Cancelled" ? "cancelled" : ""}`}
                >
                  <div className="booking-header-row">
                    <div className="booking-name">{booking.booking_name}</div>
                    <div className={`booking-status status-${booking.status.toLowerCase()}`}>
                      {booking.status}
                    </div>
                  </div>
                  
                  <div className="booking-details">
                    <div className="detail-item">
                      <div className="detail-label">Date</div>
                      <div className="detail-value">{formatDate(booking.booking_date)}</div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-label">Time</div>
                      <div className="detail-value">{booking.booking_time}</div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-label">Guests</div>
                      <div className="detail-value">{booking.guests} people</div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-label">Phone</div>
                      <div className="detail-value">{booking.phone || "Not provided"}</div>
                    </div>
                  </div>
                  
                  {booking.special_requests && (
                    <div style={{ 
                      background: 'var(--gray-light)', 
                      padding: '10px',
                      borderRadius: 'var(--radius-sm)',
                      marginTop: '10px',
                      fontSize: '14px'
                    }}>
                      <div style={{ fontWeight: '600', marginBottom: '4px' }}>Special Requests:</div>
                      {booking.special_requests}
                    </div>
                  )}
                  
                  <div className="booking-actions">
                    {booking.status === "Booked" && (
                      <button 
                        onClick={() => cancelBooking(booking.id)}
                        className="action-btn action-cancel"
                      >
                        <i>❌</i> Cancel Booking
                      </button>
                    )}
                    <div style={{ 
                      fontSize: '12px', 
                      color: 'var(--gray)', 
                      marginLeft: 'auto',
                      alignSelf: 'center'
                    }}>
                      Created: {new Date(booking.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProfessionalBookings;