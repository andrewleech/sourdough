'use strict';

(() => {
  const recipe = { flour: 500, starter: 70, water: 355, total: 932 };
  const scaleInputs = Object.fromEntries(Object.keys(recipe).map(key => [key, document.getElementById(key)]));
  const availableFlour = document.getElementById('available-flour');
  const availableStarter = document.getElementById('available-starter');
  const starterHydration = document.getElementById('starter-hydration');
  const error = document.getElementById('error');
  const salt = document.getElementById('salt');
  const scalePanel = document.getElementById('scale-panel');
  const availablePanel = document.getElementById('available-panel');
  const results = Object.fromEntries(['flour', 'starter', 'water', 'salt', 'total'].map(key => [key, document.getElementById(`batch-${key}`)]));

  // Keep the underlying ratio exact; rounding is only for display.
  const format = value => String(Math.round((value + Number.EPSILON) * 100) / 100);
  const grams = value => `${format(value)} g`;
  const saltRange = factor => `${format(6 * factor)}–${format(8 * factor)} g`;
  const valid = input => input.value !== '' && input.validity.valid && Number.isFinite(input.valueAsNumber) && input.valueAsNumber >= 0;

  function updateScale(source) {
    const isValid = valid(source);
    error.hidden = isValid;
    if (!isValid) return;
    const factor = source.valueAsNumber / recipe[source.id];
    for (const [key, input] of Object.entries(scaleInputs)) {
      if (input !== source) input.value = format(recipe[key] * factor);
    }
    salt.textContent = saltRange(factor);
  }

  function updateAvailable() {
    const isValid = valid(availableFlour) && valid(availableStarter) && valid(starterHydration);
    error.hidden = isValid;
    if (!isValid) {
      document.querySelector('.batch-result').hidden = true;
      return;
    }
    document.querySelector('.batch-result').hidden = false;
    const hydration = starterHydration.valueAsNumber / 100;
    const flourFraction = 1 / (1 + hydration);
    const waterFraction = 1 - flourFraction;
    const originalFlour = recipe.flour + recipe.starter * flourFraction;
    const doughHydration = (recipe.water + recipe.starter * waterFraction) / originalFlour;
    const flour = availableFlour.valueAsNumber;
    const extraWaterPerStarter = waterFraction - doughHydration * flourFraction;
    const maxStarter = extraWaterPerStarter > 0 ? doughHydration * flour / extraWaterPerStarter : Infinity;
    const starter = Math.min(availableStarter.valueAsNumber, maxStarter);
    const factor = (flour + starter * flourFraction) / originalFlour;
    const water = Math.max(0, doughHydration * (flour + starter * flourFraction) - starter * waterFraction);
    const limiting = document.getElementById('limiting');
    limiting.hidden = starter > 0 && starter === availableStarter.valueAsNumber;
    limiting.textContent = starter === 0 && availableStarter.valueAsNumber === 0
      ? 'Without starter, the dough will not rise as sourdough.'
      : 'Some starter is left over: using more would exceed the original dough hydration.';
    results.flour.textContent = grams(flour);
    results.starter.textContent = grams(starter);
    results.water.textContent = grams(water);
    results.total.textContent = grams(flour + starter + water + 7 * factor);
    results.salt.textContent = saltRange(factor);
  }

  for (const input of Object.values(scaleInputs)) input.addEventListener('input', () => updateScale(input));
  availableFlour.addEventListener('input', updateAvailable);
  availableStarter.addEventListener('input', updateAvailable);
  starterHydration.addEventListener('input', updateAvailable);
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
