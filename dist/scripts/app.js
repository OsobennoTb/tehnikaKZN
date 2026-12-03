const siteBase = new URL('.', import.meta.url);
const dataUrl = new URL('../data/business.json', siteBase).href;
const staticDemo = document.documentElement.dataset.staticDemo === 'true';
const dialog = document.querySelector('#request-dialog');
const form = document.querySelector('#request-form');
const phoneField = document.querySelector('#phone');
const phoneError = document.querySelector('#phone-error');
const formError = document.querySelector('#form-error');
const formSuccess = document.querySelector('#form-success');
const submitButton = document.querySelector('#submit-button');
const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#primary-nav');
const serviceTrigger = document.querySelector('#service-trigger');
const servicePopover = document.querySelector('#service-options');
const serviceHidden = document.querySelector('#service');
const serviceSelected = document.querySelector('#service-selected');
let lastTrigger = null;
let openerWasKeyboard = false;
let serviceItems = [];
let activeOption = 0;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function iconFor(type) {
  const icons = {
    washer: '<rect x="5" y="3" width="14" height="18" rx="1"/><circle cx="12" cy="13" r="4.5"/><path d="M8 7h.01M11 7h.01M14 7h3"/>',
    fridge: '<rect x="6" y="2.5" width="12" height="19" rx="1"/><path d="M6 11h12M9 7v2M9 14v2"/>',
    dishwasher: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 8h16M8 5.5h.01M11 5.5h.01M8 12h8M8 15h8"/>',
    cooking: '<rect x="3" y="3" width="18" height="18" rx="1"/><circle cx="9" cy="9" r="2"/><circle cx="15" cy="9" r="2"/><path d="M7 15h10"/>',
    small: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="12" r="3"/><path d="M15 9h2M15 12h2M15 15h2"/>',
    other: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icons[type] || icons.other}</svg>`;
}

function renderServices(data) {
  const rows = [...document.querySelectorAll('#service-list .service-row')];
  rows.forEach((row, index) => {
    const item = data.content.services.value[index];
    if (!item) return;
    row.dataset.serviceRow = item.id;
    row.querySelector('h3').textContent = item.title;
    row.querySelector('.service-main p').textContent = item.summary;
    row.querySelector('.service-price').textContent = item.price;
  });
}

function renderFaq(data) {
  document.querySelector('#faq-list').innerHTML = data.content.faq.value.map((item, index) => `<section class="faq-item"><h3><button class="faq-question" type="button" aria-expanded="false" aria-controls="faq-answer-${index}" id="faq-question-${index}"><span>${escapeHtml(item.question)}</span><span aria-hidden="true">+</span></button></h3><div class="faq-answer" id="faq-answer-${index}" role="region" aria-labelledby="faq-question-${index}" aria-hidden="true"><div class="faq-answer__inner"><p>${escapeHtml(item.answer)}</p></div></div></section>`).join('');
}

function renderOptions(data) {
  serviceItems = data.company.services.value.map((name) => ({ label: name, value: name }));
  serviceItems = serviceItems.map((item) => item.label === 'Другое' ? { label: 'Другая техника — уточнить возможность', value: 'Другое' } : item);
  servicePopover.innerHTML = serviceItems.map((item, index) => `<button class="select-option" type="button" role="option" id="service-option-${index}" data-index="${index}" aria-selected="false"><span>${escapeHtml(item.label)}</span><span class="select-option__check" aria-hidden="true"></span></button>`).join('');
}

function render(data) {
  renderServices(data);
  renderFaq(data);
  renderOptions(data);
  document.querySelectorAll('.wordmark').forEach((node) => { node.innerHTML = `<span class="wordmark__symbol" aria-hidden="true">ТК</span><span>${escapeHtml(data.company.name.value)}</span>`; });
  document.querySelectorAll('.faq-answer-static').forEach((node, index) => { const item = data.content.faq.value[index]; if (item) node.querySelector('p').textContent = item.answer; });
  document.querySelectorAll('[data-phone-link]').forEach((node) => { node.href = data.company.phone.href; if (node.closest('.header-actions') || node.closest('.contact-row')) node.textContent = data.company.phone.value; });
  document.querySelector('[data-address-line]').textContent = `${data.company.city.value}, ул. Рихарда Зорге, 66 · −2 этаж`;
  document.querySelector('[data-address-full]').textContent = data.company.address.value.split(', ').slice(0, 2).join(', ');
  document.querySelector('[data-address-note]').textContent = data.company.address.value.split(', ').slice(2, 4).join(' · ');
  document.querySelectorAll('[data-route-link]').forEach((node) => { node.href = data.company.routeUrl.value; });
  const whatsapp = data.company.messengers.value.find((item) => item.name === 'WhatsApp');
  const whatsappLink = document.querySelector('[data-whatsapp]');
  if (!whatsapp) whatsappLink?.remove(); else if (whatsappLink) whatsappLink.href = whatsapp.url;
  document.querySelector('#rating-number').textContent = String(data.company.rating.value);
  document.querySelector('#rating-stars').setAttribute('aria-label', `Рейтинг ${data.company.rating.value} из 5`);
  document.querySelector('#rating-count').textContent = `${data.company.rating.assessments} оценок`;
  document.querySelector('#review-count').textContent = `${data.company.rating.reviews} отзывов`;
  document.querySelector('#review-summary').textContent = data.content.reviewSummary.value;
  document.querySelector('#price-range').textContent = data.pricing.range.value;
  document.querySelector('#price-warning').textContent = data.pricing.displayNote;
  setupReveal();
}

function setupReveal() {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.dataset.motion = 'on';
  const observer = new IntersectionObserver((entries, current) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      current.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
  document.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((node) => observer.observe(node));
}

function clearMessages() {
  phoneError.textContent = '';
  phoneField.removeAttribute('aria-invalid');
  formError.textContent = '';
  formSuccess.textContent = '';
}

function setSelectedService(value, label = '') {
  serviceHidden.value = value;
  serviceSelected.textContent = label || (value === 'Другое' ? 'Другая техника — уточнить возможность' : value) || 'Выберите технику';
  servicePopover.querySelectorAll('[role="option"]').forEach((option) => {
    const selected = serviceItems[Number(option.dataset.index)]?.value === value && Boolean(value);
    option.setAttribute('aria-selected', String(selected));
    option.querySelector('.select-option__check').textContent = selected ? '✓' : '';
  });
}

function openSelect() {
  servicePopover.classList.add('is-open');
  serviceTrigger.setAttribute('aria-expanded', 'true');
  const selectedIndex = serviceItems.findIndex((item) => item.value === serviceHidden.value);
  activeOption = selectedIndex >= 0 ? selectedIndex : 0;
  focusOption(activeOption);
}

function closeSelect({ returnFocus = true } = {}) {
  servicePopover.classList.remove('is-open');
  serviceTrigger.setAttribute('aria-expanded', 'false');
  if (returnFocus) serviceTrigger.focus();
}

function focusOption(index) {
  activeOption = Math.max(0, Math.min(index, serviceItems.length - 1));
  const option = document.querySelector(`#service-option-${activeOption}`);
  option?.focus();
  option?.scrollIntoView({ block: 'nearest' });
}

