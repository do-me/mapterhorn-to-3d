export function enableNumberDrag(form, autoValue) {
  let drag;

  form.addEventListener('pointerdown', event => {
    const field = event.target;
    if (drag || !field.matches('input[type="number"]:enabled') || event.pointerType !== 'mouse' || event.button !== 0) return;
    const value = field.valueAsNumber;
    drag = {
      field,
      id: event.pointerId,
      y: event.clientY,
      value: Number.isFinite(value) ? value : autoValue(field),
      active: false,
    };
    field.setPointerCapture(event.pointerId);
  });

  form.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId || drag.field.disabled) return;
    const delta = drag.y - event.clientY;
    if (!drag.active && Math.abs(delta) < 4) return;

    const { field } = drag;
    drag.active = true;
    drag.y = event.clientY;
    event.preventDefault();

    const min = field.min === '' ? -Infinity : Number(field.min);
    const max = field.max === '' ? Infinity : Number(field.max);
    const speed = Number(field.dataset.dragStep ?? 1) * (event.shiftKey ? .1 : 1);
    drag.value = Math.min(max, Math.max(min, drag.value + delta * speed));
    if (!Number.isFinite(drag.value)) return;

    const step = Number(field.step);
    const base = Number.isFinite(min) ? min : 0;
    const value = step > 0 ? base + Math.round((drag.value - base) / step) * step : drag.value;
    if (value !== field.valueAsNumber) {
      field.value = String(Number(value.toPrecision(14)));
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });

  form.addEventListener('lostpointercapture', event => {
    if (drag?.id === event.pointerId) drag = null;
  });
}
