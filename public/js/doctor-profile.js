const params = new URLSearchParams(window.location.search);
const doctorId = params.get('id');

const profileHeader = document.getElementById('profileHeader');
const dateTabs = document.getElementById('dateTabs');
const slotGrid = document.getElementById('slotGrid');
const bookingModal = document.getElementById('bookingModal');
const modalSlotInfo = document.getElementById('modalSlotInfo');
const patientName = document.getElementById('patientName');
const patientPhone = document.getElementById('patientPhone');

let selectedDate = todayISO();
let selectedSlot = null;
let doctor = null;

async function init() {
  if (!doctorId) {
    profileHeader.innerHTML = '<div class="empty-state">لم يتم تحديد طبيب</div>';
    return;
  }
  try {
    doctor = await API.get(`/api/doctors/${doctorId}`);
    renderHeader();
    renderDateTabs();
    await loadSlots();
  } catch (err) {
    profileHeader.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

function renderHeader() {
  profileHeader.innerHTML = `
    <img src="${doctor.image}" alt="${doctor.name}" />
    <div>
      <h1>${doctor.name}</h1>
      <div class="specialty" style="color: var(--primary-dark); font-weight:600;">${doctor.specialty}</div>
      <div class="meta" style="color: var(--muted); font-size: 14px; margin-top:6px;">
        📍 ${doctor.city} - ${doctor.clinic} &nbsp; | &nbsp; <span class="rating">⭐ ${doctor.rating}</span>
      </div>
    </div>
    <div class="price-tag">سعر الكشف: ${doctor.price} ج.م</div>
  `;
}

function renderDateTabs() {
  const days = nextDays(7);
  dateTabs.innerHTML = '';
  days.forEach((date) => {
    const tab = document.createElement('div');
    tab.className = 'date-tab' + (date === selectedDate ? ' active' : '');
    const d = new Date(date);
    tab.innerHTML = `<span class="day-name">${dayNameShort(date)}</span>${d.getDate()}/${d.getMonth() + 1}`;
    tab.onclick = () => {
      selectedDate = date;
      renderDateTabs();
      loadSlots();
    };
    dateTabs.appendChild(tab);
  });
}

async function loadSlots() {
  slotGrid.innerHTML = '<p style="color: var(--muted);">جارٍ التحميل...</p>';
  try {
    const slots = await API.get(`/api/doctors/${doctorId}/slots?date=${selectedDate}`);
    if (slots.length === 0) {
      slotGrid.innerHTML = '<div class="empty-state">لا توجد مواعيد متاحة في هذا اليوم، جرّب يومًا آخر</div>';
      return;
    }
    slotGrid.innerHTML = '';
    slots.forEach((slot) => {
      const btn = document.createElement('button');
      btn.className = 'slot-btn' + (slot.status === 'booked' ? ' booked' : '');
      btn.textContent = slot.time;
      if (slot.status === 'booked') {
        btn.disabled = true;
        btn.title = 'هذا الموعد محجوز';
      } else {
        btn.onclick = () => openBookingModal(slot);
      }
      slotGrid.appendChild(btn);
    });
  } catch (err) {
    slotGrid.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

function openBookingModal(slot) {
  selectedSlot = slot;
  modalSlotInfo.textContent = `الحجز مع ${doctor.name} يوم ${formatDateArabic(slot.date)} الساعة ${slot.time}`;
  patientName.value = '';
  patientPhone.value = '';
  bookingModal.classList.remove('hidden');
}

document.getElementById('cancelModalBtn').onclick = () => {
  bookingModal.classList.add('hidden');
};

document.getElementById('confirmBookingBtn').onclick = async () => {
  if (!patientName.value.trim() || !patientPhone.value.trim()) {
    showToast('من فضلك أدخل الاسم ورقم الهاتف', true);
    return;
  }
  try {
    await API.post('/api/bookings', {
      slotId: selectedSlot.id,
      patientName: patientName.value.trim(),
      patientPhone: patientPhone.value.trim(),
    });
    bookingModal.classList.add('hidden');
    showToast('تم حجز الموعد بنجاح ✅');
    loadSlots();
  } catch (err) {
    showToast(err.message, true);
  }
};

init();