function openForm(trigger, service = '') {
  lastTrigger = trigger;
  form.reset();
  setSelectedService(service);
  clearMessages();
  dialog.showModal();
  document.body.classList.add('dialog-open');
  window.setTimeout(() => serviceTrigger.focus({ preventScroll: true }), 80);
}

function closeForm() {
  if (servicePopover.classList.contains('is-open')) closeSelect({ returnFocus: false });
  dialog.close();
  document.body.classList.remove('dialog-open');
  if (openerWasKeyboard) lastTrigger?.focus();
}

function normalizePhone(value) {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) return `+7${digits.slice(1)}`;
  if (digits.length === 10) return `+7${digits}`;
  return '';
}

function validatePhone() {
  const normalized = normalizePhone(phoneField.value);
  if (!normalized) {
    phoneField.setAttribute('aria-invalid', 'true');
    phoneError.textContent = 'Введите номер из 10 цифр или номер с кодом страны.';
    phoneField.focus();
    return '';
  }
  phoneField.removeAttribute('aria-invalid');
  phoneError.textContent = '';
  return normalized;
}

for (const trigger of document.querySelectorAll('.js-open-form')) {
  trigger.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') openerWasKeyboard = true; });
  trigger.addEventListener('pointerdown', () => { openerWasKeyboard = false; });
  trigger.addEventListener('click', () => openForm(trigger));
}
document.querySelectorAll('[data-close-dialog], .dialog-close').forEach((button) => button.addEventListener('click', closeForm));
dialog.addEventListener('click', (event) => { if (event.target === dialog) closeForm(); });
dialog.addEventListener('close', () => { document.body.classList.remove('dialog-open'); servicePopover.classList.remove('is-open'); serviceTrigger.setAttribute('aria-expanded', 'false'); });
menuToggle.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  nav.classList.toggle('is-open', open);
});
nav.addEventListener('click', (event) => { if (!event.target.closest('a')) return; menuToggle.setAttribute('aria-expanded', 'false'); menuToggle.setAttribute('aria-label', 'Открыть меню'); nav.classList.remove('is-open'); });
document.querySelector('#faq-list').addEventListener('click', (event) => {
  const button = event.target.closest('.faq-question');
  if (!button) return;
  const expanded = button.getAttribute('aria-expanded') === 'true';
  const answer = document.getElementById(button.getAttribute('aria-controls'));
  button.setAttribute('aria-expanded', String(!expanded));
  answer.setAttribute('aria-hidden', String(expanded));
});
serviceTrigger.addEventListener('click', () => serviceTrigger.getAttribute('aria-expanded') === 'true' ? closeSelect() : openSelect());
servicePopover.addEventListener('click', (event) => {
  const option = event.target.closest('[role="option"]');
  if (!option) return;
  const item = serviceItems[Number(option.dataset.index)];
  if (!item) return;
  setSelectedService(item.value, item.label);
  closeSelect();
});
servicePopover.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown') { event.preventDefault(); focusOption(activeOption + 1); }
  else if (event.key === 'ArrowUp') { event.preventDefault(); focusOption(activeOption - 1); }
  else if (event.key === 'Home') { event.preventDefault(); focusOption(0); }
  else if (event.key === 'End') { event.preventDefault(); focusOption(serviceItems.length - 1); }
  else if (event.key === 'Escape') { event.preventDefault(); closeSelect(); }
  else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); document.activeElement.click(); }
  else if (event.key.length === 1 && /[\p{L}\p{N}]/u.test(event.key)) {
    const start = serviceItems.findIndex((item) => item.label.toLocaleLowerCase('ru').startsWith(event.key.toLocaleLowerCase('ru')));
    if (start >= 0) focusOption(start);
  }
});
document.addEventListener('pointerdown', (event) => {
  if (servicePopover.classList.contains('is-open') && !event.target.closest('.custom-select-field')) closeSelect({ returnFocus: false });
});
phoneField.addEventListener('input', () => { if (phoneField.hasAttribute('aria-invalid')) validatePhone(); });
form.addEventListener('submit', async (event) => {
  event.preventDefault(); clearMessages();
  const phone = validatePhone(); if (!phone) return;
  const payload = { name: form.elements.name.value.trim(), phone, service: serviceHidden.value, comment: form.elements.comment.value.trim(), consent: form.elements.consent.checked };
  if (!payload.consent) { formError.textContent = 'Отметьте согласие, чтобы проверить форму.'; form.elements.consent.focus(); return; }
  submitButton.disabled = true; submitButton.innerHTML = 'Проверяем…';
  try {
    if (staticDemo) {
      formSuccess.textContent = 'Форма заполнена корректно. На этой статической версии сайта заявка не отправляется.';
      form.reset(); setSelectedService('');
      return;
    }
    const response = await fetch(new URL('api/requests', siteBase), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(10000) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) { formError.textContent = result.error || 'Не удалось проверить данные. Исправьте поля и попробуйте снова.'; return; }
    formSuccess.textContent = result.message || 'Форма заполнена корректно. Отправка станет доступна после подключения получателя.';
    form.reset(); setSelectedService('');
  } catch (error) { formError.textContent = error.name === 'TimeoutError' ? 'Проверка заняла слишком много времени. Попробуйте ещё раз.' : 'Сервер проверки недоступен. Проверьте соединение и повторите попытку.'; }
  finally { submitButton.disabled = false; submitButton.innerHTML = 'Проверить форму <span aria-hidden="true">↗</span>'; }
});

fetch(dataUrl, { cache: 'no-store' }).then((response) => { if (!response.ok) throw new Error('data unavailable'); return response.json(); }).then(render).catch(() => { document.querySelector('#service-list').innerHTML = '<p role="status">Не удалось загрузить услуги. Позвоните в сервис.</p>'; });
