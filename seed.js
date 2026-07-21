const { readData, writeData } = require('./db');

const doctors = readData('doctors');
const times = ['09:00', '09:30', '10:00', '10:30', '11:00', '12:00', '17:00', '17:30'];

let slots = [];
let counter = 1;

const today = new Date();

doctors.forEach((doctor) => {
  for (let dayOffset = 0; dayOffset < 5; dayOffset += 1) {
    const d = new Date(today);
    d.setDate(d.getDate() + dayOffset);
    const dateStr = d.toISOString().slice(0, 10);

    times.forEach((time) => {
      // leave some slots randomly booked to demo the "booked" state
      const preBooked = Math.random() < 0.2;
      slots.push({
        id: `s${counter}`,
        doctorId: doctor.id,
        date: dateStr,
        time,
        status: preBooked ? 'booked' : 'available',
      });
      counter += 1;
    });
  }
});

let bookings = [];
let bCounter = 1;
const sampleNames = ['محمد علي', 'فاطمة حسن', 'عمر سيد', 'ليلى كريم'];
const samplePhones = ['01012345678', '01098765432', '01111222333', '01234567890'];

slots
  .filter((s) => s.status === 'booked')
  .forEach((slot, idx) => {
    const doctor = doctors.find((d) => d.id === slot.doctorId);
    bookings.push({
      id: `b${bCounter}`,
      slotId: slot.id,
      doctorId: slot.doctorId,
      doctorName: doctor ? doctor.name : '',
      patientName: sampleNames[idx % sampleNames.length],
      patientPhone: samplePhones[idx % samplePhones.length],
      date: slot.date,
      time: slot.time,
      createdAt: new Date().toISOString(),
    });
    bCounter += 1;
  });

writeData('slots', slots);
writeData('bookings', bookings);

console.log(`تم إنشاء ${slots.length} موعد و ${bookings.length} حجز تجريبي.`);
