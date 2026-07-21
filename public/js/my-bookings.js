const phoneInput = document.getElementById('phoneInput');
const bookingsResult = document.getElementById('bookingsResult');

async function search() {
  const phone = phoneInput.value.trim();
  if (!phone) {
    showToast('من فضلك أدخل رقم الهاتف', true);
    return;
  }
  bookingsResult.innerHTML = '<div class="panel">جارٍ البحث...</div>';
  try {
    const bookings = await API.get(`/api/bookings?phone=${encodeURIComponent(phone)}`);
    renderBookings(bookings);
  } catch (err) {
    bookingsResult.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

function renderBookings(bookings) {
  if (bookings.length === 0) {
    bookingsResult.innerHTML = '<div class="empty-state">لا توجد حجوزات مرتبطة بهذا الرقم</div>';
    return;
  }
  bookings.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.innerHTML = '<h2>حجوزاتك</h2>';

  bookings.forEach((b) => {
    const item = document.createElement('div');
    item.className = 'booking-item';
    item.innerHTML = `
      <div class="details">
        <h4>${b.doctorName}</h4>
        <p>📅 ${formatDateArabic(b.date)} &nbsp; 🕐 ${b.time}</p>
        <p>الاسم: ${b.patientName}</p>
      </div>
      <span class="badge">مؤكد</span>
      <button class="btn btn-danger cancel-btn" data-id="${b.id}">إلغاء الحجز</button>
    `;
    panel.appendChild(item);
  });

  bookingsResult.innerHTML = '';
  bookingsResult.appendChild(panel);

  document.querySelectorAll('.cancel-btn').forEach((btn) => {
    btn.onclick = () => cancelBooking(btn.dataset.id);
  });
}

async function cancelBooking(id) {
  if (!confirm('هل أنت متأكد من إلغاء هذا الحجز؟')) return;
  try {
    await API.del(`/api/bookings/${id}`);
    showToast('تم إلغاء الحجز بنجاح');
    search();
  } catch (err) {
    showToast(err.message, true);
  }
}

document.getElementById('searchBtn').onclick = search;
phoneInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') search();
});
