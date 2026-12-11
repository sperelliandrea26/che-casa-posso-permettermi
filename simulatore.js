const screen1 = document.getElementById("screen-1");
const screen2 = document.getElementById("screen-2");
const pill1 = document.getElementById("pill-1");
const pill2 = document.getElementById("pill-2");
const box = document.getElementById("box-risultato");
const bannerErrore = document.getElementById("banner-errore");

const inputPrezzoCasa = document.getElementById("prezzo-casa");
const inputLiquidita = document.getElementById("liquidita");
const inputStip1 = document.getElementById("stipendio1");
const inputStip2 = document.getElementById("stipendio2");
const inputAltreRate = document.getElementById("altre-rate");
const inputAbitanti = document.getElementById("abitanti");

const TASSO_ANNUO = 0.0315;
const MESI = 360;
const TASSO_MENSILE = TASSO_ANNUO / 12;

function formatEuro(val) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(val);
}

function formatEuroDec(val) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(val);
}

// Calcola la rata mensile da un capitale mutuo (ammortamento francese 30Y @ 3,15%)
function calcolaRataMutuo(capitale) {
  if (capitale <= 0) return 0;
  const fattore = (1 - Math.pow(1 + TASSO_MENSILE, -MESI)) / TASSO_MENSILE;
  return capitale / fattore;
}

// Calcola il capitale mutuo massimo dalla rata sostenibile
function calcolaCapitaleMutuo(rataMensile) {
  if (rataMensile <= 0) return 0;
  const fattore = (1 - Math.pow(1 + TASSO_MENSILE, -MESI)) / TASSO_MENSILE;
  return rataMensile * fattore;
}

function setFieldError(wrapId, hasError) {
  const wrap = document.getElementById(wrapId);
  if (!wrap) return;
  if (hasError) {
    wrap.classList.add("has-error");
  } else {
    wrap.classList.remove("has-error");
  }
}

function clearErrorsOnInput(inputEl, wrapId) {
  inputEl.addEventListener("input", () => {
    setFieldError(wrapId, false);
    if (!document.querySelector(".campo.has-error")) {
      bannerErrore.style.display = "none";
    }
  });
}

clearErrorsOnInput(inputPrezzoCasa, "wrap-prezzo-casa");
clearErrorsOnInput(inputLiquidita, "wrap-liquidita");
clearErrorsOnInput(inputStip1, "wrap-stipendio1");
clearErrorsOnInput(inputAbitanti, "wrap-abitanti");

