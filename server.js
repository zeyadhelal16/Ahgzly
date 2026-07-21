const express = require('express');
const path = require('path');
const { readData, writeData, nextId } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Helpers ----------
function getDoctorSafe(doctor) {
  if (!doctor) return null;
  const { password, ...safe } = doctor;
  return safe;
}

function computeStats(doctorId) {
  const slots = readData('slots').filter((s) => s.doctorId === doctorId);
  const total = slots.length;
  const booked = slots.filter((s) => s.status === 'booked').length;
  const available = total - booked;
  const today = new Date().toISOString().slice(0, 10);
  const todayBookings = slots.filter((s) => s.status === 'booked' && s.date === today).length;
  return { total, booked, available, todayBookings };
}

// ================= DOCTORS =================

// Search / list doctors
app.get('/api/doctors', (req, res) => {
  const { q, specialty, city } = req.query;
  let doctors = readData('doctors');

  if (q) {
    const term = q.trim().toLowerCase();
    doctors = doctors.filter(
      (d) => d.name.toLowerCase().includes(term) || d.specialty.toLowerCase().includes(term)
    );
  }
  if (specialty) {
    doctors = doctors.filter((d) => d.specialty === specialty);
  }
  if (city) {
    doctors = doctors.filter((d) => d.city === city);
  }

  res.json(doctors.map(getDoctorSafe));
});

// Distinct specialties & cities (for filter dropdowns)
app.get('/api/meta', (req, res) => {
  const doctors = readData('doctors');
  const specialties = [...new Set(doctors.map((d) => d.specialty))];
  const cities = [...new Set(doctors.map((d) => d.city))];
  res.json({ specialties, cities });
});

// Get single doctor
app.get('/api/doctors/:id', (req, res) => {
  const doctor = readData('doctors').find((d) => d.id === req.params.id);
  if (!doctor) return res.status(404).json({ error: 'الطبيب غير موجود' });
  res.json(getDoctorSafe(doctor));
});

// Doctor login
app.post('/api/doctor/login', (req, res) => {
  const { username, password } = req.body;
  const doctor = readData('doctors').find(
    (d) => d.username === username && d.password === password
  );
  if (!doctor) return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
  res.json(getDoctorSafe(doctor));
});

// Doctor register (create account)
app.post('/api/doctor/register', (req, res) => {
  const { username, password, name, specialty, city, clinic, price } = req.body;
  if (!username || !password || !name || !specialty || !city || !clinic || !price) {
    return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
  }

  const doctors = readData('doctors');
  const exists = doctors.find((d) => d.username === username);
  if (exists) return res.status(409).json({ error: 'اسم المستخدم موجود بالفعل' });

  const doctor = {
    id: nextId('d', doctors),
    username,
    password,
    name,
    specialty,
    city,
    clinic,
    price: Number(price),
    rating: 0,
    image: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
  };
  doctors.push(doctor);
  writeData('doctors', doctors);
  res.status(201).json(getDoctorSafe(doctor));
});

// Get slots for a doctor (optionally filter by date), include status
app.get('/api/doctors/:id/slots', (req, res) => {
  const { date } = req.query;
  let slots = readData('slots').filter((s) => s.doctorId === req.params.id);
  if (date) slots = slots.filter((s) => s.date === date);
  slots.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  res.json(slots);
});

// Doctor adds a new slot (appointment time)
app.post('/api/doctors/:id/slots', (req, res) => {
  const { date, time } = req.body;
  if (!date || !time) return res.status(400).json({ error: 'التاريخ والوقت مطلوبان' });

  const doctor = readData('doctors').find((d) => d.id === req.params.id);
  if (!doctor) return res.status(404).json({ error: 'الطبيب غير موجود' });

  const slots = readData('slots');
  const duplicate = slots.find(
    (s) => s.doctorId === req.params.id && s.date === date && s.time === time
  );
  if (duplicate) return res.status(409).json({ error: 'هذا الموعد موجود بالفعل' });

  const slot = {
    id: nextId('s', slots),
    doctorId: req.params.id,
    date,
    time,
    status: 'available',
  };
  slots.push(slot);
  writeData('slots', slots);
  res.status(201).json(slot);
});

// Doctor cancels a slot/appointment (also removes booking if any, for that day)
app.delete('/api/doctors/:doctorId/slots/:slotId', (req, res) => {
  const { doctorId, slotId } = req.params;
  let slots = readData('slots');
  const slot = slots.find((s) => s.id === slotId && s.doctorId === doctorId);
  if (!slot) return res.status(404).json({ error: 'الموعد غير موجود' });

  // remove any booking tied to this slot
  let bookings = readData('bookings');
  const booking = bookings.find((b) => b.slotId === slotId);
  if (booking) {
    bookings = bookings.filter((b) => b.id !== booking.id);
    writeData('bookings', bookings);
  }

  slots = slots.filter((s) => s.id !== slotId);
  writeData('slots', slots);
  res.json({ success: true, cancelledBooking: booking || null });
});

// Doctor stats (bookings count)
app.get('/api/doctors/:id/stats', (req, res) => {
  res.json(computeStats(req.params.id));
});

// Doctor's bookings list (with patient info) - for dashboard
app.get('/api/doctors/:id/bookings', (req, res) => {
  const bookings = readData('bookings').filter((b) => b.doctorId === req.params.id);
  bookings.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  res.json(bookings);
});

// ================= BOOKINGS =================

// Create a booking (patient books an available slot)
app.post('/api/bookings', (req, res) => {
  const { slotId, patientName, patientPhone } = req.body;
  if (!slotId || !patientName || !patientPhone) {
    return res.status(400).json({ error: 'كل الحقول مطلوبة' });
  }

  const slots = readData('slots');
  const slot = slots.find((s) => s.id === slotId);
  if (!slot) return res.status(404).json({ error: 'الموعد غير موجود' });
  if (slot.status === 'booked') return res.status(409).json({ error: 'هذا الموعد محجوز بالفعل' });

  const doctors = readData('doctors');
  const doctor = doctors.find((d) => d.id === slot.doctorId);

  const bookings = readData('bookings');
  const booking = {
    id: nextId('b', bookings),
    slotId: slot.id,
    doctorId: slot.doctorId,
    doctorName: doctor ? doctor.name : '',
    patientName,
    patientPhone,
    date: slot.date,
    time: slot.time,
    createdAt: new Date().toISOString(),
  };
  bookings.push(booking);
  writeData('bookings', bookings);

  slot.status = 'booked';
  writeData('slots', slots);

  res.status(201).json(booking);
});

// Search bookings by phone (patient "my bookings" page)
app.get('/api/bookings', (req, res) => {
  const { phone } = req.query;
  if (!phone) return res.status(400).json({ error: 'رقم الهاتف مطلوب' });
  const bookings = readData('bookings').filter((b) => b.patientPhone === phone);
  res.json(bookings);
});

// Cancel a booking (patient cancels their own booking)
app.delete('/api/bookings/:id', (req, res) => {
  const bookings = readData('bookings');
  const booking = bookings.find((b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'الحجز غير موجود' });

  const remaining = bookings.filter((b) => b.id !== req.params.id);
  writeData('bookings', remaining);

  const slots = readData('slots');
  const slot = slots.find((s) => s.id === booking.slotId);
  if (slot) {
    slot.status = 'available';
    writeData('slots', slots);
  }

  res.json({ success: true });
});





app.listen(PORT, () => {
  console.log(`http://localhost:${PORT}`);
});



