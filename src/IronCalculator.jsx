import { useEffect, useState } from "react";

const round1 = (num) => Math.round(num * 10) / 10;
const round0 = (num) => Math.round(num);
const roundUpTo10 = (num) => Math.ceil(num / 10) * 10;

const altitudeOptions = [
  { label: "<1000 msnm", adjustment: 0 },
  { label: "1000–1499 msnm", adjustment: 0.2 },
  { label: "1500–1999 msnm", adjustment: 0.5 },
  { label: "2000–2499 msnm", adjustment: 0.8 },
  { label: "2500–2999 msnm", adjustment: 1.3 },
  { label: "3000–3499 msnm", adjustment: 1.9 },
  { label: "3500–3999 msnm", adjustment: 2.7 },
  { label: "4000–4499 msnm", adjustment: 3.5 },
  { label: "≥4500 msnm", adjustment: 4.5 },
];

function getPregnancyHbTarget(weeks) {
  if (weeks <= 13) return 11.0;
  if (weeks <= 27) return 10.5;
  return 11.0;
}

function getHbTarget(ageMonths, sex, isPregnant, gestationalWeeks, altitudeAdjustment) {
  const ageYears = ageMonths / 12;
  let basal = "";

  if (sex === "female" && isPregnant === "yes" && gestationalWeeks) {
    basal = getPregnancyHbTarget(Number(gestationalWeeks));
  } else {
    if (!ageMonths || ageMonths < 6) return "";

    if (ageMonths < 24) basal = 10.5;
    else if (ageYears < 5) basal = 11.0;
    else if (ageYears < 12) basal = 11.5;
    else if (ageYears < 15) basal = 12.0;
    else basal = sex === "male" ? 13.0 : 12.0;
  }

  return round1(Number(basal) + Number(altitudeAdjustment || 0));
}

function calculateGanzoni(weightKg, hbActual, hbTarget) {
  if (!weightKg || !hbActual || !hbTarget) return null;
  if (Number(hbActual) >= Number(hbTarget)) return 0;

  const stores = Math.min(weightKg * 15, 500);
  const deficit = weightKg * (hbTarget - hbActual) * 2.4 + stores;

  return Math.max(0, round0(deficit));
}

function getDefaultMgKg(type, ageYears) {
  if (type === "sucrose") return 5;
  if (ageYears < 1) return "";
  if (ageYears < 14) return 15;
  return 20;
}

function getFrequency(type, ageYears) {
  if (type === "sucrose") return "cada 3–7 días";
  if (ageYears < 1) return "individualizar";
  return "≥7 días";
}

function getAutoDilutionMl(type, doseMg) {
  if (!doseMg) return "";

  if (type === "sucrose") {
    if (doseMg > 300) return "";
    return roundUpTo10(Number(doseMg));
  }

  if (type === "fcm") {
    if (doseMg <= 500) return 100;
    if (doseMg <= 1000) return 250;
    return "";
  }

  return "";
}

function getAdministration(type, doseMg) {
  if (!doseMg) return ["—", "—"];

  if (type === "sucrose") {
    if (doseMg <= 100) return ["1:1 en SSN 0.9%, hasta 100 mL", "≥30 min"];
    if (doseMg <= 200) return ["1:1 en SSN 0.9%", "≥60 min"];
    if (doseMg <= 300) return ["1:1 en SSN 0.9%", "≥90 min"];
    return ["No recomendado", "Supera dosis referencial"];
  }

  if (doseMg <= 500) return ["100 mL SSN 0.9%", "≥15 min"];
  if (doseMg <= 1000) return ["250 mL SSN 0.9%", "≥15 min"];

  return ["Revisar protocolo institucional", "Supera dosis referencial"];
}

function Field({ label, children, unit, note }) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="input-row">
        {children}
        {unit && <b>{unit}</b>}
      </div>
      {note && <small>{note}</small>}
    </label>
  );
}

function ResultItem({ label, value, unit, highlight }) {
  return (
    <div className={highlight ? "result-item highlight" : "result-item"}>
      <span>{label}</span>
      <strong>
        {value ?? "—"} {value !== null && value !== undefined && unit ? unit : ""}
      </strong>
    </div>
  );
}

