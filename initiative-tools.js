// initiative-tools.js
// Спільні функції форми ініціативи для сайту (кабінет організатора)
// та адмін-панелі. Підключається звичайним <script src="initiative-tools.js">
// ПЕРЕД script.js (на сайті) і ПЕРЕД admin.js (в адмінці).

const INIT_DEFAULT_IMG = "https://images.unsplash.com/photo-1593113598332-cd288d649433?w=500";
const INIT_IMG_MAX_CHARS = 380000;   // ліміт розміру фото (у символах base64), правила Firestore дозволяють до 400000
const initPhotoState = {};           // обране й стиснуте фото для кожної форми (за префіксом)
const initExistingImage = {};        // фото ініціативи, яку зараз редагують (щоб не втратити його)

function initEl(id) { return document.getElementById(id); }

function initTodayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Стискає фото в браузері: зменшує розмір і якість, щоб воно влізло в документ бази.
function compressImage(file, maxSide = 900) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      reject(new Error('Оберіть файл-зображення (JPG, PNG, WEBP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не вдалося прочитати файл.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Не вдалося відкрити зображення.'));
      img.onload = () => {
        let side = maxSide;
        let quality = 0.78;
        for (let attempt = 0; attempt < 10; attempt++) {
          const scale = Math.min(1, side / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const url = canvas.toDataURL('image/jpeg', quality);
          if (url.length <= INIT_IMG_MAX_CHARS) { resolve(url); return; }
          quality = Math.max(0.45, quality - 0.1);
          if (quality <= 0.5) side = Math.round(side * 0.8);
        }
        reject(new Error('Фото завелике. Оберіть менше зображення.'));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Прив'язує вибір файлу / посилання до попереднього перегляду.
function setupPhotoPreview(prefix) {
  const fileInput = initEl(prefix + 'photo');
  const urlInput = initEl(prefix + 'photo-url');
  const preview = initEl(prefix + 'photo-preview');
  if (!fileInput || fileInput.dataset.bound) return;
  fileInput.dataset.bound = '1';

  const show = (src) => {
    if (!preview) return;
    if (src) { preview.src = src; preview.classList.add('has-img'); }
    else { preview.removeAttribute('src'); preview.classList.remove('has-img'); }
  };

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) {
      initPhotoState[prefix] = null;
      show((urlInput && urlInput.value.trim()) || initExistingImage[prefix] || null);
      return;
    }
    try {
      initPhotoState[prefix] = await compressImage(file);
      show(initPhotoState[prefix]);
      if (urlInput) urlInput.value = '';
    } catch (err) {
      initPhotoState[prefix] = null;
      fileInput.value = '';
      show(null);
      alert(err.message);
    }
  });

  if (urlInput) {
    urlInput.addEventListener('input', () => {
      initPhotoState[prefix] = null;
      fileInput.value = '';
      show(urlInput.value.trim() || initExistingImage[prefix] || null);
    });
  }
}

// «49.2331, 28.4682» → [49.2331, 28.4682]; порожньо → null; помилка → виняток
function parseCoords(str) {
  const s = (str || '').trim();
  if (!s) return null;
  const m = s.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (!m) throw new Error('Координати вказуйте так: 49.2331, 28.4682 (широта, довгота з крапкою).');
  const lat = parseFloat(m[1]);
  const lng = parseFloat(m[2]);
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) throw new Error('Координати поза допустимим діапазоном.');
  return [lat, lng];
}

