const doctorId = localStorage.getItem('doctorId');
const doctorName = localStorage.getItem('doctorName');

if (!doctorId) {
  window.location.href = '/doctor-login.html';
}

document.getElementById('doctorNameLabel').textContent = doctorName || '';
document.getElementById('logoutBtn').onclick = () => {
  localStorage.removeItem('doctorId');
  localStorage.removeItem('doctorName');
  window.location.href = '/doctor-login.html';
};

// ---------- Tab switching ----------
const tabs = document.querySelectorAll('.dash-tab');
const sections = document.querySelectorAll('.dash-section');

tabs.forEach((tab) => {
  tab.onclick = () => {
    tabs.forEach((t) => t.classList.remove('active'));
    sections.forEach((s) => s.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`section-${tab.dataset.tab}`).classList.add('active');

    // Refresh data when switching tabs
    const target = tab.dataset.tab;
    if (target === 'schedule') loadScheduleSlots();
    if (target === 'bookings') loadBookings();
    if (target === 'cancel') loadCancelSlots();
  };
});

// ---------- Date state per tab ----------
let scheduleDate = todayISO();
let bookingsDate = todayISO();
let cancelDate = todayISO();

const newSlotDate = document.getElementById('newSlotDate');
const newSlotTime = document.getElementById('newSlotTime');
newSlotDate.value = scheduleDate;

// ---------- Stats ----------
async function loadStats() {
  try {
    const stats = await API.get(`/api/doctors/${doctorId}/stats`);
    document.getElementById('statsRow').innerHTML = `
      <div class="stat-card"><div class="num">${stats.total}</div><div class="label">إجمالي المواعيد</div></div>
      <div class="stat-card"><div class="num">${stats.booked}</div><div class="label">إجمالي الحجوزات</div></div>
      <div class="stat-card"><div class="num">${stats.available}</div><div class="label">مواعيد متاحة</div></div>
      <div class="stat-card"><div class="num">${stats.todayBookings}</div><div class="label">حجوزات اليوم</div></div>
    `;
  } catch (err) {
    showToast(err.message, true);
  }
}

// ---------- Shared: render date tabs ----------
function renderDateTabsFor(containerId, selectedDate, onSelect) {
  const container = document.getElementById(containerId);
  const days = nextDays(10);
  container.innerHTML = '';
  days.forEach((date) => {
    const tab = document.createElement('div');
    tab.className = 'date-tab' + (date === selectedDate ? ' active' : '');
    const d = new Date(date);
    tab.innerHTML = `<span class="day-name">${dayNameShort(date)}</span>${d.getDate()}/${d.getMonth() + 1}`;
    tab.onclick = () => onSelect(date);
    container.appendChild(tab);
  });
}

// ==================== TAB 1: Schedule ====================
function renderScheduleDateTabs() {
  renderDateTabsFor('scheduleDateTabs', scheduleDate, (date) => {
    scheduleDate = date;
    renderScheduleDateTabs();
    loadScheduleSlots();
  });
}

