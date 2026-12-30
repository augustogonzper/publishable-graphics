// Ejemplo: cuánto del fee de una plataforma queda tras pagar la pasarela, por precio de entrada.
// Patrón: barras agrupadas, gris para el contexto y acento solo para el escenario que importa.

const tramos = [
  { precio: 30000, fee: 3200 },
  { precio: 50000, fee: 4000 },
  { precio: 100000, fee: 7000 },
  { precio: 200000, fee: 13500 },
  { precio: 500000, fee: 35500 },
];
const escenarios = [0.02, 0.035, 0.05];

export const meta = {
  title: "Con pasarela al 5%, la plataforma retiene apenas 24% del fee en una entrada de Gs. 100.000",
  subtitle: "Parte del fee que queda tras pagar la pasarela sobre el total cobrado (precio + fee), por escenario de tarifa",
  note: "Supuesto: la plataforma absorbe la pasarela. No incluye KYC ni infraestructura.",
  source: "Escala de comisiones ilustrativa; tarifas de pasarela supuestas.",
};

export default (Plot, theme) => {
  const locale = theme.locale || "es-PY";
  const fmtPrecio = (n) => `Gs. ${n.toLocaleString(locale)}`;
  const fmtPasarela = (c) => `${(c * 100).toLocaleString(locale)}%`;
  const pasarelas = escenarios.map(fmtPasarela);
  const data = tramos.flatMap((t) =>
    escenarios.map((c) => ({
      precio: fmtPrecio(t.precio),
      pasarela: fmtPasarela(c),
      retenido: (t.fee - (t.precio + t.fee) * c) / t.fee,
    }))
  );
  const firstPrecio = fmtPrecio(tramos[0].precio);
  const labelSize = Math.max(9, (theme.fontSize ?? 12) - 2);
  const labelFill = {
    [pasarelas[0]]: theme.text,
    [pasarelas[1]]: "#FFFFFF",
    [pasarelas[2]]: theme.background,
  };

  return {
    x: { axis: null, paddingOuter: 0.1 },
    fx: { label: null, padding: 0.18, domain: tramos.map((t) => fmtPrecio(t.precio)) },
    y: { label: null, tickFormat: "%", domain: [0, 1], grid: true, ticks: 5, tickSize: 0 },
    color: { domain: pasarelas, range: [theme.context, theme.contextDark, theme.accent] },
    marks: [
      Plot.ruleY([0], { stroke: theme.text }),
      Plot.barY(data, { fx: "precio", x: "pasarela", y: "retenido", fill: "pasarela" }),
      Plot.text(data, { fx: "precio", x: "pasarela", y: "retenido", text: (d) => `${Math.round(d.retenido * 100)}%`, dy: -7, fontSize: labelSize, fill: theme.text }),
      Plot.text(data.filter((d) => d.precio === firstPrecio), { fx: "precio", x: "pasarela", y: 0, text: (d) => d.pasarela, dy: -10, fontSize: labelSize, fontWeight: 600, fill: (d) => labelFill[d.pasarela] }),
    ],
  };
};