// Збирає дані форми в об'єкт ініціативи. Кидає Error з текстом українською, якщо щось не так.
function buildInitiativePayload(p, opts) {
  opts = opts || {};
  const v = (id) => { const el = initEl(p + id); return el ? el.value.trim() : ''; };

  const format = v('format') || 'Офлайн';
  const title = v('title');
  if (!title) throw new Error('Вкажіть назву ініціативи.');
  if (title.length > 120) throw new Error('Назва задовга (максимум 120 символів).');

  const deadline = v('date');
  if (!deadline) throw new Error('Вкажіть дату / дедлайн.');
  if (!opts.allowPast && deadline < initTodayIso()) throw new Error('Дата не може бути в минулому.');

  const address = v('address');
  if (!address) throw new Error('Вкажіть адресу або посилання.');

  const cityInput = v('city');
  if (format !== 'Онлайн' && !cityInput) throw new Error('Вкажіть місто.');

  const description = v('desc');
  if (description.length > 4000) throw new Error('Опис задовгий (максимум 4000 символів).');

  const timeStart = v('time-start');
  const timeEnd = v('time-end');
  if (timeStart && timeEnd && timeEnd <= timeStart) throw new Error('Час завершення має бути пізніше за час початку.');

  const needed = v('needed').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 20).map(s => s.slice(0, 150));

  // Координати: введені вручну → інакше (Вінниця, офлайн) орієнтовна точка → інакше без маркера
  let coords = null;
  if (format !== 'Онлайн') {
    coords = parseCoords(v('coords'));
    if (!coords && cityInput.toLowerCase() === 'вінниця') {
      coords = [49.2331 + (Math.random() - 0.5) * 0.04, 28.4682 + (Math.random() - 0.5) * 0.06];
    }
  }

  // Фото: завантажений файл → посилання → стандартне
  let image = INIT_DEFAULT_IMG;
  const photoUrl = v('photo-url');
  if (initPhotoState[p]) {
    image = initPhotoState[p];
  } else if (photoUrl) {
    if (!/^https?:\/\//i.test(photoUrl)) throw new Error('Посилання на фото має починатися з https://');
    image = photoUrl;
  } else if (initExistingImage[p]) {
    image = initExistingImage[p];      // редагування: лишаємо поточне фото
  }

  return {
    title,
    category: v('cat'),
    difficulty: v('diff'),
    format,
    city: format === 'Онлайн' ? 'Онлайн' : cityInput,
    address,
    deadline,
    timeStart,
    timeEnd,
    description,
    needed,
    skills: v('skills').slice(0, 200),
    contactPhone: v('phone').slice(0, 40),
    contactEmail: v('email').slice(0, 80),
    image,
    coords
  };
}

function resetInitiativeForm(prefix, formEl) {
  if (formEl) formEl.reset();
  initPhotoState[prefix] = null;
  initExistingImage[prefix] = null;
  const preview = initEl(prefix + 'photo-preview');
  if (preview) { preview.removeAttribute('src'); preview.classList.remove('has-img'); }
}

// Заповнює форму даними існуючої ініціативи (для редагування).
function fillInitiativeForm(p, d) {
  const set = (id, val) => { const el = initEl(p + id); if (el) el.value = (val === undefined || val === null) ? '' : val; };
  set('title', d.title);
  set('cat', d.category);
  set('diff', d.difficulty);
  set('format', d.format || 'Офлайн');
  set('date', d.deadline);
  set('city', d.format === 'Онлайн' ? '' : d.city);
  set('address', d.address);
  set('time-start', d.timeStart);
  set('time-end', d.timeEnd);
  set('desc', d.description);
  set('needed', Array.isArray(d.needed) ? d.needed.join('\n') : '');
  set('skills', d.skills);
  set('phone', d.contactPhone);
  set('email', d.contactEmail);
  set('coords', (Array.isArray(d.coords) && d.coords.length === 2) ? `${d.coords[0]}, ${d.coords[1]}` : '');
  set('photo-url', '');
  const fileInput = initEl(p + 'photo');
  if (fileInput) fileInput.value = '';

  initPhotoState[p] = null;
  initExistingImage[p] = d.image || null;
  const preview = initEl(p + 'photo-preview');
  if (preview) {
    if (d.image) { preview.src = d.image; preview.classList.add('has-img'); }
    else { preview.removeAttribute('src'); preview.classList.remove('has-img'); }
  }
}

function resetInitiativeForm(prefix, formEl) {
  if (formEl) formEl.reset();
  initPhotoState[prefix] = null;
  const preview = initEl(prefix + 'photo-preview');
  if (preview) { preview.removeAttribute('src'); preview.classList.remove('has-img'); }
}
