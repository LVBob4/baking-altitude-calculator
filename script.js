const form = document.getElementById('altitude-form');
const resultsSection = document.getElementById('results');
const output = document.getElementById('output');

function normalizeUrl(input) {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  return /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function inferRecipeTypeFromUrl(urlString) {
  const normalized = normalizeUrl(urlString);
  if (!normalized) return null;

  try {
    const url = new URL(normalized);
    const text = `${url.hostname}${url.pathname}${url.search}`.toLowerCase();

    const patterns = [
      { regex: /cake|cakes|bundt|layer|pound|frosting|gateau/, type: 'cakes' },
      { regex: /cookie|cookies|brownie|bar|biscotti|shortbread/, type: 'cookies' },
      { regex: /bread|loaf|muffin|quick-bread|cornbread|scone|banana-bread|zucchini-bread/, type: 'quick-breads' }
    ];

    for (const pattern of patterns) {
      if (pattern.regex.test(text)) {
        return pattern.type;
      }
    }
  } catch (error) {
    return null;
  }

  return null;
}

function getAdjustments(altitude, type) {
  const baseAdjustments = {
    cakes: { sugar: 5, flour: -5, liquid: 15, temp: 5, time: 0 },
    cookies: { sugar: 0, flour: 0, liquid: 10, temp: 5, time: 0 },
    'quick-breads': { sugar: 0, flour: 0, liquid: 15, temp: 5, time: 5 }
  };

  const adjustment = { ...baseAdjustments[type] };
  const altitudeFactor = Math.max(0, altitude - 2000) / 1000;

  adjustment.sugar += Math.round(Math.max(0, altitudeFactor * 2));
  adjustment.flour -= Math.round(Math.max(0, altitudeFactor * 2));
  adjustment.liquid += Math.round(Math.max(0, altitudeFactor * 5));
  adjustment.temp += Math.max(0, Math.round(altitudeFactor * 1));
  adjustment.time += Math.max(0, Math.round(altitudeFactor * 2));

  return adjustment;
}

function formatLiquidAmount(ml) {
  const sign = ml >= 0 ? '+' : '';
  const absoluteMl = Math.abs(ml);
  const tablespoons = Math.round(absoluteMl / 15);
  const cups = (absoluteMl / 240).toFixed(2);
  return `${sign}${ml} ml (${tablespoons} tbsp / ${cups} cup${cups === '1.00' ? '' : 's'})`;
}

function renderResults(altitude, recipeType, adjustments, recipeUrl, inferredFromUrl, warningMessage) {
  const titleMap = {
    cakes: 'Cakes',
    cookies: 'Cookies',
    'quick-breads': 'Quick breads'
  };

  const warningOutput = warningMessage
    ? `<div class="output-item warning">${warningMessage}</div>`
    : '';

  const urlOutput = recipeUrl
    ? `<div class="output-item"><strong>Recipe link:</strong> <a href="${recipeUrl}" target="_blank" rel="noopener noreferrer">View recipe</a></div>`
    : '';

  const inferredOutput = inferredFromUrl
    ? `<div class="output-item"><strong>Detected from link:</strong> ${titleMap[recipeType]}</div>`
    : '';

  output.innerHTML = `
    ${warningOutput}
    <div class="output-item"><strong>Altitude:</strong> ${altitude} ft</div>
    ${urlOutput}
    <div class="output-item"><strong>Recipe type:</strong> ${titleMap[recipeType]}</div>
    ${inferredOutput}
    <div class="output-item"><strong>Sugar:</strong> ${adjustments.sugar >= 0 ? '+' : ''}${adjustments.sugar} g</div>
    <div class="output-item"><strong>Flour:</strong> ${adjustments.flour >= 0 ? '+' : ''}${adjustments.flour} g</div>
    <div class="output-item"><strong>Liquid:</strong> ${formatLiquidAmount(adjustments.liquid)}</div>
    <div class="output-item"><strong>Oven temperature:</strong> +${adjustments.temp}°F</div>
    <div class="output-item"><strong>Baking time:</strong> +${adjustments.time} min</div>
  `;
  resultsSection.classList.remove('hidden');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const altitude = Number(document.getElementById('altitude').value);
  const recipeUrl = document.getElementById('recipe-url').value.trim();
  const recipeUrlDisplay = recipeUrl ? normalizeUrl(recipeUrl) : '';
  const dropdownType = document.getElementById('recipe-type').value;
  const inferredType = recipeUrl ? inferRecipeTypeFromUrl(recipeUrl) : null;
  const recipeType = inferredType || dropdownType;

  if (Number.isNaN(altitude) || altitude < 0) {
    output.innerHTML = '<p>Please enter a valid elevation above 0 feet.</p>';
    resultsSection.classList.remove('hidden');
    return;
  }

  const warningMessage = recipeUrl && !inferredType
    ? 'Recipe link provided, but the recipe type could not be inferred. Using the selected recipe type instead.'
    : '';

  const adjustments = getAdjustments(altitude, recipeType);
  renderResults(altitude, recipeType, adjustments, recipeUrlDisplay, Boolean(inferredType), warningMessage);
});
