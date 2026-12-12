(() => {
  const form = document.getElementById('householdForm');
  const reset = form.querySelector('.floating-form-actions [type="reset"]');
  reset.addEventListener('click', event => {
    if (!window.confirm('Reset this form? Unsaved information will be cleared.')) event.preventDefault();
  });
})();
