const doctorGrid = document.getElementById('doctorGrid');
const resultsTitle = document.getElementById('resultsTitle');
const searchQuery = document.getElementById('searchQuery');
const specialtyFilter = document.getElementById('specialtyFilter');
const cityFilter = document.getElementById('cityFilter');
const searchBtn = document.getElementById('searchBtn');

function renderDoctors(doctors) {
  doctorGrid.innerHTML = '';
  if (doctors.length === 0) {
    doctorGrid.innerHTML = '<div class="empty-state">لا يوجد أطباء مطابقون لبحثك</div>';
    return;
  }
  doctors.forEach((doc) => {
    const card = document.createElement('div');
    card.className = 'doctor-card';
    card.onclick = () => {
      window.location.href = `/doctor-profile.html?id=${doc.id}`;
    };
    card.innerHTML = `
      <img src="${doc.image}" alt="${doc.name}" />
      <div class="info">
        <h3>${doc.name}</h3>
        <div class="specialty">${doc.specialty}</div>
        <div class="meta">
          📍 ${doc.city} - ${doc.clinic}<br />
          <span class="rating">⭐ ${doc.rating}</span> &nbsp;|&nbsp; سعر الكشف: ${doc.price} ج.م
        </div>
      </div>
    `;
    doctorGrid.appendChild(card);
  });
}

async function loadMeta() {
  try {
    const meta = await API.get('/api/meta');
    meta.specialties.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s;
      specialtyFilter.appendChild(opt);
    });
    meta.cities.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      cityFilter.appendChild(opt);
    });
  } catch (err) {
    // silent - filters just won't populate
  }
}

async function search() {
  const params = new URLSearchParams();
  if (searchQuery.value.trim()) params.set('q', searchQuery.value.trim());
  if (specialtyFilter.value) params.set('specialty', specialtyFilter.value);
  if (cityFilter.value) params.set('city', cityFilter.value);

  resultsTitle.textContent = 'جارٍ البحث...';
  try {
    const doctors = await API.get(`/api/doctors?${params.toString()}`);
    resultsTitle.textContent = params.toString() ? 'نتائج البحث' : 'الأطباء المتاحون';
    renderDoctors(doctors);
  } catch (err) {
    showToast(err.message, true);
  }
}

searchBtn.addEventListener('click', search);
searchQuery.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') search();
});
specialtyFilter.addEventListener('change', search);
cityFilter.addEventListener('change', search);

loadMeta();
search();
