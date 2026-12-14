// Проверка полей формы отзыва (используется на странице отзывов и в панели владельца)
const ReviewValidation = {
  rules: {
    name: v => v.length < 2 ? "Введите имя (минимум 2 символа)" : v.length > 60 ? "Имя слишком длинное" : "",
    email: v => !v ? "Введите e-mail" : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "Проверьте формат e-mail, например name@mail.kz" : "",
    city: v => v.length > 60 ? "Слишком длинное название" : "",
    project: v => !v ? "Выберите работу, о которой отзыв" : "",
    rating: v => !v ? "Поставьте оценку от 1 до 5" : "",
    comment: v => v.length < 10 ? "Отзыв должен быть не короче 10 символов" : v.length > 1000 ? "Не больше 1000 символов" : ""
  },

  // Возвращает { ok, data } и подсвечивает поля с ошибками
  check(form, fields) {
    const data = {};
    let ok = true;
    let firstBad = null;
    fields.forEach(name => {
      let value;
      if (name === "rating") {
        const checked = form.querySelector('input[name="rating"]:checked');
        value = checked ? checked.value : "";
      } else {
        value = form.elements[name].value.trim();
      }
      data[name] = value;
      const message = this.rules[name](value);
      const field = form.querySelector(`[data-field="${name}"]`);
      if (field) {
        field.classList.toggle("invalid", Boolean(message));
        const err = field.querySelector(".field-error");
        if (err) err.textContent = message;
      }
      if (message) {
        ok = false;
        if (!firstBad) firstBad = form.querySelector(`[name="${name}"]`);
      }
    });
    if (firstBad) firstBad.focus();
    return { ok, data };
  },

  clear(form) {
    form.querySelectorAll(".field.invalid").forEach(f => f.classList.remove("invalid"));
  }
};
