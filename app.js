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
  const bakingGuide = document.getElementById('baking-guide');

  function updateBakingGuide(total) {
    bakingGuide.hidden = !Number.isFinite(total) || total <= 0;
    if (bakingGuide.hidden) return;
    const factor = total / recipe.total;
    const supported = factor >= 0.5 && factor <= 1.5;
    document.getElementById('baking-times').hidden = !supported;
    document.getElementById('bake-size-note').hidden = supported;
    if (!supported) return;
    const adjustment = Math.round((factor - 1) * 4) * 5;
    const covered = Math.max(5, 10 + adjustment);
    const coveredMax = covered > 10 ? covered + 5 : covered;
    document.getElementById('bake-covered').textContent = covered === coveredMax
      ? `${covered} min` : `${covered}–${coveredMax} min`;
    document.getElementById('bake-total').textContent = `${25 + covered}–${30 + coveredMax} min total`;
  }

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
    if (!isValid) {
      bakingGuide.hidden = true;
      return;
    }
    const factor = source.valueAsNumber / recipe[source.id];
    for (const [key, input] of Object.entries(scaleInputs)) {
      if (input !== source) input.value = key === 'water' ? String(Math.round(recipe[key] * factor)) : format(recipe[key] * factor);
    }
    salt.textContent = saltRange(factor);
    updateBakingGuide(recipe.total * factor);
  }

  function updateAvailable() {
    const isValid = valid(availableFlour) && valid(availableStarter);
    error.hidden = isValid;
    if (!isValid) {
      bakingGuide.hidden = true;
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
    const guidance = document.getElementById('starter-guidance');
    const baseline = recipe.starter / recipe.flour;
    const proportion = flour > 0 ? starter / flour : 0;
    guidance.hidden = starter === 0 || (proportion >= baseline / 2 && proportion <= baseline * 2);
    guidance.textContent = proportion < baseline / 2
      ? 'This is much less starter than Alison uses. The dough may take longer to rise; look for it to become fluffy and soft.'
      : 'This is much more starter than Alison uses. The dough may rise faster; check it earlier rather than waiting the full 8 hours.';
    results.flour.textContent = grams(flour);
    results.starter.textContent = grams(starter);
    results.water.textContent = `${Math.round(water)} g`;
    const total = flour + starter + water + 7 * factor;
    results.total.textContent = grams(total);
    results.salt.textContent = saltRange(factor);
    updateBakingGuide(total);
  }

  for (const input of Object.values(scaleInputs)) input.addEventListener('input', () => updateScale(input));
  availableFlour.addEventListener('input', updateAvailable);
  availableStarter.addEventListener('input', updateAvailable);
  function updateMode() {
    const scaleMode = document.querySelector('input[name="mode"]:checked').value === 'scale';
    scalePanel.hidden = !scaleMode;
    availablePanel.hidden = scaleMode;
    if (scaleMode) {
      error.hidden = Object.values(scaleInputs).every(valid);
      updateBakingGuide(error.hidden ? scaleInputs.total.valueAsNumber : NaN);
    } else {
      updateAvailable();
    }
  }
  for (const radio of document.querySelectorAll('input[name="mode"]')) {
    radio.addEventListener('change', updateMode);
  }
  window.addEventListener('pageshow', updateMode);
  updateMode();
  document.getElementById('reset').addEventListener('click', () => {
    for (const [key, input] of Object.entries(scaleInputs)) input.value = recipe[key];
    salt.textContent = saltRange(1);
    updateBakingGuide(recipe.total);
    error.hidden = true;
  });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {
    // The calculator still works online if offline installation is unavailable.
  });
})();
