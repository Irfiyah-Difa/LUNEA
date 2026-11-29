(function () {
  'use strict';

  var PRICE = 89000;
  var NAMES = { rose: 'Rosé Éclat', velvet: 'Velvet Noir', aurelle: 'Aurelle' };
  var KEY = 'lunea-order';

  var $ = function (id) { return document.getElementById(id); };
  var views = { home: $('view-home'), checkout: $('view-checkout'), confirm: $('view-confirm') };
  var form = $('form'), qty = $('qty');
  var state = { variant: 'rose' };
  var lastOrder = null;

  function rp(n) { return 'Rp' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function load() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } }
  function save(o) { try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* abaikan */ } }
  function getQty() {
    var n = parseInt(qty.value, 10);
    if (isNaN(n) || n < 1) n = 1;
    return Math.min(n, 99);
  }
  function val(id) { return $(id).value.trim(); }
  function payValue() {
    var c = form.querySelector('input[name="pay"]:checked');
    return c ? c.value : '';
  }

  /* ---------- Checkout ---------- */
  function setVariant(v) {
    if (!NAMES[v]) v = 'rose';
    state.variant = v;
    var r = form.querySelector('input[name="variant"][value="' + v + '"]');
    if (r) r.checked = true;
    updateSummary();
  }

  function updateSummary() {
    var q = getQty(), total = rp(PRICE * q);
    $('d-total').textContent = total;
    $('s-total').textContent = total;
    $('s-variant').textContent = NAMES[state.variant] + ' – 30 ml';
    $('s-qty').textContent = q + ' pcs';
    $('s-name').textContent = val('name') || '–';
    $('s-wa').textContent = val('wa') || '–';
    $('s-addr').textContent = val('addr') || '–';
    $('s-pay').textContent = payValue() || '–';
  }

  function setErr(field, errId, msg) {
    $(errId).textContent = msg;
    if (field) { if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); }
  }

  function validate() {
    var first = null, ok = true;
    function fail(el, id, m) { setErr(el, id, m); ok = false; if (!first) first = el; }

    if (val('name').length < 3) fail($('name'), 'e-name', 'Isi nama lengkap (minimal 3 karakter).');
    else setErr($('name'), 'e-name', '');

    var wa = val('wa').replace(/[\s\-().]/g, '');
    if (!/^(\+62|62|0)8\d{8,12}$/.test(wa)) fail($('wa'), 'e-wa', 'Isi nomor WhatsApp yang valid, misalnya 081234567890.');
    else setErr($('wa'), 'e-wa', '');

    if (val('addr').length < 10) fail($('addr'), 'e-addr', 'Isi alamat lengkap pengiriman (minimal 10 karakter).');
    else setErr($('addr'), 'e-addr', '');

    if (!payValue()) fail(form.querySelector('input[name="pay"]'), 'e-pay', 'Pilih satu metode pembayaran.');
    else setErr(null, 'e-pay', '');

    if (first) first.focus();
    return ok;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate()) return;
    var q = getQty();
    lastOrder = {
      variant: NAMES[state.variant], qty: q, total: PRICE * q,
      name: val('name'), wa: val('wa'), addr: val('addr'),
      notes: val('notes'), pay: payValue()
    };
    save(lastOrder);
    location.hash = '#konfirmasi';
  });

  form.addEventListener('input', function (e) {
    if (e.target === qty) {
      var n = parseInt(qty.value, 10);
      if (!isNaN(n) && n > 99) qty.value = 99;
    }
    updateSummary();
  });
  form.addEventListener('change', function (e) {
    if (e.target.name === 'variant') state.variant = e.target.value;
    if (e.target.name === 'pay') setErr(null, 'e-pay', '');
    updateSummary();
  });
  qty.addEventListener('blur', function () { qty.value = getQty(); updateSummary(); });
  $('minus').addEventListener('click', function () { qty.value = Math.max(1, getQty() - 1); updateSummary(); });
  $('plus').addEventListener('click', function () { qty.value = Math.min(99, getQty() + 1); updateSummary(); });

  /* ---------- Tombol Pesan Sekarang ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.order'), function (b) {
    b.addEventListener('click', function () {
      setVariant(b.getAttribute('data-variant'));
      location.hash = '#checkout';
    });
  });

  /* ---------- Konfirmasi ---------- */
  function renderConfirm(o) {
    $('c-name').textContent = o.name;
    $('c-wa').textContent = o.wa;
    $('c-variant').textContent = o.variant;
    $('c-qty').textContent = o.qty + ' pcs';
    $('c-addr').textContent = o.addr;
    $('c-notes').textContent = o.notes || '–';
    $('c-pay').textContent = o.pay;
    $('c-total').textContent = rp(o.total);
  }

  /* ---------- Router berbasis hash ---------- */
  function show(name) {
    Object.keys(views).forEach(function (k) { views[k].hidden = (k !== name); });
  }

  function route() {
    var h = location.hash.replace('#', '');
    if (h === 'checkout') {
      show('checkout');
      setVariant(state.variant);
      document.title = 'Checkout – LUNÉA';
      window.scrollTo(0, 0);
    } else if (h === 'konfirmasi') {
      var o = lastOrder || load();
      if (!o) { location.hash = '#koleksi'; return; }
      lastOrder = o;
      renderConfirm(o);
      show('confirm');
      document.title = 'Pesanan Dicatat – LUNÉA';
      window.scrollTo(0, 0);
    } else {
      show('home');
      document.title = 'LUNÉA – Scent Your Story';
      var t = h && $(h);
      if (t) t.scrollIntoView(); else window.scrollTo(0, 0);
    }
  }

  window.addEventListener('hashchange', route);
  route();
})();