function vaiAStep2() {
  screen1.classList.add("hidden");
  screen2.classList.remove("hidden");
  pill1.classList.remove("active");
  pill1.classList.add("done");
  pill2.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function vaiAStep1() {
  screen2.classList.add("hidden");
  screen1.classList.remove("hidden");
  pill2.classList.remove("active");
  pill1.classList.remove("done");
  pill1.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function eseguiVerifica() {
  const rawPrezzoCasa = inputPrezzoCasa.value.trim();
  const rawLiquidita = inputLiquidita.value.trim();
  const rawStip1 = inputStip1.value.trim();
  const rawAbitanti = inputAbitanti.value.trim();

  const errPrezzoCasa = rawPrezzoCasa === "" || isNaN(Number(rawPrezzoCasa)) || Number(rawPrezzoCasa) <= 0;
  const errLiquidita = rawLiquidita === "" || isNaN(Number(rawLiquidita)) || Number(rawLiquidita) < 0;
  const errStip1 = rawStip1 === "" || isNaN(Number(rawStip1)) || Number(rawStip1) < 0;
  const errAbitanti = rawAbitanti === "" || isNaN(Number(rawAbitanti)) || Number(rawAbitanti) < 1;

  setFieldError("wrap-prezzo-casa", errPrezzoCasa);
  setFieldError("wrap-liquidita", errLiquidita);
  setFieldError("wrap-stipendio1", errStip1);
  setFieldError("wrap-abitanti", errAbitanti);

  if (errPrezzoCasa || errLiquidita || errStip1 || errAbitanti) {
    bannerErrore.style.display = "block";
    return;
  }

  bannerErrore.style.display = "none";

  const prezzoCasa = Number(rawPrezzoCasa);
  const liquidita = Number(rawLiquidita);
  const stip1 = Number(rawStip1);
  const stip2 = Math.max(0, Number(inputStip2.value) || 0);
  const altreRate = Math.max(0, Number(inputAltreRate.value) || 0);
  const abitanti = Math.max(1, Math.floor(Number(rawAbitanti)));

  // 1. Annualizzazione reddito: (stipendio * 13) / 12
  const redditoNettoTotale = ((stip1 * 13) / 12) + ((stip2 * 13) / 12);

  // 2. Aliquota rata: 35% singolo, 45% due richiedenti con due redditi
  const haDueRedditi = stip1 > 0 && stip2 > 0;
  const aliquota = haDueRedditi ? 0.45 : 0.35;
  const percLabel = haDueRedditi ? "45%" : "35%";

  // 3. Soglia sussistenza: 1.100 € fino a 2 persone + 350 € dalla terza in poi
  const sogliaSussistenza = abitanti <= 2 ? 1100 : 1100 + (abitanti - 2) * 350;
  // Tolleranza del 5% sulla soglia di sussistenza
  const sogliaConTolleranza = sogliaSussistenza * 0.95;

  // 4. Calcolo capacità massima teorica (aliquota 35%/45% e sussistenza piena)
  const baseCalcolo = Math.max(0, redditoNettoTotale - altreRate);
  const rataMaxAliquota = baseCalcolo * aliquota;
  const rataMaxSussPiena = Math.max(0, redditoNettoTotale - altreRate - sogliaSussistenza);
  const rataMaxSussTollerata = Math.max(0, redditoNettoTotale - altreRate - sogliaConTolleranza);

  const rataSostenibilePiena = Math.min(rataMaxAliquota, rataMaxSussPiena);
  const rataSostenibileTollerata = Math.min(rataMaxAliquota, rataMaxSussTollerata);

  const mutuoMaxPieno = calcolaCapitaleMutuo(rataSostenibilePiena);
  const budgetMaxPieno = mutuoMaxPieno + liquidita;

  // 5. Calcolo su casa desiderata: detrae la liquidità e calcola rata a 30 anni
  const mutuoNecessario = Math.max(0, prezzoCasa - liquidita);
  const rataRichiesta = calcolaRataMutuo(mutuoNecessario);
  const redditoResiduoConCasa = redditoNettoTotale - altreRate - rataRichiesta;
  const percLiquiditaSuMutuo = mutuoNecessario > 0 ? (liquidita / mutuoNecessario) * 100 : 100;

  let classeStato = "verde";
  let testoBadge = "Operazione Sostenibile";
  let parere = "";

  if (mutuoNecessario === 0) {
    classeStato = "verde";
    testoBadge = "Acquisto senza Mutuo";
    parere = `I tuoi risparmi (${formatEuro(liquidita)}) coprono interamente il prezzo della casa desiderata (${formatEuro(prezzoCasa)}): non è necessario alcun mutuo.`;
  } else if (redditoNettoTotale <= 0) {
    classeStato = "rosso";
    testoBadge = "Reddito Insufficiente";
    parere = "Con reddito netto pari a zero non è possibile sostenere la rata del mutuo.";
  } else if (rataRichiesta <= rataSostenibilePiena) {
    classeStato = "verde";
    testoBadge = "Rata Sostenibile";
    const margineRata = rataSostenibilePiena - rataRichiesta;
    parere = `La rata stimata di <strong>${formatEuroDec(rataRichiesta)}/mese</strong> per un mutuo di <strong>${formatEuro(mutuoNecessario)}</strong> rientra ampiamente nei parametri (rata massima sostenibile: <strong>${formatEuroDec(rataSostenibilePiena)}/mese</strong>, margine residuo ${formatEuroDec(margineRata)}/mese).`;
  } else if (rataRichiesta <= rataSostenibileTollerata) {
    classeStato = "giallo";
    testoBadge = "Sostenibile al Limite (Tolleranza 5%)";
    const scartoSussistenza = sogliaSussistenza - redditoResiduoConCasa;
    parere = `La rata stimata di <strong>${formatEuroDec(rataRichiesta)}/mese</strong> rispetta il limite del <strong>${percLabel}</strong> del reddito, ma porta il reddito residuo (${formatEuroDec(redditoResiduoConCasa)}) leggermente sotto la soglia di sussistenza di ${formatEuro(sogliaSussistenza)} (scarto di ${formatEuroDec(scartoSussistenza)}, entro la <strong>tolleranza del 5%</strong>).`;
  } else {
    classeStato = "rosso";
    testoBadge = "Rata Non Sostenibile";
    const eccessoRata = rataRichiesta - rataSostenibilePiena;
    parere = `Per acquistare una casa da <strong>${formatEuro(prezzoCasa)}</strong> con <strong>${formatEuro(liquidita)}</strong> di risparmi serve un mutuo di <strong>${formatEuro(mutuoNecessario)}</strong>, che genera una rata di <strong>${formatEuroDec(rataRichiesta)}/mese</strong>: supera di <strong>${formatEuroDec(eccessoRata)}/mese</strong> la tua rata massima sostenibile (${formatEuroDec(rataSostenibilePiena)}/mese, corrispondente a una casa massima di circa <strong>${formatEuro(budgetMaxPieno)}</strong>).`;
  }

  let htmlLiquidita = "";
  if (mutuoNecessario > 0) {
    if (percLiquiditaSuMutuo >= 20) {
      htmlLiquidita = `
        <div class="box-liquidita ok">
          <strong>Liquidità rispetto al mutuo: ${percLiquiditaSuMutuo.toFixed(1)}% (≥ 20%)</strong><br />
          Il mutuo è concedibile secondo i parametri ordinari, fatti salvi gli altri requisiti reddituali e peritali.
        </div>
      `;
    } else if (percLiquiditaSuMutuo >= 5) {
      htmlLiquidita = `
        <div class="box-liquidita warn">
          <strong>Liquidità rispetto al mutuo: ${percLiquiditaSuMutuo.toFixed(1)}% (tra 5% e 19%)</strong><br />
          Per ottenere il finanziamento a queste condizioni servirà un <strong>profilo reddituale forte</strong> (es. dipendente pubblico o di azienda strutturata di carattere nazionale).
        </div>
      `;
    } else {
      htmlLiquidita = `
        <div class="box-liquidita consap">
          <strong>Liquidità rispetto al mutuo: ${percLiquiditaSuMutuo.toFixed(1)}% (< 5%)</strong><br />
          Con una liquidità inferiore al 5% rispetto al mutuo, si consiglia di valutare l'accesso tramite <strong>Garanzia Consap</strong> (Fondo di Garanzia Prima Casa).
        </div>
      `;
    }
  }

  box.className = `risultato ${classeStato}`;
  box.innerHTML = `
    <span class="badge">${testoBadge}</span>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Rata stimata casa desiderata</div>
        <div class="kpi-valore">${formatEuroDec(rataRichiesta)}</div>
        <div class="kpi-sub">Su mutuo di ${formatEuro(mutuoNecessario)} (30a @ 3,15%)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Rata massima sostenibile</div>
        <div class="kpi-valore">${formatEuroDec(rataSostenibilePiena)}</div>
        <div class="kpi-sub">Limite ${percLabel} e sussistenza piena</div>
      </div>
    </div>

    <div class="kpi-card" style="margin-bottom: 10px;">
      <div class="kpi-label">Casa massima che puoi permetterti (budget pieno)</div>
      <div class="kpi-valore" style="font-size: 20px;">${formatEuro(budgetMaxPieno)}</div>
      <div class="kpi-sub">Mutuo massimo ${formatEuro(mutuoMaxPieno)} + Risparmi ${formatEuro(liquidita)}</div>
    </div>

    ${htmlLiquidita}

    <div class="parere">${parere}</div>

    <div class="dettagli">
      • <strong>Prezzo casa desiderata:</strong> ${formatEuro(prezzoCasa)} (Risparmi: ${formatEuro(liquidita)} → Mutuo: ${formatEuro(mutuoNecessario)})<br />
      • <strong>Reddito netto mensile (×13 ÷12):</strong> ${formatEuroDec(redditoNettoTotale)}<br />
      • <strong>Altre rate in corso:</strong> ${formatEuroDec(altreRate)}<br />
      • <strong>Soglia sussistenza (${abitanti} ${abitanti === 1 ? "persona" : "persone"}):</strong> ${formatEuro(sogliaSussistenza)} (con tolleranza 5%: ${formatEuroDec(sogliaConTolleranza)})<br />
      • <strong>Reddito residuo con la rata richiesta:</strong> ${formatEuroDec(redditoResiduoConCasa)}
    </div>
  `;

  const oggettoMail = encodeURIComponent("Richiesta o suggerimento - Simulatore mutuo");
  const corpoMail = encodeURIComponent(
    `Ciao Andrea,

ho utilizzato il simulatore mutuo sul sito (esito: ${testoBadge}, prezzo casa: ${formatEuro(prezzoCasa)}, mutuo stimato: ${formatEuro(mutuoNecessario)}) e vorrei lasciarti una richiesta o un suggerimento:

`
  );
  document.getElementById("link-email").href = `mailto:sperelliandrea26@gmail.com?subject=${oggettoMail}&body=${corpoMail}`;

  vaiAStep2();
}

document.getElementById("btn-calcola").addEventListener("click", eseguiVerifica);
document.getElementById("btn-indietro").addEventListener("click", vaiAStep1);

document.getElementById("form-mutuo").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    eseguiVerifica();
  }
});
