'use strict';

(() => {
  const recipe = { flour: 500, starter: 70, water: 355, total: 932 };
  const scaleInputs = Object.fromEntries(Object.keys(recipe).map(key => [key, document.getElementById(key)]));
  const availableFlour = document.getElementById('available-flour');
  const availableStarter = document.getElementById('available-starter');
  const error = document.getElementById('error');
  const salt = document.getElementById('salt');
  const scalePanel = document.getElementById('scale-panel');
  const availablePanel = document.getElementById('available-panel');
  const results = Object.fromEntries(['flour', 'starter', 'water', 'salt', 'total'].map(key => [key, document.getElementById(`batch-${key}`)]));

  // Keep the underlying ratio exact; rounding is only for display.
  const format = value => String(Math.round((value + Number.EPSILON) * 100) / 100);
  const grams = value => `${format(value)} g`;
  const saltRange = factor => {
    const min = Math.round(6 * factor);
    const max = Math.round(8 * factor);
    return min === max ? `${min} g` : `${min}–${max} g`;
  };
  const valid = input => input.value !== '' && input.validity.valid && Number.isFinite(input.valueAsNumber) && input.valueAsNumber >= 0;

  function updateScale(source) {
    const isValid = valid(source);
    error.hidden = isValid;
    if (!isValid) return;
    const factor = source.valueAsNumber / recipe[source.id];
    for (const [key, input] of Object.entries(scaleInputs)) {
      if (input !== source) input.value = key === 'water' ? String(Math.round(recipe[key] * factor)) : format(recipe[key] * factor);
    }
    salt.textContent = saltRange(factor);
  }

  function updateAvailable() {
    const isValid = valid(availableFlour) && valid(availableStarter);
    error.hidden = isValid;
    if (!isValid) {
      document.querySelector('.batch-result').hidden = true;
      return;
    }
    document.querySelector('.batch-result').hidden = false;
    const originalFlour = recipe.flour + recipe.starter / 2;
    const waterToFlour = (recipe.water + recipe.starter / 2) / originalFlour;
    const flour = availableFlour.valueAsNumber;
    const maxStarter = waterToFlour * flour / ((1 - waterToFlour) / 2);
    const starter = Math.min(availableStarter.valueAsNumber, maxStarter);
    const factor = (flour + starter / 2) / originalFlour;
    const water = Math.max(0, waterToFlour * (flour + starter / 2) - starter / 2);
    const limiting = document.getElementById('limiting');
    limiting.hidden = starter > 0 && starter === availableStarter.valueAsNumber;
    limiting.textContent = starter === 0 && availableStarter.valueAsNumber === 0
      ? 'Without starter, the dough will not rise as sourdough.'
      : 'Some starter is left over: using more would make the dough wetter than the original recipe.';
    results.flour.textContent = grams(flour);
    results.starter.textContent = grams(starter);
    results.water.textContent = `${Math.round(water)} g`;
    results.total.textContent = grams(flour + starter + water + 7 * factor);
    results.salt.textContent = saltRange(factor);
  }

  for (const input of Object.values(scaleInputs)) input.addEventListener('input', () => updateScale(input));
  availableFlour.addEventListener('input', updateAvailable);
  availableStarter.addEventListener('input', updateAvailable);
  for (const radio of document.querySelectorAll('input[name="mode"]')) {
    radio.addEventListener('change', () => {
      const scaleMode = radio.value === 'scale';
      scalePanel.hidden = !scaleMode;
      availablePanel.hidden = scaleMode;
      if (scaleMode) {
        error.hidden = Object.values(scaleInputs).every(valid);
      } else {
        updateAvailable();
      }
    });
  }
  document.getElementById('reset').addEventListener('click', () => {
    for (const [key, input] of Object.entries(scaleInputs)) input.value = recipe[key];
    salt.textContent = saltRange(1);
    error.hidden = true;
  });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {
    // The calculator still works online if offline installation is unavailable.
  });
})();
