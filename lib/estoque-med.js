'use strict';
/* Estoque dos remédios da prescrição de cada residente (igual à tela, src/app/032-z-estoque-dos-remedios.js).
   estoque: saldo na unidade do estoque (estUn: "un" = comprimido/cápsula/ampola, ou "mL");
   porDose: quanto vai em cada dose, na unidade doseUn ("un", "gotas" ou "mL"); gotasMl: gotas em 1 mL (padrão 20). */
function medConsumo(m) {
  const pd = +m.porDose, q = m.porDose !== '' && m.porDose != null && pd > 0 && pd <= 1000 ? pd : 1;
  if (m.estUn === 'mL' && m.doseUn === 'gotas') { const g = +m.gotasMl; return q / (g >= 1 && g <= 100 ? g : 20); }
  return q;
}
module.exports = { medConsumo };