async function loadScheduleSlots() {
  const tbody = document.getElementById('scheduleTableBody');
  tbody.innerHTML = '<tr><td colspan="4">جارٍ التحميل...</td></tr>';
  try {
    const slots = await API.get(`/api/doctors/${doctorId}/slots?date=${scheduleDate}`);
    if (slots.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4">لا توجد مواعيد في هذا اليوم</td></tr>';
      return;
    }
    tbody.innerHTML = '';
    slots.forEach((slot) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${slot.time}</td>
        <td>${slot.status === 'booked'
          ? '<span class="badge" style="background:#fdeceb;color:var(--danger-dark);">محجوز</span>'
          : '<span class="badge">متاح</span>'}</td>
        <td>${formatDateArabic(slot.date)}</td>
        <td></td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4">${err.message}</td></tr>`;
  }
}

// Add slot
document.getElementById('addSlotBtn').onclick = async () => {
  const date = newSlotDate.value;
  const time = newSlotTime.value;
  if (!date || !time) {
    showToast('من فضلك اختر التاريخ والوقت', true);
    return;
  }
  try {
    await API.post(`/api/doctors/${doctorId}/slots`, { date, time });
    showToast('تمت إضافة الموعد بنجاح');
    newSlotTime.value = '';
    if (date === scheduleDate) loadScheduleSlots();
    loadStats();
  } catch (err) {
    showToast(err.message, true);
  }
};

// ==================== TAB 2: Bookings ====================
function renderBookingsDateTabs() {
  renderDateTabsFor('bookingsDateTabs', bookingsDate, (date) => {
    bookingsDate = date;
    renderBookingsDateTabs();
    loadBookings();
  });
}

async function loadBookings() {
  const container = document.getElementById('bookingsList');
  container.innerHTML = '<div class="no-data-msg">جارٍ التحميل...</div>';
  try {
    const bookings = await API.get(`/api/doctors/${doctorId}/bookings`);
    const filtered = bookings.filter((b) => b.date === bookingsDate);

    if (filtered.length === 0) {
      container.innerHTML = '<div class="no-data-msg">لا توجد حجوزات في هذا اليوم</div>';
      return;
    }

    container.innerHTML = '';
    filtered.forEach((b) => {
      const card = document.createElement('div');
      card.className = 'booking-card';
      card.innerHTML = `
        <div class="booking-time">${b.time}</div>
        <div class="booking-info">
          <h4>${b.patientName}</h4>
          <p>📞 ${b.patientPhone}</p>
          <p>📅 ${formatDateArabic(b.date)}</p>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    container.innerHTML = `<div class="no-data-msg">${err.message}</div>`;
  }
}

// ==================== TAB 3: Cancel ====================
function renderCancelDateTabs() {
  renderDateTabsFor('cancelDateTabs', cancelDate, (date) => {
    cancelDate = date;
    renderCancelDateTabs();
    loadCancelSlots();
  });
}

async function loadCancelSlots() {
  const tbody = document.getElementById('cancelTableBody');
  tbody.innerHTML = '<tr><td colspan="5">جارٍ التحميل...</td></tr>';
  try {
    const [slots, bookings] = await Promise.all([
      API.get(`/api/doctors/${doctorId}/slots?date=${cancelDate}`),
      API.get(`/api/doctors/${doctorId}/bookings`),
    ]);

    if (slots.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5">لا توجد مواعيد في هذا اليوم</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    slots.forEach((slot) => {
      const booking = bookings.find((b) => b.slotId === slot.id);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${slot.time}</td>
        <td>${slot.status === 'booked'
          ? '<span class="badge" style="background:#fdeceb;color:var(--danger-dark);">محجوز</span>'
          : '<span class="badge">متاح</span>'}</td>
        <td>${booking ? booking.patientName : '-'}</td>
        <td>${booking ? booking.patientPhone : '-'}</td>
        <td><button class="btn btn-danger cancel-slot-btn" data-id="${slot.id}">إلغاء</button></td>
      `;
      tbody.appendChild(tr);
    });

    document.querySelectorAll('.cancel-slot-btn').forEach((btn) => {
      btn.onclick = () => cancelSlot(btn.dataset.id);
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5">${err.message}</td></tr>`;
  }
}

async function cancelSlot(slotId) {
  if (!confirm('هل أنت متأكد من إلغاء هذا الموعد؟ سيتم إلغاء الحجز المرتبط به إن وجد.')) return;
  try {
    await API.del(`/api/doctors/${doctorId}/slots/${slotId}`);
    showToast('تم إلغاء الموعد بنجاح');
    loadCancelSlots();
    loadStats();
  } catch (err) {
    showToast(err.message, true);
  }
}

// ---------- Init ----------
renderScheduleDateTabs();
renderBookingsDateTabs();
renderCancelDateTabs();
loadStats();
loadScheduleSlots();
