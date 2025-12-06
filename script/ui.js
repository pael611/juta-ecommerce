(function(){
  function showLoading(el){ if (!el) return; el.innerHTML = '<div class="text-center w-100 py-3"><div class="spinner-border text-gold" role="status"></div></div>'; }
  function showError(el, msg){ if (!el) return; el.innerHTML = `<div class="alert alert-warning">${msg}</div>`; }
  function showEmpty(el, msg){ if (!el) return; el.innerHTML = `<div class="alert alert-light border">${msg}</div>`; }
  window.UI = { showLoading, showError, showEmpty };
})();