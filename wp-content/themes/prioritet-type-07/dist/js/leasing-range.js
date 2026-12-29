(() => {
  class LeasingRange {
    constructor(filter) {
      const track = filter.querySelector('.range-filter-container');
      const inputs = [...filter.querySelectorAll('.range-filter-input')];
      if (!track || !inputs.length) return;

      const lower = filter.querySelector('.min-input');
      const upper = filter.querySelector('.max-input');
      const suffix = filter.dataset.suffix || '';
      const units = (filter.dataset.units || '').split('|').filter(Boolean);
      // Как $format_value в partials/range-filter.php: разряды через неразрывный пробел, дробная часть через запятую
      // (data-decimals), формы по числу;
      // data-format="litres" (каталог, «Объём бака для пены») — до 1000 «N л», от 1000 «N м³».
      const format = (value) => {
        if (filter.dataset.format === 'litres') {
          return value >= 1000
            ? `${String(Math.round(value / 100) / 10).replace('.', ',')}\u00A0м³`
            : `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0')}\u00A0л`;
        }
        const decimals = Number(filter.dataset.decimals || 0);   // data-decimals (цистерна каталога: 0,3 м³)
        const [whole, part] = Number(value).toFixed(decimals).split('.');
        let text = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0') + (part ? `,${part}` : '');
        if (units.length === 3) {
          const n = Math.abs(Math.round(value)) % 100;
          const i = n % 10;
          text += `\u00A0${units[n > 10 && n < 20 ? 2 : i === 1 ? 0 : i >= 2 && i <= 4 ? 1 : 2]}`;
        }
        return text + suffix;
      };
      const fields = lower && upper ? [[lower, 'min'], [upper, 'max']] : [[inputs[0], 'value']];
      const labels = fields.map(([, key]) => filter.querySelector(`.${key}-label`));
      const ticks = [...filter.querySelectorAll('.range-filter-ticks > i')];

      const update = (changed) => {
        if (lower && upper && lower.valueAsNumber > upper.valueAsNumber) {
          if (changed === lower) lower.value = upper.value;
          else upper.value = lower.value;
        }

        fields.forEach(([input, key], index) => {
          const min = Number(input.min);
          const max = Number(input.max);
          const percent = max > min ? (input.valueAsNumber - min) / (max - min) * 100 : 0;
          const valueText = format(input.valueAsNumber);
          track.style.setProperty(`--${key}-percent`, `${percent}%`);
          track.style.setProperty(`--${key}-ratio`, percent / 100);
          if (labels[index]) labels[index].textContent = valueText;
          input.setAttribute('aria-valuetext', valueText);
        });
        // метки шагов (дискретная шкала каталога): золотые между бегунками
        if (ticks.length && lower && upper) {
          const span = Number(lower.max) - Number(lower.min);
          ticks.forEach((tick, i) => {
            const value = Number(lower.min) + span * (ticks.length > 1 ? i / (ticks.length - 1) : 0);
            tick.classList.toggle('is-active', value > lower.valueAsNumber && value < upper.valueAsNumber);
          });
        }
      };

      fields.forEach(([input]) => input.addEventListener('input', () => update(input)));
      update();
    }
  }

  const init = () => {
    // Ползунки калькулятора лизинга и фильтров каталога (partials/range-filter.php)
    document.querySelectorAll(':is(.leasing-calculator, .catalog-filters) .range-filter').forEach((filter) => new LeasingRange(filter));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
