// Máscaras para CPF e telefone (Brasil)
export function maskCPF(value) {
  const d = (value || "").replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function maskPhone(value) {
  const d = (value || "").replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10) {
    return d
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  }
  return d
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d)/, "$1-$2");
}

export function onlyDigits(value) {
  return (value || "").replace(/\D/g, "");
}

// Valida CPF (mesmo algoritmo do backend, para feedback imediato)
export function isValidCPF(cpf) {
  const d = onlyDigits(cpf);
  if (d.length !== 11) return false;
  if (/^(\d)\1+$/.test(d)) return false;
  for (const i of [9, 10]) {
    let sum = 0;
    for (let j = 0; j < i; j++) sum += parseInt(d[j], 10) * (i + 1 - j);
    let rest = (sum * 10) % 11;
    if (rest === 10) rest = 0;
    if (rest !== parseInt(d[i], 10)) return false;
  }
  return true;
}