export default function IronCalculator() {
  const [ageYearsInput, setAgeYearsInput] = useState("");
  const [ageMonthsInput, setAgeMonthsInput] = useState("0");
  const [sex, setSex] = useState("female");
  const [isPregnant, setIsPregnant] = useState("no");
  const [gestationalWeeks, setGestationalWeeks] = useState("1");
  const [altitudeIndex, setAltitudeIndex] = useState("0");

  const [weightKg, setWeightKg] = useState("");
  const [hbActual, setHbActual] = useState("");
  const [hbTarget, setHbTarget] = useState("");

  const [type, setType] = useState("sucrose");
  const [doseMgKg, setDoseMgKg] = useState(5);
  const [doseMg, setDoseMg] = useState("");
  const [infusions, setInfusions] = useState("");
  const [dilutionMl, setDilutionMl] = useState("");
  const [autoDilution, setAutoDilution] = useState(true);

  const ageMonths = Number(ageYearsInput || 0) * 12 + Number(ageMonthsInput || 0);
  const ageYears = ageMonths / 12;
  const altitudeAdjustment = altitudeOptions[Number(altitudeIndex)].adjustment;
  const effectivePregnancyStatus = sex === "female" ? isPregnant : "no";

  const deficit = calculateGanzoni(
    Number(weightKg),
    Number(hbActual),
    Number(hbTarget)
  );

  const frequency = getFrequency(type, ageYears);

  const concentration =
    doseMg && dilutionMl ? round1(Number(doseMg) / Number(dilutionMl)) : "";

  function updateDilutionAutomatically(currentType, currentDoseMg) {
    const autoMl = getAutoDilutionMl(currentType, Number(currentDoseMg));
    setDilutionMl(autoMl);
    setAutoDilution(true);
  }

  function recalculateFromMgKg(newMgKg) {
    const w = Number(weightKg);
    const total = Number(deficit);

    setDoseMgKg(newMgKg);

    if (!w || !total || !newMgKg || total === 0) {
      setDoseMg("");
      setInfusions("");
      setDilutionMl("");
      setAutoDilution(true);
      return;
    }

    let mg = round0(w * Number(newMgKg));

    if (type === "sucrose" && mg > 200) mg = 200;

    if (type === "fcm") {
      if (ageYears >= 14) mg = Math.min(mg, 1000);
      else mg = Math.min(mg, 750);
    }

    const n = round1(total / mg);

    setDoseMg(mg);
    setInfusions(n);
    updateDilutionAutomatically(type, mg);
  }

  function recalculateFromDoseMg(newDoseMg) {
    const w = Number(weightKg);
    const total = Number(deficit);

    setDoseMg(newDoseMg);

    if (!w || !total || !newDoseMg || total === 0) {
      setInfusions("");
      setDilutionMl("");
      setAutoDilution(true);
      return;
    }

    const mgkg = round1(Number(newDoseMg) / w);
    const n = round1(total / Number(newDoseMg));

    setDoseMgKg(mgkg);
    setInfusions(n);
    updateDilutionAutomatically(type, Number(newDoseMg));
  }

  function recalculateFromInfusions(newInfusions) {
    const w = Number(weightKg);
    const total = Number(deficit);

    setInfusions(newInfusions);

    if (!w || !total || !newInfusions || total === 0) return;

    const mg = round0(total / Number(newInfusions));
    const mgkg = round1(mg / w);

    setDoseMg(mg);
    setDoseMgKg(mgkg);
    updateDilutionAutomatically(type, mg);
  }

  useEffect(() => {
    if (sex === "male") setIsPregnant("no");
  }, [sex]);

  useEffect(() => {
    const target = getHbTarget(
      ageMonths,
      sex,
      effectivePregnancyStatus,
      gestationalWeeks,
      altitudeAdjustment
    );

    setHbTarget(target);
  }, [
    ageMonths,
    sex,
    effectivePregnancyStatus,
    gestationalWeeks,
    altitudeAdjustment,
  ]);

  useEffect(() => {
    const defaultDose = getDefaultMgKg(type, ageYears);
    recalculateFromMgKg(defaultDose);
  }, [type, ageYearsInput, ageMonthsInput, weightKg, deficit]);

  useEffect(() => {
    if (deficit === 0) {
      setDoseMg("");
      setInfusions("");
      setDilutionMl("");
      setAutoDilution(true);
    }
  }, [deficit]);

  const hasPlan = deficit && doseMg && infusions;

  const totalProgrammed = hasPlan
    ? round0(Number(doseMg) * Number(infusions))
    : null;

  const difference = hasPlan ? totalProgrammed - deficit : null;
  const [dilutionRecommendation, time] = getAdministration(type, Number(doseMg));

  const infoMessages = [];
  const warningMessages = [];

  if (
    sex === "female" &&
    isPregnant === "yes" &&
    Number(gestationalWeeks) <= 13
  ) {
    warningMessages.push(
      "Primer trimestre de gestación: el hierro oral suele ser primera línea; individualizar indicación de hierro intravenoso y revisar protocolo institucional."
    );
  }

  if (type === "sucrose") {
    if (doseMg > 100) {
      infoMessages.push(
        "Algunos protocolos limitan la primera infusión pediátrica a 100 mg."
      );
    }

    if (doseMgKg && doseMgKg < 2.5) {
      warningMessages.push("Dosis por debajo del rango pediátrico referencial.");
    }

    if (doseMgKg && doseMgKg > 7) {
      warningMessages.push("Dosis por encima del rango pediátrico referencial.");
    }

    if (doseMg > 300) {
      warningMessages.push("Supera el máximo referencial de 300 mg por infusión.");
    }

    if (doseMg && dilutionMl && !autoDilution && concentration < 1) {
      warningMessages.push("La concentración final es <1 mg/mL; revisar dilución.");
    }
  }

  if (type === "fcm") {
    if (ageYears >= 1 && ageYears < 14 && doseMgKg > 15) {
      warningMessages.push("Supera 15 mg/kg en 1–13 años.");
    }

    if (ageYears >= 1 && ageYears < 14 && doseMg > 750) {
      warningMessages.push("Supera 750 mg por perfusión.");
    }

    if (ageYears >= 14 && doseMgKg > 20) {
      warningMessages.push("Supera 20 mg/kg.");
    }

    if (ageYears >= 14 && doseMg > 1000) {
      warningMessages.push("Supera 1000 mg por perfusión.");
    }
  }

  return (
    <main className="page">
      <h1>Déficit de hierro y hierro endovenoso</h1>

      <section className="card">
        <h2>1. Cálculo por Ganzoni</h2>

        <div className="grid">
          <Field label="Edad" unit="años">
            <input
              type="number"
              min="0"
              value={ageYearsInput}
              onChange={(e) => setAgeYearsInput(e.target.value)}
            />
          </Field>

          <Field label=" " unit="meses">
            <select
              className="month-select"
              value={ageMonthsInput}
              onChange={(e) => setAgeMonthsInput(e.target.value)}
            >
              {[...Array(12)].map((_, i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Sexo">
            <select value={sex} onChange={(e) => setSex(e.target.value)}>
              <option value="female">Femenino</option>
              <option value="male">Masculino</option>
            </select>
          </Field>

          <Field label="Altitud">
            <select
              className="altitude-select"
              value={altitudeIndex}
              onChange={(e) => setAltitudeIndex(e.target.value)}
            >
              {altitudeOptions.map((option, index) => (
                <option key={index} value={index}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Gestante">
            <select
              value={sex === "female" ? isPregnant : "no"}
              disabled={sex !== "female"}
              onChange={(e) => setIsPregnant(e.target.value)}
            >
              <option value="no">No</option>
              <option value="yes">Sí</option>
            </select>
          </Field>

          <Field label="Semanas de gestación">
            <select
              value={gestationalWeeks}
              disabled={sex !== "female" || isPregnant !== "yes"}
              onChange={(e) => setGestationalWeeks(e.target.value)}
            >
              {[...Array(40)].map((_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Peso" unit="kg">
            <input
              type="number"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
            />
          </Field>

          <Field label="Hb actual" unit="g/dL">
            <input
              type="number"
              step="0.1"
              value={hbActual}
              onChange={(e) => setHbActual(e.target.value)}
            />
          </Field>

          <Field label="Hb objetivo" unit="g/dL">
            <input
              type="number"
              step="0.1"
              value={hbTarget}
              onChange={(e) => setHbTarget(e.target.value)}
            />
          </Field>
        </div>

        <div className="result-main">
          Déficit estimado:{" "}
          <strong>{deficit !== null ? `${deficit} mg` : "—"}</strong>
        </div>
      </section>

      <section className="card">
        <h2>2. Hierro endovenoso</h2>

        <div className="formulation-row">
          <Field label="Formulación">
            <select
              className="formulation-select"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="sucrose">Hierro sacarato</option>
              <option value="fcm">Carboximaltosa férrica</option>
            </select>
          </Field>
        </div>

        <div className="grid">
          <Field
            label="Dosis"
            unit="mg/kg"
            note={type === "sucrose" ? "Rango sugerido 2.5–7 mg/kg" : ""}
          >
            <input
              type="number"
              step="0.1"
              value={doseMgKg}
              onChange={(e) => recalculateFromMgKg(e.target.value)}
            />
          </Field>

          <Field label="Dosis por infusión" unit="mg">
            <input
              type="number"
              value={doseMg}
              onChange={(e) => recalculateFromDoseMg(e.target.value)}
            />
          </Field>

          <Field label="N.º de infusiones" note="Redondear según criterio">
            <input
              type="number"
              step="0.1"
              value={infusions}
              onChange={(e) => recalculateFromInfusions(e.target.value)}
            />
          </Field>

          <Field label="Dilución" unit="mL">
            <input
              type="number"
              value={dilutionMl}
              disabled={type === "fcm"}
              onChange={(e) => {
                setDilutionMl(e.target.value);
                setAutoDilution(false);
              }}
            />
          </Field>

          {type === "sucrose" && (
            <Field label="Concentración" unit="mg/mL" note="Evitar <1 mg/mL">
              <input type="number" value={concentration} disabled readOnly />
            </Field>
          )}
        </div>

        <div className="results-box">
          <ResultItem label="Déficit Ganzoni" value={deficit} unit="mg" highlight />
          <ResultItem label="Total programado" value={totalProgrammed} unit="mg" />
          <ResultItem label="Diferencia vs Ganzoni" value={difference} unit="mg" />
          <ResultItem label="Recomendación de dilución" value={dilutionRecommendation} />
          <ResultItem label="Tiempo mínimo" value={time} />
          <ResultItem label="Frecuencia sugerida" value={frequency} />
        </div>

        {infoMessages.length > 0 && (
          <div className="info">
            {infoMessages.map((a, i) => (
              <div key={i}>ℹ️ {a}</div>
            ))}
          </div>
        )}

        {warningMessages.length > 0 && (
          <div className="alerts">
            {warningMessages.map((a, i) => (
              <div key={i}>⚠️ {a}</div>
            ))}
          </div>
        )}
      </section>

      <section className="reference">
        <div>
          <strong>Referencias:</strong>
        </div>

        <div>
          - Hb objetivo según edad/sexo, gestación y ajuste por altitud basado
          en rangos OMS/WHO.
        </div>

        <div>
          - Hierro sacarato IV: pediatría 2.5–7 mg/kg/dosis; dosis sugerida por
          infusión 200 mg, ajustable hasta 300 mg según protocolo; cada 3–7 días.
          Adultos: usualmente 100–200 mg por infusión, 1–3 veces/semana; pueden
          utilizarse dosis mayores en protocolos seleccionados.
        </div>

        <div>
          - Carboximaltosa férrica: no calcular automáticamente en menores de
          1 año; 1–13 años hasta 15 mg/kg, máximo 750 mg; ≥14 años hasta 20
          mg/kg, máximo 1000 mg.
        </div>
      </section>
    </main>
  );
}