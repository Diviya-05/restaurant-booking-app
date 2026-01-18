import { useState } from "react";
import { supabase } from "../supabaseClient"; // make sure path is correct

export default function CreateBooking() {
  const [form, setForm] = useState({
    booking_date: "",
    booking_time: "",
    guests: 1,
    booking_name: "",
    phone: "",
    special_requests: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const user = supabase.auth.user();

    if (!user) {
      alert("You must be logged in to create a booking!");
      return;
    }

    const { data, error } = await supabase
      .from("bookings")
      .insert([{ ...form, user_id: user.id }]);

    if (error) {
      console.error(error);
      alert("Error creating booking!");
    } else {
      alert("Booking created successfully!");
      setForm({
        booking_date: "",
        booking_time: "",
        guests: 1,
        booking_name: "",
        phone: "",
        special_requests: "",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="date"
        name="booking_date"
        value={form.booking_date}
        onChange={handleChange}
        required
      />
      <input
        type="time"
        name="booking_time"
        value={form.booking_time}
        onChange={handleChange}
        required
      />
      <input
        type="number"
        name="guests"
        min="1"
        max="10"
        value={form.guests}
        onChange={handleChange}
        required
      />
      <input
        type="text"
        name="booking_name"
        placeholder="Name"
        value={form.booking_name}
        onChange={handleChange}
        required
      />
      <input
        type="text"
        name="phone"
        placeholder="Phone (optional)"
        value={form.phone}
        onChange={handleChange}
      />
      <input
        type="text"
        name="special_requests"
        placeholder="Special Requests (optional)"
        value={form.special_requests}
        onChange={handleChange}
      />
      <button type="submit">Create Booking</button>
    </form>
  );
}
